// Leitor de MP4/MOV (não fragmentado) para o navegador: lê o índice (moov) e entrega as amostras de vídeo e áudio
// para os decodificadores do WebCodecs. Usado pelo resumo de um vídeo MP4 já pronto.
(function () {
  'use strict';

  const tipo4 = (dv, o) => String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3));
  const hex2 = (n) => n.toString(16).padStart(2, '0');

  /** Caixas filhas no intervalo [ini, fim) do DataView. */
  function caixas(dv, ini, fim) {
    const out = [];
    let p = ini;
    while (p + 8 <= fim) {
      let tam = dv.getUint32(p), cab = 8;
      const t = tipo4(dv, p + 4);
      if (tam === 1) { tam = Number(dv.getBigUint64(p + 8)); cab = 16; } else if (tam === 0) tam = fim - p;
      if (tam < cab || p + tam > fim) break;
      out.push({ t, ini: p + cab, fim: p + tam, caixa: p });
      p += tam;
    }
    return out;
  }
  const filho = (dv, cx, t) => caixas(dv, cx.ini, cx.fim).find((c) => c.t === t);
  function caminho(dv, cx, ...ts) { let c = cx; for (const t of ts) { c = c && filho(dv, c, t); if (!c) return null; } return c; }
  /** Procura uma caixa em qualquer profundidade (para esds dentro de "wave" nos .mov). */
  function procurar(dv, ini, fim, t, prof = 0) {
    if (prof > 4) return null;
    for (const c of caixas(dv, ini, fim)) {
      if (c.t === t) return c;
      const r = procurar(dv, c.ini, c.fim, t, prof + 1); if (r) return r;
    }
    return null;
  }

  /** Lê as caixas de primeiro nível do arquivo sem carregá-lo (pode ter vários GB). */
  async function topo(file) {
    const out = []; let p = 0;
    while (p + 8 <= file.size) {
      const dv = new DataView(await file.slice(p, p + 16).arrayBuffer());
      let tam = dv.getUint32(0), cab = 8;
      const t = tipo4(dv, 4);
      if (tam === 1) { tam = Number(dv.getBigUint64(8)); cab = 16; } else if (tam === 0) tam = file.size - p;
      if (tam < cab) break;
      out.push({ t, ini: p + cab, fim: Math.min(file.size, p + tam) });
      p += tam;
    }
    return out;
  }

  // ---------------- descrição dos codecs ----------------
  function codecAvc(b) { return `avc1.${hex2(b[1])}${hex2(b[2])}${hex2(b[3])}`; }
  function codecHevc(b, tag) {
    const espaco = b[1] >> 6, tier = (b[1] >> 5) & 1, perfil = b[1] & 31;
    let compat = ((b[2] << 24) | (b[3] << 16) | (b[4] << 8) | b[5]) >>> 0, inv = 0;
    for (let i = 0; i < 32; i++) { inv = (inv << 1) | (compat & 1); compat >>>= 1; }
    const restr = [...b.subarray(6, 12)]; while (restr.length && !restr[restr.length - 1]) restr.pop();
    return `${tag}.${['', 'A', 'B', 'C'][espaco]}${perfil}.${(inv >>> 0).toString(16)}.${tier ? 'H' : 'L'}${b[12]}${restr.map((x) => '.' + x.toString(16)).join('')}`;
  }
  /** esds → { oti, dsi } (DecoderSpecificInfo do AAC). */
  function lerEsds(u) {
    let p = 4;                                                     // versão + flags
    const tam = () => { let n = 0; for (let i = 0; i < 4; i++) { const b = u[p++]; n = (n << 7) | (b & 127); if (!(b & 128)) break; } return n; };
    let oti = 0, dsi = null;
    while (p < u.length) {
      const tag = u[p++], n = tam(), fim = p + n;
      if (tag === 3) { const fl = u[p + 2]; p += 3; if (fl & 128) p += 2; if (fl & 64) p += 1 + u[p]; if (fl & 32) p += 2; continue; }
      if (tag === 4) { oti = u[p]; p += 13; continue; }
      if (tag === 5) { dsi = u.slice(p, fim); break; }
      p = fim;
    }
    return { oti, dsi };
  }
  function opusHead(u) {                                           // dOps (big-endian) → OpusHead (little-endian)
    const dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
    const out = new Uint8Array(19), o = new DataView(out.buffer);
    out.set([79, 112, 117, 115, 72, 101, 97, 100]); out[8] = 1; out[9] = u[1];
    o.setUint16(10, dv.getUint16(2), true); o.setUint32(12, dv.getUint32(4), true); o.setInt16(16, dv.getInt16(8), true); out[18] = u[10];
    return out;
  }

  // ---------------- tabela de amostras ----------------
  function tabela(dv, stbl, ts, deslocamento) {
    const c = (t) => filho(dv, stbl, t);
    const stco32 = c('stco'), stsz = c('stsz'), stco = stco32 || c('co64'), stsc = c('stsc'), stts = c('stts'), ctts = c('ctts'), stss = c('stss');
    if (!stsz || !stco || !stsc || !stts) throw new Error('índice do MP4 incompleto');
    const fixo = dv.getUint32(stsz.ini + 4), n = dv.getUint32(stsz.ini + 8);
    const tamanho = new Uint32Array(n);
    for (let i = 0; i < n; i++) tamanho[i] = fixo || dv.getUint32(stsz.ini + 12 + i * 4);
    // posição: blocos (chunks) e quantas amostras há em cada um
    const nb = dv.getUint32(stco.ini + 4), largo = !stco32;          // co64: arquivos acima de 4 GB
    const bloco = new Float64Array(nb);
    for (let i = 0; i < nb; i++) bloco[i] = largo ? Number(dv.getBigUint64(stco.ini + 8 + i * 8)) : dv.getUint32(stco.ini + 8 + i * 4);
    const ne = dv.getUint32(stsc.ini + 4), ent = [];
    for (let i = 0; i < ne; i++) ent.push([dv.getUint32(stsc.ini + 8 + i * 12) - 1, dv.getUint32(stsc.ini + 12 + i * 12)]);
    const pos = new Float64Array(n);
    let s = 0;
    for (let e = 0; e < ent.length && s < n; e++) {
      const fimB = e + 1 < ent.length ? ent[e + 1][0] : nb;
      for (let b = ent[e][0]; b < fimB && s < n; b++) { let o = bloco[b]; for (let k = 0; k < ent[e][1] && s < n; k++) { pos[s++] = o; o += tamanho[s - 1]; } }
    }
    // tempos (decodificação e apresentação), em segundos
    const dts = new Float64Array(n), cts = new Float64Array(n);
    let t = 0; s = 0;
    for (let i = 0, m = dv.getUint32(stts.ini + 4); i < m; i++) {
      const cnt = dv.getUint32(stts.ini + 8 + i * 8), d = dv.getUint32(stts.ini + 12 + i * 8);
      for (let k = 0; k < cnt && s < n; k++) { dts[s++] = t; t += d; }
    }
    const fimT = t;
    for (let i = 0; i < n; i++) cts[i] = dts[i];
    if (ctts) {
      s = 0;
      for (let i = 0, m = dv.getUint32(ctts.ini + 4); i < m; i++) {
        const cnt = dv.getUint32(ctts.ini + 8 + i * 8), d = dv.getInt32(ctts.ini + 12 + i * 8);
        for (let k = 0; k < cnt && s < n; k++) cts[s++] += d;
      }
    }
    for (let i = 0; i < n; i++) { dts[i] = (dts[i] - deslocamento) / ts; cts[i] = (cts[i] - deslocamento) / ts; }
    const chave = new Uint8Array(n);
    if (stss) for (let i = 0, m = dv.getUint32(stss.ini + 4); i < m; i++) { const k = dv.getUint32(stss.ini + 8 + i * 4) - 1; if (k < n) chave[k] = 1; }
    else chave.fill(1);
    return { n, pos, tamanho, dts, cts, chave, duracao: (fimT - deslocamento) / ts };
  }

  function lerTrilha(dv, trak) {
    const mdia = filho(dv, trak, 'mdia'), hdlr = mdia && filho(dv, mdia, 'hdlr'), mdhd = mdia && filho(dv, mdia, 'mdhd');
    if (!hdlr || !mdhd) return null;
    const tipo = tipo4(dv, hdlr.ini + 8);
    if (tipo !== 'vide' && tipo !== 'soun') return null;
    const ts = dv.getUint8(mdhd.ini) === 1 ? dv.getUint32(mdhd.ini + 20) : dv.getUint32(mdhd.ini + 12);
    const stbl = caminho(dv, mdia, 'minf', 'stbl'), stsd = stbl && filho(dv, stbl, 'stsd');
    if (!stsd) return null;
    const ent = caixas(dv, stsd.ini + 8, stsd.fim)[0];
    if (!ent) return null;
    // lista de edição: o primeiro trecho com mídia diz em que instante da mídia o vídeo começa
    let deslocamento = 0;
    const elst = caminho(dv, trak, 'edts', 'elst');
    if (elst) {
      const v = dv.getUint8(elst.ini), m = dv.getUint32(elst.ini + 4);
      for (let i = 0; i < m; i++) {
        const o = elst.ini + 8 + i * (v === 1 ? 20 : 12);
        const mt = v === 1 ? Number(dv.getBigInt64(o + 8)) : dv.getInt32(o + 4);
        if (mt >= 0) { deslocamento = mt; break; }
      }
    }
    const u = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
    if (tipo === 'vide') {
      const largura = dv.getUint16(ent.ini + 24), altura = dv.getUint16(ent.ini + 26);
      let codec = null, descricao = null;
      const filhos = caixas(dv, ent.ini + 78, ent.fim);
      const cfgBox = (t) => filhos.find((c) => c.t === t);
      if (/^avc[13]$/.test(ent.t) && cfgBox('avcC')) { const c = cfgBox('avcC'); descricao = u.slice(c.ini, c.fim); codec = codecAvc(descricao); }
      else if (/^(hvc1|hev1)$/.test(ent.t) && cfgBox('hvcC')) { const c = cfgBox('hvcC'); descricao = u.slice(c.ini, c.fim); codec = codecHevc(descricao, ent.t); }
      else if (ent.t === 'vp09' && cfgBox('vpcC')) { const c = u.subarray(cfgBox('vpcC').ini + 4); codec = `vp09.${String(c[0]).padStart(2, '0')}.${String(c[1]).padStart(2, '0')}.${String(c[2] >> 4).padStart(2, '0')}`; }
      else if (ent.t === 'av01' && cfgBox('av1C')) { const c = cfgBox('av1C'); descricao = u.slice(c.ini, c.fim); const b = descricao; codec = `av01.${b[1] >> 5}.${String(b[1] & 31).padStart(2, '0')}${b[2] & 128 ? 'H' : 'M'}.${b[2] & 64 ? (b[2] & 32 ? 12 : 10) : 8}`.replace(/\.(\d)$/, '.0$1'); }
      return { tipo: 'video', formato: ent.t, codec, descricao, largura, altura, ts, ...tabela(dv, stbl, ts, deslocamento) };
    }
    const versao = dv.getUint16(ent.ini + 8);
    let canais = dv.getUint16(ent.ini + 16), taxa = dv.getUint32(ent.ini + 24) >>> 16;
    const extra = versao === 1 ? 16 : versao === 2 ? 36 : 0;
    if (versao === 2) { taxa = Math.round(dv.getFloat64(ent.ini + 32)); canais = dv.getUint32(ent.ini + 40); }
    let codec = null, descricao = null;
    if (ent.t === 'mp4a') {
      const esds = procurar(dv, ent.ini + 28 + extra, ent.fim, 'esds');
      if (esds) {
        const { oti, dsi } = lerEsds(u.subarray(esds.ini, esds.fim));
        if (oti === 0x6b || oti === 0x69) codec = 'mp3';
        else if (dsi?.length) { descricao = dsi; let aot = dsi[0] >> 3; if (aot === 31) aot = 32 + (((dsi[0] & 7) << 3) | (dsi[1] >> 5)); codec = `mp4a.40.${aot}`; }
        else codec = 'mp4a.40.2';
      }
    } else if (ent.t === 'Opus') {
      const d = procurar(dv, ent.ini + 28, ent.fim, 'dOps');
      if (d) { descricao = opusHead(u.subarray(d.ini, d.fim)); codec = 'opus'; }
    }
    return { tipo: 'audio', formato: ent.t, codec, descricao, canais, taxa, ts, ...tabela(dv, stbl, ts, deslocamento) };
  }

  /** Abre o arquivo e devolve as trilhas de vídeo e áudio com as tabelas de amostras. */
  async function abrir(file) {
    const cx = await topo(file);
    const moov = cx.find((c) => c.t === 'moov');
    if (!moov) throw new Error('não é um MP4 válido (sem índice "moov")');
    if (moov.fim - moov.ini > 512 * 1024 * 1024) throw new Error('índice do MP4 grande demais');
    const buf = await file.slice(moov.ini, moov.fim).arrayBuffer(), dv = new DataView(buf);
    const raiz = { ini: 0, fim: buf.byteLength };
    if (filho(dv, raiz, 'mvex')) throw new Error('MP4 fragmentado (gravação ao vivo/streaming) ainda não é aceito');
    let video = null, audio = null;
    for (const c of caixas(dv, 0, buf.byteLength)) {
      if (c.t !== 'trak') continue;
      const tr = lerTrilha(dv, c);
      if (tr?.tipo === 'video' && !video && tr.n) video = tr;
      else if (tr?.tipo === 'audio' && !audio && tr.n) audio = tr;
    }
    if (!video) throw new Error('o arquivo não tem trilha de vídeo');
    // hora da gravação (mvhd, segundos desde 1904), quando parece válida
    const mvhd = filho(dv, raiz, 'mvhd');
    let criadoMs = null;
    if (mvhd) {
      const v = dv.getUint8(mvhd.ini), seg = v === 1 ? Number(dv.getBigUint64(mvhd.ini + 4)) : dv.getUint32(mvhd.ini + 4);
      const ms = (seg - 2082844800) * 1000;
      if (ms > Date.UTC(2005, 0, 1) && ms < Date.now() + 864e5) criadoMs = ms;
    }
    const duracao = Math.max(video.duracao, 0.001);
    return { file, video, audio, duracao, fps: video.n / duracao, criadoMs };
  }

  /** Lê do disco as amostras pedidas (índices crescentes de uma trilha), juntando leituras próximas. */
  async function* ler(file, tr, indices) {
    const LACUNA = 512 * 1024, MAX = 16 * 1024 * 1024;
    let i = 0;
    while (i < indices.length) {
      const ini = tr.pos[indices[i]]; let j = i, fim = ini + tr.tamanho[indices[i]];
      while (j + 1 < indices.length) {
        const k = indices[j + 1], p = tr.pos[k];
        if (p < fim - 1 || p - fim > LACUNA || p + tr.tamanho[k] - ini > MAX) break;
        fim = Math.max(fim, p + tr.tamanho[k]); j++;
      }
      const u = new Uint8Array(await file.slice(ini, fim).arrayBuffer());
      for (let k = i; k <= j; k++) { const s = indices[k], o = tr.pos[s] - ini; yield { i: s, dados: u.subarray(o, o + tr.tamanho[s]) }; }
      i = j + 1;
    }
  }

  window.Mp4 = { abrir, ler };
})();
