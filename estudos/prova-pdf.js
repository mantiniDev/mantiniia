// Estudos — leitura de caderno de provas do Cebraspe (certo/errado) e do gabarito, no navegador (PDF.js).
// Nada é enviado a servidor: o PDF é lido aqui e só os itens reconhecidos vão para o banco do usuário.
(function () {
  'use strict';
  const PDFJS = new URL('../assets/vendor/pdfjs-6.5.438/', document.currentScript.src).href;
  let lib;
  async function pdfjs() {
    if (!lib) { lib = await import(PDFJS + 'pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs'; }
    return lib;
  }

  // ---------- 1. Linhas na ordem de leitura (duas colunas; linha que cruza o meio separa trechos) ----------
  async function linhasDoPdf(dados) {
    const { getDocument } = await pdfjs();
    const doc = await getDocument({ data: dados, isEvalSupported: false }).promise;
    const saida = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const pg = await doc.getPage(p);
      const larg = pg.getViewport({ scale: 1 }).width, meio = larg / 2;
      const { items } = await pg.getTextContent();
      const pecas = items.filter((i) => i.str && i.str.trim()).map((i) => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: Math.abs(i.transform[3]) || 9 }));
      // agrupa por linha (mesmo y) dentro de cada lado; peça que atravessa o meio = linha "cheia"
      const lado = (q) => (q.x < meio - 4 && q.x + q.w > meio + 4 ? 'F' : q.x < meio ? 'L' : 'R');
      // página de coluna única (linhas atravessam o meio): não separa em lados
      const umaColuna = pecas.filter((q) => lado(q) === 'F').length >= pecas.length * 0.3;
      const grupos = {};
      for (const q of pecas) {
        const k = umaColuna ? 'L' : lado(q);
        const l = (grupos[k] ||= []);
        const lin = l.find((z) => Math.abs(z.y - q.y) < Math.max(2, q.h * 0.35));
        lin ? lin.pecas.push(q) : l.push({ y: q.y, h: q.h, pecas: [q], lado: k });
      }
      // linha cheia que, na verdade, é uma linha de coluna com pedaços dos dois lados (L e R na mesma altura) fica como está
      const montar = (lin) => {
        lin.pecas.sort((a, b) => a.x - b.x);
        let t = '', fim = null;
        for (const q of lin.pecas) { if (fim != null && q.x - fim > 1.5) t += ' '; t += q.s; fim = q.x + q.w; }
        return { texto: t.replace(/\s+/g, ' ').trim(), y: lin.y, h: lin.h, x: lin.pecas[0].x, lado: lin.lado, pagina: p };
      };
      // pedaço de coluna na mesma altura de uma linha cheia faz parte dela (ex.: linha de tabela do gabarito)
      for (const f of grupos.F || []) for (const k of ['L', 'R']) {
        grupos[k] = (grupos[k] || []).filter((lin) => { if (Math.abs(lin.y - f.y) < Math.max(2, f.h * 0.35)) { f.pecas.push(...lin.pecas); return false; } return true; });
      }
      const L = (grupos.L || []).map(montar), R = (grupos.R || []).map(montar), F = (grupos.F || []).map(montar);
      // Se L e R têm uma linha na mesma altura e uma delas é curta demais, é uma linha só (título centralizado partido)
      const cheias = F.sort((a, b) => b.y - a.y);
      const corte = [Infinity, ...cheias.map((f) => f.y), -Infinity];
      for (let s = 0; s < corte.length - 1; s++) {
        const dentro = (l) => l.y < corte[s] && l.y > corte[s + 1];
        for (const col of [L, R]) {
          const ls = col.filter(dentro).sort((a, b) => b.y - a.y);
          ls.forEach((l, i) => { l.gap = i > 0 ? ls[i - 1].y - l.y : 0; saida.push(l); });
          if (ls.length) saida.push({ quebra: true });
        }
        if (s < cheias.length) { cheias[s].gap = 99; saida.push(cheias[s]); }
      }
    }
    // espaçamento típico entre linhas → parágrafo novo quando o salto é bem maior
    const gaps = saida.filter((l) => l.gap > 0 && l.gap < 40).map((l) => l.gap).sort((a, b) => a - b);
    const passo = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 11;
    saida.forEach((l) => { if (!l.quebra) l.novo = l.gap > passo * 1.45; });
    return saida;
  }

  const LIXO = [/^CEBRASPE\s*[–-]/i, /^Espaço livre$/i, /^\d{1,3}$/, /^-- PROVAS OBJETIVAS --$/i, /^PROVAS OBJETIVAS$/i];
  const ehLixo = (t) => LIXO.some((r) => r.test(t));

  // ---------- 2. Caderno: textos de apoio, comandos ("julgue…") e itens numerados em sequência ----------
  const JULGUE = /julgue|julgu[ea]-?se|judge/i;
  const ROTULO = /^Te?xto?\s+([A-Z0-9][A-Z0-9-]*[A-Z0-9])$/i;             // "Texto CB1A1", "Text CB1A2-I"
  const CITA = /te?xto?s?\s+([A-Z]{1,3}\d[A-Z0-9-]*[A-Z0-9])/gi;          // menção a texto no comando
  function lerCaderno(linhas, inicio) {
    const textos = [], itens = [];
    let bloco = null, esperado = inicio || null, estado = 'inicio';
    let buf = [], textoAtual = null, comando = null, textoDoComando = null, item = null, aposTexto = false;
    const junta = (a) => a.join(' ').replace(/\s+/g, ' ').trim();
    const fecharItem = () => { if (item) { item.enunciado = item.enunciado.replace(/\s+/g, ' ').trim(); itens.push(item); item = null; } };
    const fecharComando = () => {
      if (!buf.length) return;
      comando = junta(buf); buf = [];
      const cit = [...comando.matchAll(CITA)].map((m) => m[1].toUpperCase());
      const achado = cit.map((r) => textos.find((x) => x.rotulo === r)).filter(Boolean);
      textoDoComando = achado.length ? achado[achado.length - 1] : aposTexto ? textoAtual : null;
      aposTexto = false;
    };
    for (const l of linhas) {
      if (l.quebra) continue;
      const t = l.texto;
      if (/^-*\s*PROVA DISCURSIVA/i.test(t)) break;
      const sec = t.match(/^-+\s*(CONHECIMENTOS [A-ZÀ-Ú ]+?)\s*-+$/i);
      if (sec) { fecharItem(); buf = []; bloco = sec[1].charAt(0) + sec[1].slice(1).toLowerCase(); estado = 'livre'; continue; }
      if (ehLixo(t)) continue;
      const rot = t.match(ROTULO);
      if (rot) { fecharItem(); buf = []; textoAtual = { rotulo: rot[1].toUpperCase(), texto: '' }; textos.push(textoAtual); estado = 'texto'; continue; }
      if (estado === 'inicio') { if (JULGUE.test(t) && !/caso julgue o item|ausência de marcação/i.test(t)) estado = 'livre'; else continue; }
      const m = t.match(/^(\d{1,3})\s+(\S.*)$/);
      if (m && estado !== 'texto' && (esperado == null ? comando || buf.length : +m[1] === esperado)) {
        if (buf.length) fecharComando();
        fecharItem();
        esperado = +m[1];
        item = { numero: esperado, bloco, comando, rotulo_texto: textoDoComando?.rotulo || null, enunciado: m[2] };
        esperado++; estado = 'item'; continue;
      }
      if (estado === 'texto') {
        if (l.novo && JULGUE.test(t) || (l.novo && buf.length === 0 && JULGUE.test(t))) { estado = 'livre'; aposTexto = true; buf = [t]; continue; }
        if (l.novo && textoAtual.texto) textoAtual.texto += '\n\n'; else if (textoAtual.texto) textoAtual.texto += ' ';
        textoAtual.texto += t;
        // comando que começa na mesma "linha nova" mas só cita "julgue" na linha seguinte: confere o último parágrafo
        const pars = textoAtual.texto.split('\n\n'), ult = pars[pars.length - 1];
        if (JULGUE.test(ult) && pars.length > 1) { pars.pop(); textoAtual.texto = pars.join('\n\n'); estado = 'livre'; aposTexto = true; buf = [ult]; }
        continue;
      }
      if (estado === 'item') {
        if (l.novo) { fecharItem(); estado = 'livre'; buf = [t]; continue; }
        item.enunciado += ' ' + t; continue;
      }
      // livre: juntando o comando
      if (l.novo && buf.length && !JULGUE.test(junta(buf))) buf = [];
      buf.push(t);
    }
    fecharItem();
    return { textos: textos.map((x) => ({ ...x, texto: x.texto.trim() })).filter((x) => x.texto), itens };
  }

  // ---------- 3. Gabarito: linhas "Item 1 2 3…" + "Gabarito C E X…" ----------
  function lerGabarito(texto, codigo) {
    let t = texto;
    if (codigo) {                              // arquivo com vários cadernos: usa o trecho do código da prova
      const i = t.toUpperCase().indexOf(codigo.toUpperCase());
      if (i >= 0) { const prox = t.slice(i + codigo.length).search(/\b\d{3}_[A-Z0-9_]+_\d{2}\b/); t = t.slice(i, prox >= 0 ? i + codigo.length + prox : undefined); }
    }
    const res = {};
    const linhas = t.split('\n').map((s) => s.trim());
    for (let k = 0; k < linhas.length; k++) {
      const mi = linhas[k].match(/^Item\s+(.*)$/i);
      if (!mi) continue;
      const nums = mi[1].split(/\s+/);
      const mg = (linhas.slice(k + 1, k + 4).find((s) => /^Gabarito\s+/i.test(s)) || '').replace(/^Gabarito\s+/i, '').split(/\s+/);
      nums.forEach((n, j) => { const g = (mg[j] || '').toUpperCase(); if (+n > 0 && /^[CEX]$/.test(g)) res[+n] = g; });
    }
    if (Object.keys(res).length) return res;
    // texto colado à mão: "1 C 2 E 3 X…" ou só "CEECX…"
    const pares = [...texto.matchAll(/(\d{1,3})\s*[-–.:)]?\s*([CEX])\b/gi)];
    if (pares.length) { pares.forEach((p) => (res[+p[1]] = p[2].toUpperCase())); return res; }
    const seq = texto.toUpperCase().replace(/[^CEX]/g, '');
    [...seq].forEach((g, i) => (res[i + 1] = g));
    return res;
  }
  async function textoDoPdf(dados) {
    const linhas = await linhasDoPdf(dados);
    // no gabarito as linhas cruzam a página inteira: junta por altura (com tolerância), independentemente da coluna
    const ls = linhas.filter((l) => !l.quebra).sort((a, b) => a.pagina - b.pagina || b.y - a.y);
    const grupos = [];
    for (const l of ls) {
      const g = grupos[grupos.length - 1];
      if (g && g[0].pagina === l.pagina && Math.abs(g[0].y - l.y) < 4) g.push(l); else grupos.push([l]);
    }
    return grupos.map((g) => g.sort((a, b) => a.x - b.x).map((l) => l.texto).join(' ')).join('\n');
  }

  async function lerProva(arquivoProva, arquivoGabarito, gabaritoColado) {
    const linhas = await linhasDoPdf(new Uint8Array(await arquivoProva.arrayBuffer()));
    const cab = linhas.find((l) => !l.quebra && /^CEBRASPE\s*[–-]/i.test(l.texto));
    const codigo = (arquivoProva.name.match(/\d{3}_[A-Z0-9_]+_\d{2}(?=[^0-9]|$)/i) || [])[0] || null;
    let gab = {};
    if (arquivoGabarito) gab = lerGabarito(await textoDoPdf(new Uint8Array(await arquivoGabarito.arrayBuffer())), codigo);
    else if (gabaritoColado) gab = lerGabarito(gabaritoColado);
    const nums = Object.keys(gab).map(Number);
    const r = lerCaderno(linhas, nums.length ? Math.min(...nums) : null);
    r.itens.forEach((i) => (i.gabarito = gab[i.numero] || null));
    const ano = (cab?.texto.match(/(19|20)\d{2}/) || [])[0];
    const orgao = cab ? cab.texto.split(/[–-]/)[1]?.trim() : null;
    return { ...r, codigo, cabecalho: cab?.texto || null, orgao, ano: ano ? +ano : null, gabaritos: Object.keys(gab).length };
  }

  window.ProvaPDF = { lerProva, lerCaderno, lerGabarito, linhasDoPdf, textoDoPdf };
})();
