// Estudos — plano de estudos para concursos: edital (disciplinas e tópicos), cronômetro, sugestão do dia,
// revisões espaçadas, simulados (nota líquida do Cebraspe) e desempenho.
// Dados no Supabase (tabelas estudo_*, protegidas por RLS e pelo acesso ao sistema "estudos").
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const sb = Auth.sb;

  // ===================== Utilitários =====================
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hoje = () => iso(new Date());
  const addDias = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  const diasEntre = (a, b) => Math.round((Date.parse(b + 'T12:00:00') - Date.parse(a + 'T12:00:00')) / 864e5);
  const brDate = (s) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '—');
  const brCurta = (s) => (s ? s.slice(8, 10) + '/' + s.slice(5, 7) : '');
  const inicioSemana = (s) => addDias(s, -((new Date(s + 'T12:00:00').getDay() + 6) % 7));
  const fmtMin = (m) => { m = Math.round(m || 0); const h = Math.floor(m / 60), r = m % 60; return h ? `${h}h${pad(r)}` : `${r} min`; };
  const fmtH = (m) => (Math.round((m || 0) / 6) / 10).toLocaleString('pt-BR') + ' h';
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const soma = (arr, f) => arr.reduce((t, x) => t + (f(x) || 0), 0);
  function parseTempo(s) {
    s = String(s || '').trim().toLowerCase().replace(',', '.');
    let m = s.match(/^(\d+):(\d{1,2})$/);
    if (m) return +m[1] * 60 + +m[2];
    m = s.match(/^(?:(\d+(?:\.\d+)?)\s*h)?\s*(?:(\d+)\s*(?:m|min)?)?$/);
    if (m && (m[1] || m[2])) return Math.round((+m[1] || 0) * 60 + (+m[2] || 0));
    return NaN;
  }
  let toastTimer;
  function toast(msg, isErr) {
    const t = $('toast'); t.textContent = msg; t.style.display = 'block';
    t.style.background = isErr ? 'var(--danger)' : 'var(--text)';
    clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.style.display = 'none'), isErr ? 6000 : 2800);
  }
  const fail = (e) => { console.error(e); toast('Erro: ' + (e.message || e), true); };
  async function todos(fn) {          // lê tudo, de 1000 em 1000 (limite do Supabase por consulta)
    const out = [];
    for (let de = 0; ; de += 1000) {
      const { data, error } = await fn().range(de, de + 999);
      if (error) throw error;
      out.push(...data);
      if (data.length < 1000) return out;
    }
  }

  const TIPOS = { teoria: 'Teoria', questoes: 'Questões', revisao: 'Revisão', lei: 'Lei seca', video: 'Videoaula', simulado: 'Simulado' };
  const STATUS = { pendente: 'Não estudado', estudando: 'Estudando', visto: 'Visto' };
  const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const INTERV = [1, 7, 15, 30, 60, 90];   // revisões espaçadas (dias)
  const LS_PLANO = 'mantini.estudos.plano', LS_TIMER = 'mantini.estudos.timer.v1';
  const MODELOS = window.ModelosEstudo || [];

  // ===================== Estado =====================
  let planos = [], plano = null, discs = [], tops = [], sess = [], sims = [];
  let provas = [], itensQ = [], textosQ = [], resps = [], mats = [];
  let aba = 'hoje';
  const abertas = new Set();
  const discPor = (id) => discs.find((d) => d.id === id);
  const topPor = (id) => tops.find((t) => t.id === id);
  const topsDe = (id) => tops.filter((t) => t.disciplina_id === id).sort((a, b) => a.ordem - b.ordem || a.created_at.localeCompare(b.created_at));

  async function carregarPlanos() {
    const { data, error } = await sb.from('estudo_planos').select('*').order('created_at');
    if (error) throw error;
    planos = data;
  }
  async function carregarPlano(id) {
    plano = planos.find((p) => p.id === id) || planos[0];
    localStorage.setItem(LS_PLANO, plano.id);
    discs = await todos(() => sb.from('estudo_disciplinas').select('*').eq('plano_id', plano.id).order('ordem').order('created_at'));
    tops = discs.length ? await todos(() => sb.from('estudo_topicos').select('*').in('disciplina_id', discs.map((d) => d.id)).order('ordem').order('id')) : [];
    sess = await todos(() => sb.from('estudo_sessoes').select('*').eq('plano_id', plano.id).order('data', { ascending: false }).order('created_at', { ascending: false }).order('id'));
    sims = await todos(() => sb.from('estudo_simulados').select('*').eq('plano_id', plano.id).order('data', { ascending: false }).order('id'));
    provas = await todos(() => sb.from('estudo_provas').select('*').eq('plano_id', plano.id).order('created_at').order('id'));
    const pids = provas.map((p) => p.id);
    itensQ = pids.length ? await todos(() => sb.from('estudo_itens').select('*').in('prova_id', pids).order('numero').order('id')) : [];
    textosQ = pids.length ? await todos(() => sb.from('estudo_textos').select('*').in('prova_id', pids).order('id')) : [];
    mats = await todos(() => sb.from('estudo_materiais').select('*').eq('plano_id', plano.id).order('ordem').order('created_at').order('id'));
    const ids = new Set(itensQ.map((i) => i.id));
    resps = (await todos(() => sb.from('estudo_respostas').select('item_id, resposta, correta, respondido_em, simulado_id').order('respondido_em').order('id'))).filter((r) => ids.has(r.item_id));
  }

  // ===================== Cálculos =====================
  const minDisc = (id, desde) => soma(sess.filter((s) => s.disciplina_id === id && (!desde || s.data >= desde)), (s) => s.minutos);
  const minTop = (id) => soma(sess.filter((s) => s.topico_id === id), (s) => s.minutos);
  const domMedio = (id) => { const t = topsDe(id); return t.length ? soma(t, (x) => x.dominio) / t.length : 0; };
  const proximoTopico = (id) => { const t = topsDe(id); return t.find((x) => x.status === 'estudando') || t.find((x) => x.status === 'pendente') || null; };
  function diasRestantesSemana() {       // dias de estudo de hoje até domingo (inclui hoje)
    const h = hoje(), fim = addDias(inicioSemana(h), 6); let n = 0;
    for (let d = h; d <= fim; d = addDias(d, 1)) if ((plano.dias_semana || []).includes(new Date(d + 'T12:00:00').getDay())) n++;
    return n;
  }
  // Distribuição da meta semanal: peso × (quanto falta dominar) × (ainda tem tópico por ver?)
  function distribuicao() {
    const meta = (+plano.horas_semana || 0) * 60, ini = inicioSemana(hoje());
    const pesos = discs.map((d) => {
      const t = topsDe(d.id), pend = t.filter((x) => x.status !== 'visto').length;
      return { d, w: (+d.peso || 1) * (1 + (5 - domMedio(d.id)) / 5) * (t.length && !pend ? 0.4 : 1) };
    });
    const total = soma(pesos, (p) => p.w) || 1;
    return pesos.map(({ d, w }) => { const alvo = (meta * w) / total, feito = minDisc(d.id, ini); return { d, alvo, feito, falta: Math.max(0, alvo - feito) }; });
  }
  const revisoesVencidas = () => tops.filter((t) => t.proxima_revisao && t.proxima_revisao <= hoje());

  // ===================== Navegação =====================
  function mostrar(view) {
    $('view-inicio').classList.toggle('hidden', view !== 'inicio');
    $('view-plano').classList.toggle('hidden', view !== 'plano');
    $('view-run').classList.toggle('hidden', view !== 'run');
    $('view-res').classList.toggle('hidden', view !== 'res');
  }
  function setAba(a) {
    if (!document.getElementById('aba-' + a)) a = 'hoje';
    aba = a;
    document.querySelectorAll('#abas button').forEach((b) => b.classList.toggle('active', b.dataset.aba === a));
    document.querySelectorAll('.aba').forEach((el) => el.classList.toggle('hidden', el.id !== 'aba-' + a));
    render();
  }
  $('abas').addEventListener('click', (ev) => { const b = ev.target.closest('button[data-aba]'); if (b) { location.hash = b.dataset.aba; if (b.dataset.aba === 'questoes') { provaAberta = null; renderQuestoes(); } } });
  window.addEventListener('hashchange', () => { if (plano) setAba(location.hash.slice(1)); });

  function render() {
    if (!plano) return;
    $('plano-nome').textContent = plano.nome;
    const partes = [plano.banca, plano.cargo].filter(Boolean);
    if (plano.data_prova) {
      const n = diasEntre(hoje(), plano.data_prova);
      partes.push(`prova em ${brDate(plano.data_prova)} (${n > 1 ? `faltam ${n} dias` : n === 1 ? 'amanhã' : n === 0 ? 'hoje' : 'já passou'})`);
    }
    $('plano-sub').textContent = partes.join(' · ');
    $('troca-plano-wrap').classList.toggle('hidden', planos.length < 2);
    $('troca-plano').innerHTML = planos.map((p) => `<option value="${p.id}" ${p.id === plano.id ? 'selected' : ''}>${esc(p.nome)}</option>`).join('');
    const nr = revisoesVencidas().length;
    $('n-rev').textContent = nr; $('n-rev').classList.toggle('hidden', !nr); $('n-rev').classList.toggle('on', false);
    ({ hoje: renderHoje, edital: renderEdital, materiais: renderMateriais, revisoes: renderRevisoes, questoes: renderQuestoes, sessoes: renderSessoes, simulados: renderSimulados, desempenho: renderDesempenho, config: renderConfig })[aba]();
  }
  $('troca-plano').addEventListener('change', async (ev) => { try { await carregarPlano(ev.target.value); render(); preencherCrono(); } catch (e) { fail(e); } });

  // ===================== Hoje =====================
  function renderHoje() {
    const h = hoje(), ini = inicioSemana(h), meta = (+plano.horas_semana || 0) * 60;
    const semana = soma(sess.filter((s) => s.data >= ini), (s) => s.minutos), doDia = soma(sess.filter((s) => s.data === h), (s) => s.minutos);
    const vistos = tops.filter((t) => t.status === 'visto').length, estudando = tops.filter((t) => t.status === 'estudando').length;
    const q30 = sess.filter((s) => s.data >= addDias(h, -30) && s.questoes);
    const nq = soma(q30, (s) => s.questoes), na = soma(q30, (s) => s.acertos);
    const faltam = plano.data_prova ? diasEntre(h, plano.data_prova) : null;
    const diasEstudo = (plano.dias_semana || []).length || 7;
    const restantes = diasRestantesSemana();
    const metaHoje = restantes ? Math.max(0, meta - (semana - doDia)) / restantes : 0;
    $('resumo').innerHTML = `
      <div class="card"><span>Até a prova</span><b>${faltam == null ? '—' : faltam < 0 ? 'passou' : faltam + ' dias'}</b>
        <small>${faltam == null ? 'defina a data em ⚙️ Plano' : faltam > 0 ? `≈ ${Math.round(faltam / 7)} semanas · ${fmtH((faltam / 7) * meta)} pela meta` : ''}</small></div>
      <div class="card"><span>Esta semana</span><b>${fmtMin(semana)}</b><small>meta ${fmtH(meta)} (${pct(semana, meta)}%)</small>
        <div class="barra ${semana >= meta ? 'ok' : ''}" style="margin-top:6px"><i style="width:${Math.min(100, pct(semana, meta))}%"></i></div></div>
      <div class="card"><span>Hoje</span><b>${fmtMin(doDia)}</b><small>${restantes && (plano.dias_semana || []).includes(new Date().getDay()) ? `meta de hoje ≈ ${fmtMin(metaHoje)}` : `dia de folga no plano (${diasEstudo} dias/semana)`}</small></div>
      <div class="card"><span>Edital visto</span><b>${pct(vistos, tops.length)}%</b><small>${vistos} de ${tops.length} tópicos · ${estudando} estudando</small></div>
      <div class="card"><span>Acertos (30 dias)</span><b>${nq ? pct(na, nq) + '%' : '—'}</b><small>${nq ? `${na} de ${nq} questões` : 'lance questões nas sessões'}</small></div>`;

    // sugestão do dia
    const faltaHoje = Math.max(0, metaHoje - doDia);
    const dist = distribuicao().filter((x) => x.falta > 0.5).sort((a, b) => b.falta - a.falta).slice(0, 3);
    const totFalta = soma(dist, (x) => x.falta) || 1;
    $('sug-meta').textContent = !discs.length ? '' : faltaHoje > 0
      ? `Faltam ≈ ${fmtMin(faltaHoje)} para a meta de hoje. A divisão segue o peso de cada disciplina e o quanto você ainda não domina.`
      : 'Meta de hoje cumprida. Se quiser seguir, estas são as disciplinas mais atrasadas na semana.';
    $('sugestoes').innerHTML = !discs.length
      ? '<div class="vazio">Cadastre as disciplinas na aba 📚 Edital (ou carregue o modelo).</div>'
      : dist.map((x) => {
        const t = proximoTopico(x.d.id);
        const min = Math.max(25, Math.round(((faltaHoje || 60) * x.falta / totFalta) / 5) * 5);
        return `<div class="sugestao"><div class="t"><b>${esc(x.d.nome)}</b><span>${t ? esc((t.numero ? t.numero + ' ' : '') + t.titulo) : 'todos os tópicos vistos — revise ou faça questões'}</span>
          <span>semana: ${fmtMin(x.feito)} de ${fmtMin(x.alvo)} · sugestão: ${fmtMin(min)}</span></div>
          <button class="ok" data-estudar="${x.d.id}" data-top="${t ? t.id : ''}">▶ Estudar</button></div>`;
      }).join('') || '<div class="vazio">Semana em dia em todas as disciplinas. 🎉</div>';

    const rv = revisoesVencidas().sort((a, b) => a.proxima_revisao.localeCompare(b.proxima_revisao));
    $('rev-hoje').innerHTML = rv.slice(0, 8).map((t) => linhaRevisaoCurta(t)).join('')
      + (rv.length > 8 ? `<p class="small"><a href="#revisoes">ver todas (${rv.length})</a></p>` : '')
      || '<div class="vazio">Nenhuma revisão para hoje.</div>';
  }
  function linhaRevisaoCurta(t) {
    const d = discPor(t.disciplina_id), atraso = diasEntre(t.proxima_revisao, hoje());
    return `<div class="sugestao"><div class="t"><b>${esc(t.titulo)}</b><span>${esc(d?.nome || '')} · ${t.revisao_n + 1}ª revisão${atraso > 0 ? ` · <span class="pill atraso">${atraso} dia${atraso > 1 ? 's' : ''} de atraso</span>` : ''}</span></div>
      <div class="rev-botoes">${botoesRevisao(t.id)}</div></div>`;
  }
  const botoesRevisao = (id) => `<button data-rev="${id}" data-r="dificil" title="Volta para 1 dia">Difícil</button><button data-rev="${id}" data-r="bom" class="ok">Bom</button><button data-rev="${id}" data-r="facil" title="Pula um intervalo">Fácil</button>`;
  $('sugestoes').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-estudar]'); if (!b) return;
    if (timerAtivo()) return toast('Já há um estudo no cronômetro. Encerre ou descarte antes.', true);
    $('crono-disc').value = b.dataset.estudar; preencherTopicosCrono(); $('crono-top').value = b.dataset.top || '';
    iniciar(); window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // ===================== Cronômetro =====================
  let timer = JSON.parse(localStorage.getItem(LS_TIMER) || 'null');
  const timerAtivo = () => timer && (timer.inicio || timer.acumulado);
  const salvarTimer = () => (timer ? localStorage.setItem(LS_TIMER, JSON.stringify(timer)) : localStorage.removeItem(LS_TIMER));
  const decorrido = () => (timer ? timer.acumulado + (timer.inicio ? Date.now() - timer.inicio : 0) : 0);
  function opcoesDisc(sel, vazio) {
    return (vazio ? `<option value="">${vazio}</option>` : '') + discs.map((d) => `<option value="${d.id}" ${d.id === sel ? 'selected' : ''}>${esc(d.nome)}</option>`).join('');
  }
  function opcoesTop(discId, sel) {
    return '<option value="">(geral / vários tópicos)</option>' + topsDe(discId).map((t) => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${t.status === 'visto' ? '✓ ' : t.status === 'estudando' ? '◐ ' : ''}${esc((t.numero ? t.numero + ' ' : '') + t.titulo).slice(0, 120)}</option>`).join('');
  }
  function preencherTopicosCrono() { $('crono-top').innerHTML = opcoesTop($('crono-disc').value, timer?.top); }
  function preencherCrono() {
    const t = timer && timer.plano === plano?.id ? timer : null;
    $('crono-disc').innerHTML = opcoesDisc(t?.disc || discs[0]?.id);
    preencherTopicosCrono();
    $('crono-tipo').innerHTML = Object.entries(TIPOS).filter(([k]) => k !== 'simulado').map(([k, v]) => `<option value="${k}" ${t?.tipo === k ? 'selected' : ''}>${v}</option>`).join('');
    atualizarCrono();
  }
  function atualizarCrono() {
    const ms = decorrido(), s = Math.floor(ms / 1000);
    const txt = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
    const el = $('crono-tempo'); el.textContent = txt;
    const rodando = !!timer?.inicio, pausado = !rodando && !!timer?.acumulado;
    el.classList.toggle('on', rodando); el.classList.toggle('pause', pausado);
    $('crono-iniciar').classList.toggle('hidden', rodando);
    $('crono-iniciar').textContent = pausado ? '▶ Retomar' : '▶ Iniciar';
    $('crono-pausar').classList.toggle('hidden', !rodando);
    $('crono-encerrar').classList.toggle('hidden', !rodando && !pausado);
    $('crono-descartar').classList.toggle('hidden', !rodando && !pausado);
    document.title = rodando ? `⏱ ${txt} — Estudos` : pausado ? `⏸ ${txt} — Estudos` : 'Estudos — mantini.ia.br';
  }
  setInterval(() => { if (timer?.inicio) atualizarCrono(); }, 1000);
  function iniciar() {
    if (!$('crono-disc').value) return toast('Cadastre uma disciplina primeiro (aba 📚 Edital).', true);
    if (timer?.acumulado && !timer.inicio) timer.inicio = Date.now();
    else timer = { plano: plano.id, inicio: Date.now(), acumulado: 0 };
    Object.assign(timer, { plano: plano.id, disc: $('crono-disc').value, top: $('crono-top').value, tipo: $('crono-tipo').value });
    salvarTimer(); atualizarCrono();
  }
  $('crono-iniciar').addEventListener('click', iniciar);
  $('crono-pausar').addEventListener('click', () => { timer.acumulado = decorrido(); timer.inicio = null; salvarTimer(); atualizarCrono(); });
  $('crono-descartar').addEventListener('click', () => { if (!confirm('Descartar o tempo do cronômetro?')) return; timer = null; salvarTimer(); atualizarCrono(); });
  $('crono-encerrar').addEventListener('click', () => {
    const min = Math.round(decorrido() / 60000);
    if (timer.inicio) { timer.acumulado = decorrido(); timer.inicio = null; salvarTimer(); atualizarCrono(); }
    if (min < 1) return toast('Menos de 1 minuto: nada para lançar. Retome ou descarte.', true);
    abrirSessao(null, { data: hoje(), minutos: min, disciplina_id: timer.disc, topico_id: timer.top || null, tipo: timer.tipo, doCrono: true });
  });
  ['crono-disc', 'crono-top', 'crono-tipo'].forEach((id) => $(id).addEventListener('change', () => {
    if (id === 'crono-disc') { if (timer) timer.top = ''; preencherTopicosCrono(); }
    if (timer) { Object.assign(timer, { disc: $('crono-disc').value, top: $('crono-top').value, tipo: $('crono-tipo').value }); salvarTimer(); }
  }));

  // ===================== Sessões =====================
  let sessaoEdit = null, sessaoDoCrono = false;
  function abrirSessao(id, pre) {
    const s = id ? sess.find((x) => x.id === id) : pre || { data: hoje(), tipo: 'teoria', disciplina_id: discs[0]?.id };
    sessaoEdit = id; sessaoDoCrono = !!pre?.doCrono;
    $('sess-titulo').textContent = id ? 'Editar estudo' : sessaoDoCrono ? 'Lançar o tempo do cronômetro' : 'Lançar estudo';
    $('se-data').value = s.data; $('se-tempo').value = s.minutos ? fmtMin(s.minutos).replace(' min', 'm') : '';
    $('se-tipo').innerHTML = Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${s.tipo === k ? 'selected' : ''}>${v}</option>`).join('');
    $('se-disc').innerHTML = opcoesDisc(s.disciplina_id, '(sem disciplina)');
    $('se-top').innerHTML = opcoesTop(s.disciplina_id, s.topico_id);
    $('se-q').value = s.questoes ?? ''; $('se-a').value = s.acertos ?? ''; $('se-obs').value = s.obs || '';
    $('se-marcar').value = ''; marcarVisivel();
    $('dlg-sessao').showModal();
  }
  function marcarVisivel() {
    const t = topPor($('se-top').value);
    $('se-marcar-wrap').classList.toggle('hidden', !t || t.status === 'visto');
    if (t && t.status === 'pendente' && !sessaoEdit) $('se-marcar').value = 'estudando';
  }
  $('se-disc').addEventListener('change', () => { $('se-top').innerHTML = opcoesTop($('se-disc').value); marcarVisivel(); });
  $('se-top').addEventListener('change', marcarVisivel);
  $('btn-lancar').addEventListener('click', () => abrirSessao());
  $('btn-lancar2').addEventListener('click', () => abrirSessao());
  $('form-sessao').addEventListener('submit', async (ev) => {
    if (ev.submitter?.value !== 'ok') return;
    ev.preventDefault();
    const minutos = parseTempo($('se-tempo').value);
    if (!(minutos > 0 && minutos <= 1440)) return toast('Tempo inválido. Ex.: 1h30, 90m ou 1:30.', true);
    const q = $('se-q').value === '' ? null : +$('se-q').value, a = $('se-a').value === '' ? null : +$('se-a').value;
    if (a != null && q == null) return toast('Informe quantas questões fez.', true);
    if (a != null && a > q) return toast('Os acertos não podem passar das questões feitas.', true);
    const row = { plano_id: plano.id, data: $('se-data').value, minutos, tipo: $('se-tipo').value, disciplina_id: $('se-disc').value || null,
      topico_id: $('se-top').value || null, questoes: q, acertos: a, obs: $('se-obs').value.trim() || null };
    const req = sessaoEdit ? sb.from('estudo_sessoes').update(row).eq('id', sessaoEdit) : sb.from('estudo_sessoes').insert(row);
    const { data, error } = await req.select().single();
    if (error) return fail(error);
    if (sessaoEdit) sess = sess.map((s) => (s.id === data.id ? data : s)); else sess.unshift(data);
    sess.sort((x, y) => y.data.localeCompare(x.data));
    const marcar = $('se-marcar').value, t = topPor(row.topico_id);
    if (marcar && t && !$('se-marcar-wrap').classList.contains('hidden')) await mudarStatus(t, marcar, true);
    if (sessaoDoCrono) { timer = null; salvarTimer(); atualizarCrono(); }
    $('dlg-sessao').close(); toast(`Lançado: ${fmtMin(minutos)}.`); render();
  });
  function renderSessoes() {
    const dias = +$('f-periodo').value, fd = $('f-disc').value;
    $('f-disc').innerHTML = opcoesDisc(fd, 'Todas');
    const desde = dias ? addDias(hoje(), -dias + 1) : '';
    const l = sess.filter((s) => (!desde || s.data >= desde) && (!fd || s.disciplina_id === fd));
    const q = soma(l, (s) => s.questoes), a = soma(l, (s) => s.acertos);
    $('sess-total').innerHTML = `<b>${fmtMin(soma(l, (s) => s.minutos))}</b> em ${l.length} sessões${q ? ` · ${q} questões, ${pct(a, q)}% de acerto` : ''}`;
    $('sess-body').innerHTML = l.map((s) => {
      const d = discPor(s.disciplina_id), t = topPor(s.topico_id);
      return `<tr><td style="white-space:nowrap">${brDate(s.data)}</td>
        <td><b>${esc(d?.nome || '—')}</b>${t ? `<div class="small muted">${esc(t.titulo)}</div>` : ''}${s.obs ? `<div class="small muted">${esc(s.obs)}</div>` : ''}</td>
        <td>${TIPOS[s.tipo] || s.tipo}</td><td class="num">${fmtMin(s.minutos)}</td><td class="num">${s.questoes ?? ''}</td>
        <td class="num">${s.acertos != null && s.questoes ? `${s.acertos} (${pct(s.acertos, s.questoes)}%)` : ''}</td>
        <td style="white-space:nowrap"><button data-edit-s="${s.id}" title="Editar">✎</button> <button class="danger" data-del-s="${s.id}" title="Excluir">✕</button></td></tr>`;
    }).join('') || '<tr><td colspan="7" class="vazio">Nenhuma sessão no período.</td></tr>';
  }
  ['f-periodo', 'f-disc'].forEach((id) => $(id).addEventListener('change', renderSessoes));
  $('sess-body').addEventListener('click', async (ev) => {
    const e = ev.target.closest('[data-edit-s]'), d = ev.target.closest('[data-del-s]');
    if (e) return abrirSessao(e.dataset.editS);
    if (d && confirm('Excluir esta sessão de estudo?')) {
      const { error } = await sb.from('estudo_sessoes').delete().eq('id', d.dataset.delS);
      if (error) return fail(error);
      sess = sess.filter((s) => s.id !== d.dataset.delS); render();
    }
  });

  // ===================== Tópicos: situação, domínio e revisões =====================
  async function atualizarTopico(t, patch) {
    const { data, error } = await sb.from('estudo_topicos').update(patch).eq('id', t.id).select().single();
    if (error) throw error;
    Object.assign(t, data);
  }
  async function mudarStatus(t, status, silencioso) {
    const patch = { status };
    if (status === 'visto' && t.status !== 'visto') Object.assign(patch, { estudado_em: t.estudado_em || hoje(), revisao_n: 0, proxima_revisao: addDias(hoje(), INTERV[0]) });
    if (status !== 'visto') Object.assign(patch, { revisao_n: 0, proxima_revisao: null });
    try { await atualizarTopico(t, patch); if (!silencioso) render(); } catch (e) { fail(e); }
  }
  async function revisar(id, r) {
    const t = topPor(id); if (!t) return;
    let n = t.revisao_n, dom = t.dominio;
    if (r === 'dificil') { n = 0; dom = Math.max(0, dom - 1); } else if (r === 'bom') { n += 1; dom = Math.max(dom, 2); } else { n += 2; dom = Math.min(5, Math.max(dom, 2) + 1); }
    const prox = addDias(hoje(), r === 'dificil' ? INTERV[0] : INTERV[Math.min(n, INTERV.length - 1)]);
    try { await atualizarTopico(t, { revisao_n: n, dominio: dom, proxima_revisao: prox }); toast(`Revisão registrada. Próxima em ${brDate(prox)}.`); render(); } catch (e) { fail(e); }
  }
  document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-rev]'); if (b) revisar(b.dataset.rev, b.dataset.r); });

  function renderRevisoes() {
    const h = hoje(), ate = addDias(h, 30);
    const l = tops.filter((t) => t.proxima_revisao && t.proxima_revisao <= ate).sort((a, b) => a.proxima_revisao.localeCompare(b.proxima_revisao));
    $('rev-body').innerHTML = l.map((t) => {
      const n = diasEntre(h, t.proxima_revisao), d = discPor(t.disciplina_id);
      const quando = n < 0 ? `<span class="pill atraso">${-n} dia${n < -1 ? 's' : ''} atrasada</span>` : n === 0 ? '<span class="pill estudando">hoje</span>' : n === 1 ? 'amanhã' : `${brDate(t.proxima_revisao)} <span class="small muted">(em ${n} dias)</span>`;
      return `<tr><td style="white-space:nowrap">${quando}</td><td>${esc(t.titulo)}</td><td class="small">${esc(d?.nome || '')}</td>
        <td class="num">${t.revisao_n + 1}ª</td><td>${estrelas(t)}</td><td><div class="rev-botoes">${botoesRevisao(t.id)}</div></td></tr>`;
    }).join('') || '<tr><td colspan="6" class="vazio">Nenhuma revisão nos próximos 30 dias. Marque tópicos como vistos (✓) no Edital para entrarem no ciclo.</td></tr>';
  }

  // ===================== Edital =====================
  const estrelas = (t) => `<span class="estrelas" data-dom="${t.id}" title="Domínio: ${t.dominio} de 5">${[1, 2, 3, 4, 5].map((i) => `<i data-v="${i}" class="${i <= t.dominio ? 'on' : ''}">★</i>`).join('')}</span>`;
  function renderEdital() {
    const q = norm($('q-topico').value), fs = $('f-status').value;
    const vistos = tops.filter((t) => t.status === 'visto').length;
    $('edital-resumo').textContent = `${discs.length} disciplinas · ${tops.length} tópicos · ${vistos} vistos (${pct(vistos, tops.length)}%)`;
    const blocos = [];
    $('lista-disc').innerHTML = discs.map((d) => {
      const todosT = topsDe(d.id), v = todosT.filter((t) => t.status === 'visto').length, p = pct(v, todosT.length);
      const l = todosT.filter((t) => (!q || norm(t.titulo).includes(q)) && (!fs || t.status === fs));
      if ((q || fs) && !l.length) return '';
      let cab = '';
      if (d.bloco && !blocos.includes(d.bloco)) { blocos.push(d.bloco); cab = `<h3 style="margin:18px 0 8px;font-size:14px;text-transform:uppercase;letter-spacing:.04em" class="muted">${esc(d.bloco)}</h3>`; }
      const horas = minDisc(d.id);
      return `${cab}<details class="disc" data-disc="${d.id}" ${abertas.has(d.id) || q || fs ? 'open' : ''}>
        <summary><span class="nome">${esc(d.nome)}<small>peso ${(+d.peso).toLocaleString('pt-BR')}${d.questoes ? ` · ${d.questoes} itens` : ''}${horas ? ` · ${fmtMin(horas)} estudados` : ''}</small></span>
          <span class="linha-barra"><span class="barra ${p === 100 ? 'ok' : ''}"><i style="width:${p}%"></i></span><span class="small muted">${v}/${todosT.length}</span></span></summary>
        <div class="topicos">${l.map((t) => linhaTopico(t)).join('') || '<div class="vazio" style="padding:8px">Sem tópicos. Use "+ Tópicos".</div>'}
          <div class="acoes-disc"><button data-add-top="${d.id}">+ Tópicos</button>${(() => { const n = mats.filter((m) => m.disciplina_id === d.id).length; return n ? `<button data-ver-mats="${d.id}">📎 Materiais (${n})</button>` : ''; })()}<button data-edit-disc="${d.id}">Editar disciplina</button>
          <button data-mover="${d.id}" data-dir="-1" title="Subir">▲</button><button data-mover="${d.id}" data-dir="1" title="Descer">▼</button></div></div>
      </details>`;
    }).join('') || '<div class="card vazio">Nenhuma disciplina. Use <b>+ Disciplina</b>, <b>Importar edital</b> ou <b>Carregar modelo</b>.</div>';
  }
  function linhaTopico(t) {
    const sub = (t.numero || '').includes('.');
    const rev = t.proxima_revisao ? (t.proxima_revisao <= hoje() ? '<span class="pill atraso">revisar</span>' : `<span class="extra">rev. ${brCurta(t.proxima_revisao)}</span>`) : '<span class="extra"></span>';
    const m = minTop(t.id);
    const icone = t.status === 'visto' ? '✓' : t.status === 'estudando' ? '◐' : '';
    return `<div class="topico"><button class="st ${t.status}" data-st="${t.id}" title="${STATUS[t.status]} — clique para mudar">${icone}</button>
      <div class="tt ${sub ? 'sub' : ''}" data-top="${t.id}">${t.numero ? `<span class="n">${esc(t.numero)}</span>` : ''}${esc(t.titulo)}${t.notas ? ' <span class="small muted" title="tem anotações">📝</span>' : ''}</div>
      ${rev}<span class="extra">${m ? fmtMin(m) : ''}</span>${estrelas(t)}</div>`;
  }
  $('lista-disc').addEventListener('toggle', (ev) => { const d = ev.target.closest('details.disc'); if (d) (d.open ? abertas.add(d.dataset.disc) : abertas.delete(d.dataset.disc)); }, true);
  $('lista-disc').addEventListener('click', async (ev) => {
    const st = ev.target.closest('[data-st]'), dom = ev.target.closest('[data-dom] i'), tt = ev.target.closest('[data-top]');
    const vm = ev.target.closest('[data-ver-mats]');
    if (vm) { matFiltroDisc = vm.dataset.verMats; location.hash = 'materiais'; return; }
    const add = ev.target.closest('[data-add-top]'), ed = ev.target.closest('[data-edit-disc]'), mv = ev.target.closest('[data-mover]');
    if (st) { const t = topPor(st.dataset.st); return mudarStatus(t, { pendente: 'estudando', estudando: 'visto', visto: 'pendente' }[t.status]); }
    if (dom) { const t = topPor(dom.parentElement.dataset.dom), v = +dom.dataset.v; try { await atualizarTopico(t, { dominio: t.dominio === v ? v - 1 : v }); render(); } catch (e) { fail(e); } return; }
    if (tt) return abrirTopico(tt.dataset.top);
    if (add) return abrirDisc(add.dataset.addTop, true);
    if (ed) return abrirDisc(ed.dataset.editDisc);
    if (mv) return moverDisc(mv.dataset.mover, +mv.dataset.dir);
  });
  // domínio também nas revisões
  $('rev-body').addEventListener('click', async (ev) => {
    const dom = ev.target.closest('[data-dom] i'); if (!dom) return;
    const t = topPor(dom.parentElement.dataset.dom), v = +dom.dataset.v;
    try { await atualizarTopico(t, { dominio: t.dominio === v ? v - 1 : v }); render(); } catch (e) { fail(e); }
  });
  ['q-topico', 'f-status'].forEach((id) => $(id).addEventListener('input', renderEdital));
  $('btn-expandir').addEventListener('click', () => {
    const todasAbertas = discs.every((d) => abertas.has(d.id));
    discs.forEach((d) => (todasAbertas ? abertas.delete(d.id) : abertas.add(d.id))); renderEdital();
  });
  async function moverDisc(id, dir) {
    const i = discs.findIndex((d) => d.id === id), j = i + dir;
    if (j < 0 || j >= discs.length) return;
    [discs[i], discs[j]] = [discs[j], discs[i]];
    try {
      await Promise.all(discs.map((d, k) => (d.ordem !== k ? sb.from('estudo_disciplinas').update({ ordem: k }).eq('id', d.id).then(({ error }) => { if (error) throw error; d.ordem = k; }) : null)));
      renderEdital();
    } catch (e) { fail(e); }
  }

  // ---- disciplina
  let discEdit = null;
  function abrirDisc(id, focoTopicos) {
    const d = id ? discPor(id) : { peso: 1 };
    discEdit = id || null;
    $('disc-titulo').textContent = id ? (focoTopicos ? 'Acrescentar tópicos' : 'Editar disciplina') : 'Nova disciplina';
    $('di-nome').value = d.nome || ''; $('di-bloco').value = d.bloco || ''; $('di-peso').value = d.peso ?? 1; $('di-q').value = d.questoes ?? '';
    $('di-topicos').value = ''; $('di-excluir').classList.toggle('hidden', !id);
    $('dlg-disc').showModal();
    if (focoTopicos) $('di-topicos').focus();
  }
  $('btn-nova-disc').addEventListener('click', () => abrirDisc());
  $('form-disc').addEventListener('submit', async (ev) => {
    if (ev.submitter?.value !== 'ok') return;
    ev.preventDefault();
    const row = { nome: $('di-nome').value.trim(), bloco: $('di-bloco').value.trim() || null, peso: +$('di-peso').value || 1, questoes: $('di-q').value === '' ? null : +$('di-q').value };
    const novos = $('di-topicos').value.split('\n').map((s) => s.trim().replace(/^[-•*]\s*/, '')).filter(Boolean);
    try {
      let d;
      if (discEdit) {
        const { data, error } = await sb.from('estudo_disciplinas').update(row).eq('id', discEdit).select().single();
        if (error) throw error; d = discPor(discEdit); Object.assign(d, data);
      } else {
        const { data, error } = await sb.from('estudo_disciplinas').insert({ ...row, plano_id: plano.id, ordem: discs.length }).select().single();
        if (error) throw error; d = data; discs.push(d);
      }
      if (novos.length) await inserirTopicos(d, novos.map((titulo) => ({ titulo })));
      abertas.add(d.id); $('dlg-disc').close(); toast('Disciplina salva.'); render(); preencherCrono();
    } catch (e) { fail(e); }
  });
  $('di-excluir').addEventListener('click', async () => {
    const d = discPor(discEdit), n = topsDe(d.id).length;
    if (!confirm(`Excluir "${d.nome}" e os ${n} tópicos dela? As sessões já lançadas continuam, sem disciplina.`)) return;
    const { error } = await sb.from('estudo_disciplinas').delete().eq('id', d.id);
    if (error) return fail(error);
    discs = discs.filter((x) => x.id !== d.id); tops = tops.filter((t) => t.disciplina_id !== d.id);
    sess.forEach((s) => { if (s.disciplina_id === d.id) { s.disciplina_id = null; s.topico_id = null; } });
    $('dlg-disc').close(); render(); preencherCrono();
  });
  async function inserirTopicos(d, lista) {
    const chave = (t) => (t.numero || '') + '|' + norm(t.titulo);     // o mesmo título pode repetir com outro número (ex.: 4.4 e 7.7)
    const existentes = new Set(topsDe(d.id).map(chave));
    let ordem = Math.max(-1, ...topsDe(d.id).map((t) => t.ordem)) + 1;
    const rows = lista.filter((t) => t.titulo && !existentes.has(chave(t)) && existentes.add(chave(t)))
      .map((t) => ({ disciplina_id: d.id, titulo: t.titulo.slice(0, 600), numero: t.numero || null, ordem: ordem++ }));
    for (let i = 0; i < rows.length; i += 500) {
      const { data, error } = await sb.from('estudo_topicos').insert(rows.slice(i, i + 500)).select();
      if (error) throw error;
      tops.push(...data);
    }
    return rows.length;
  }
  // Acrescenta disciplinas/tópicos (modelo ou edital importado); disciplina com o mesmo nome só recebe tópicos novos.
  async function aplicarDisciplinas(lista) {
    let nd = 0, nt = 0;
    for (const x of lista) {
      let d = discs.find((y) => norm(y.nome) === norm(x.nome));
      if (!d) {
        const { data, error } = await sb.from('estudo_disciplinas').insert({ plano_id: plano.id, nome: x.nome.slice(0, 160), bloco: x.bloco || null, peso: x.peso || 1, questoes: x.questoes ?? null, ordem: discs.length }).select().single();
        if (error) throw error; d = data; discs.push(d); nd++;
      }
      nt += await inserirTopicos(d, x.topicos.map((t) => (typeof t === 'string' ? { titulo: t } : t)));
    }
    return { nd, nt };
  }

  // ---- tópico
  let topEdit = null;
  function abrirTopico(id) {
    const t = topPor(id); topEdit = id;
    $('to-num').value = t.numero || ''; $('to-titulo').value = t.titulo; $('to-status').value = t.status; $('to-dom').value = t.dominio;
    $('to-rev').value = t.proxima_revisao || ''; $('to-notas').value = t.notas || '';
    const m = minTop(t.id), ns = sess.filter((s) => s.topico_id === t.id);
    const q = soma(ns, (s) => s.questoes), a = soma(ns, (s) => s.acertos);
    $('to-info').textContent = [t.estudado_em ? `Visto em ${brDate(t.estudado_em)}` : '', t.revisao_n ? `${t.revisao_n} revisões feitas` : '', m ? `${fmtMin(m)} estudados` : '', q ? `${q} questões (${pct(a, q)}% de acerto)` : ''].filter(Boolean).join(' · ');
    const ms = mats.filter((x) => x.topico_id === id);
    $('to-mats').innerHTML = ms.length ? '<div class="small muted">Materiais deste tópico:</div>' + ms.map((x) => x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${x.lido ? '✓ ' : ''}${esc(x.titulo)}</a>` : `<div class="small">${esc(x.titulo)}</div>`).join('') : '';
    $('dlg-top').showModal();
  }
  $('form-top').addEventListener('submit', async (ev) => {
    if (ev.submitter?.value !== 'ok') return;
    ev.preventDefault();
    const t = topPor(topEdit), status = $('to-status').value;
    const patch = { numero: $('to-num').value.trim() || null, titulo: $('to-titulo').value.trim(), status, dominio: Math.max(0, Math.min(5, +$('to-dom').value || 0)), notas: $('to-notas').value.trim() || null };
    if (status === 'visto' && t.status !== 'visto') Object.assign(patch, { estudado_em: t.estudado_em || hoje(), revisao_n: 0, proxima_revisao: addDias(hoje(), 1) });
    if ($('to-rev').value !== (t.proxima_revisao || '')) patch.proxima_revisao = $('to-rev').value || null;
    if (status !== 'visto' && t.status === 'visto' && !$('to-rev').value) Object.assign(patch, { revisao_n: 0, proxima_revisao: null });
    try { await atualizarTopico(t, patch); $('dlg-top').close(); render(); } catch (e) { fail(e); }
  });
  $('to-excluir').addEventListener('click', async () => {
    if (!confirm('Excluir este tópico?')) return;
    const { error } = await sb.from('estudo_topicos').delete().eq('id', topEdit);
    if (error) return fail(error);
    tops = tops.filter((t) => t.id !== topEdit);
    sess.forEach((s) => { if (s.topico_id === topEdit) s.topico_id = null; });
    $('dlg-top').close(); render();
  });

  // ---- importar edital (texto colado)
  function parseEdital(texto, juntar) {
    const linhas = String(texto || '').replace(/\r/g, '').split('\n');
    if (linhas.some((l) => /^\s*#\s*\S/.test(l))) {           // formato simples: "# Disciplina" + um tópico por linha
      const out = []; let cur = null;
      for (const l of linhas) {
        if (/^\s*#/.test(l)) out.push((cur = { nome: l.replace(/^\s*#+\s*/, '').trim(), topicos: [] }));
        else if (l.trim() && cur) cur.topicos.push({ titulo: l.trim().replace(/^[-•*]\s*/, '').replace(/^(\d+(?:\.\d+)*)\.?\s+/, ''), numero: (l.trim().match(/^(\d+(?:\.\d+)*)\.?\s+/) || [])[1] || null });
      }
      return out.filter((d) => d.nome && d.topicos.length);
    }
    // mantém as quebras de linha: um título de disciplina começa no início do texto, numa linha nova ou depois de ". " / "; "
    const t = String(texto || '').replace(/[ \t\u00a0]+/g, ' ').trim()
      .replace(/(^|\n) ?CARGO \d+ ?:[^\n]*(?:\n[A-ZÀ-ÖØ-Þ ]+(?=\n))?/g, '$1');   // cabeçalho "CARGO 4: ESPECIALISTA… – FORMAÇÃO: …" (pode quebrar a linha)
    // o título pode quebrar de linha ("…NO AMBIENTE\nDIGITAL E…") e ter sigla no plural ("APIs")
    // e alguns editais separam com ponto: "PROTEÇÃO DE DADOS PESSOAIS. Lei Geral…"
    const re = /(^|\n|[.;] )\s*([A-ZÀ-ÖØ-Þ](?:[A-ZÀ-ÖØ-Þ0-9 ,\-–\/()ºª&\n]|(?<=[A-Z])s(?=[\s,]))+?)\s*(?::\s|\.\s(?=[A-ZÀ-Ý][a-zà-ÿ]))/g;
    const cabs = [];
    let m;
    while ((m = re.exec(t))) {
      let nome = m[2].replace(/\s*\n\s*/g, ' ').trim().replace(/^[\s,\-–]+|[\s,\-–]+$/g, '');
      if ((nome.match(/[A-ZÀ-Þ]/g) || []).length < 4) continue;
      if (t[re.lastIndex - 2] === '.' && nome.split(' ').length < 3) continue;   // com ponto, só título de 3+ palavras
      if (/\)$/.test(nome) && !nome.includes('(')) continue;
      cabs.push({ nome, ini: m.index + m[1].length, fim: re.lastIndex });
      re.lastIndex -= 1;                                     // o espaço final pode abrir o próximo item
    }
    // títulos de bloco antes da disciplina ("CONHECIMENTOS BÁSICOS LÍNGUA PORTUGUESA" ou num trecho sem itens)
    const BLOCO = /^(CONHECIMENTOS (?:BÁSICOS|GERAIS|ESPECÍFICOS|COMPLEMENTARES|COMUNS)(?: PARA [^:]*?CARGOS?)?)(?:\s+(.*))?$/;
    const out = [];
    let bloco = null;
    cabs.forEach((c, i) => {
      const antes = t.slice(i ? cabs[i - 1].fim : 0, c.ini);
      const bAntes = antes.match(/CONHECIMENTOS (?:BÁSICOS|GERAIS|ESPECÍFICOS|COMPLEMENTARES|COMUNS)/g);
      if (bAntes) bloco = tituloDisciplina(bAntes[bAntes.length - 1]);
      let nome = c.nome;
      const mb = nome.match(BLOCO);
      if (mb) { bloco = tituloDisciplina(mb[1]); nome = mb[2] || ''; }
      if (/^CARGO\s+\d+\b/i.test(nome)) return;                // "CARGO 4: ESPECIALISTA… – FORMAÇÃO: …" é cabeçalho, não disciplina
      const corpo = t.slice(c.fim, i + 1 < cabs.length ? cabs[i + 1].ini : t.length).replace(/\s+/g, ' ')
        .replace(/\s*CONHECIMENTOS (?:BÁSICOS|GERAIS|ESPECÍFICOS|COMPLEMENTARES|COMUNS)(?: PARA [^.]*?CARGOS?)?\s*$/, '');
      const itens = itensNumerados(corpo, juntar);
      if (nome && itens.length) out.push({ nome: tituloDisciplina(nome), bloco, topicos: itens });
    });
    return out;
  }
  // "Noções de Direito Administrativo" a partir de "NOÇÕES DE DIREITO ADMINISTRATIVO"
  function tituloDisciplina(s) {
    const peq = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'a', 'o', 'à', 'ao', 'para', 'na', 'no', 'com']);
    const siglas = /^(LGPD|ANPD|TI|TIC|GDPR|ISO|IEC|ABNT|NBR|LAI|CF|STF|CNPD|IA|II|III|IV)$/;
    return s.toLowerCase().split(' ').map((w, i) => {
      const nucleo = w.replace(/[^\p{L}\d]/gu, '');
      if (nucleo === 'apis') return w.replace('apis', 'APIs');
      if (siglas.test(nucleo.toUpperCase())) return w.toUpperCase();
      if (i && peq.has(w)) return w;
      return w.replace(/\p{L}/u, (c) => c.toUpperCase());
    }).join(' ');
  }
  function itensNumerados(corpo, juntar) {
    const re = /(^|\s)(\d{1,2}(?:\.\d{1,2}){0,3})\.?(?=\s+\S)/g;   // não consome o espaço: "Top 10. 5 Item" ainda acha o 5
    const aceitos = []; let cur = [], m;
    while ((m = re.exec(corpo))) {
      const p = m[2].split('.').map(Number);
      let ok = false;
      if (!cur.length) ok = p.length === 1 && p[0] === 1;
      else if (p.length === cur.length + 1) ok = p.slice(0, -1).every((x, k) => x === cur[k]) && p[p.length - 1] <= 2;   // tolera edital que pula o x.1
      else if (p.length <= cur.length) ok = p.slice(0, -1).every((x, k) => x === cur[k]) && p[p.length - 1] === cur[p.length - 1] + 1;
      if (ok) { aceitos.push({ numero: m[2], ini: m.index + m[1].length, fim: re.lastIndex }); cur = p; }
    }
    const limpar = (s) => s.trim().replace(/[\s.;,:]+$/, '');
    if (!aceitos.length) return corpo.split(/;\s+|\.\s+(?=[A-ZÀ-Ý])/).map(limpar).filter((s) => s.length > 2).map((titulo) => ({ titulo, numero: null }));
    const itens = aceitos.map((a, i) => ({ numero: a.numero, titulo: limpar(corpo.slice(a.fim, i + 1 < aceitos.length ? aceitos[i + 1].ini : corpo.length)) })).filter((x) => x.titulo);
    if (!juntar) return itens;
    const out = [];
    for (const it of itens) {
      const pai = out[out.length - 1];
      if (it.numero.includes('.') && pai && it.numero.split('.')[0] === pai.numero) pai.titulo += (pai.temSub ? '; ' : ': ') + it.titulo, (pai.temSub = true);
      else out.push({ ...it });
    }
    return out.map(({ numero, titulo }) => ({ numero, titulo }));
  }
  let importado = [];
  function previa() {
    importado = parseEdital($('imp-texto').value, $('imp-juntar').checked);
    $('imp-ok').disabled = !importado.length;
    $('imp-previa').innerHTML = importado.length
      ? `<b>${importado.length} disciplinas · ${soma(importado, (d) => d.topicos.length)} tópicos</b>` + importado.map((d) => `<h4>${esc(d.nome)} <span class="muted small">(${d.topicos.length})</span></h4><ol>${d.topicos.slice(0, 60).map((t) => `<li style="list-style:none">${t.numero ? `<span class="muted">${esc(t.numero)}</span> ` : ''}${esc(t.titulo)}</li>`).join('')}${d.topicos.length > 60 ? '<li class="muted" style="list-style:none">…</li>' : ''}</ol>`).join('')
      : '<span class="muted">Nada reconhecido ainda. Confira se cada disciplina está em MAIÚSCULAS seguida de dois-pontos.</span>';
  }
  let previaTimer;
  $('imp-texto').addEventListener('input', () => { clearTimeout(previaTimer); previaTimer = setTimeout(previa, 250); });
  $('imp-juntar').addEventListener('change', previa);
  $('btn-importar').addEventListener('click', () => { $('imp-texto').value = ''; previa(); $('dlg-importar').showModal(); });
  $('form-importar').addEventListener('submit', async (ev) => {
    if (ev.submitter?.value !== 'ok') return;
    ev.preventDefault();
    const peso = +$('imp-peso').value || 1;
    try {
      $('imp-ok').disabled = true;
      const r = await aplicarDisciplinas(importado.map((d) => ({ ...d, peso })));
      $('dlg-importar').close(); toast(`Importado: ${r.nd} disciplinas novas e ${r.nt} tópicos.`); render(); preencherCrono();
    } catch (e) { fail(e); $('imp-ok').disabled = false; }
  });

  // ---- modelos
  const botaoModelo = (m) => `<button class="modelo-btn" data-modelo="${m.id}"><b>${esc(m.titulo)}</b><span>${esc(m.descricao)} · ${m.disciplinas.length} disciplinas, ${soma(m.disciplinas, (d) => d.topicos.length)} tópicos</span></button>`;
  $('btn-modelo').addEventListener('click', () => { $('lista-modelos').innerHTML = MODELOS.map(botaoModelo).join(''); $('dlg-modelos').showModal(); });
  $('modelos-fechar').addEventListener('click', () => $('dlg-modelos').close());
  $('lista-modelos').addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-modelo]'); if (!b) return;
    const m = MODELOS.find((x) => x.id === b.dataset.modelo);
    try { b.disabled = true; const r = await aplicarDisciplinas(m.disciplinas); $('dlg-modelos').close(); toast(`Modelo carregado: ${r.nd} disciplinas e ${r.nt} tópicos novos.`); render(); preencherCrono(); }
    catch (e) { fail(e); b.disabled = false; }
  });

  // ===================== Simulados =====================
  const liquida = (s) => s.certas - s.erradas;
  function renderSimulados() {
    $('sim-body').innerHTML = sims.map((s) => `<tr><td style="white-space:nowrap">${brDate(s.data)}</td><td><b>${esc(s.nome)}</b>${s.obs ? `<div class="small muted">${esc(s.obs)}</div>` : ''}${(s.por_disciplina || []).length ? `<div class="small muted">${s.por_disciplina.map((p) => `${esc(p.nome)}: ${p.certas - p.erradas}/${p.total}`).join(' · ')}</div>` : ''}</td>
      <td class="num">${s.total}</td><td class="num pos">${s.certas}</td><td class="num neg">${s.erradas}</td><td class="num">${s.total - s.certas - s.erradas}</td>
      <td class="num"><b>${liquida(s)}</b></td><td class="num">${pct(liquida(s), s.total)}%</td><td style="white-space:nowrap">${s.origem === 'questoes' ? `<button data-ver-sim="${s.id}" title="Ver correção">👁</button> ` : ''}<button class="danger" data-del-sim="${s.id}" title="Excluir">✕</button></td></tr>`).join('')
      || '<tr><td colspan="9" class="vazio">Nenhum simulado lançado.</td></tr>';
    const ult = sims.slice(0, 12).reverse();
    $('sim-grafico-card').classList.toggle('hidden', !ult.length);
    $('sim-grafico').innerHTML = ult.map((s) => { const p = pct(liquida(s), s.total); return `<div class="col" title="${esc(s.nome)}"><b>${p}%</b><i class="${p >= 60 ? 'ok' : ''}" style="height:${Math.max(0, p)}%"></i><span>${brCurta(s.data)}</span></div>`; }).join('');
  }
  $('sim-body').addEventListener('click', async (ev) => {
    const v = ev.target.closest('[data-ver-sim]'); if (v) return verSimulado(v.dataset.verSim);
    const b = ev.target.closest('[data-del-sim]'); if (!b || !confirm('Excluir este simulado? (as respostas dele também)')) return;
    const { error } = await sb.from('estudo_simulados').delete().eq('id', b.dataset.delSim);
    if (error) return fail(error);
    sims = sims.filter((s) => s.id !== b.dataset.delSim); resps = resps.filter((r) => r.simulado_id !== b.dataset.delSim); render();
  });
  $('btn-novo-sim').addEventListener('click', () => {
    $('form-sim').reset(); $('si-data').value = hoje(); $('si-nome').value = `Simulado ${sims.length + 1}`;
    $('si-disc').innerHTML = discs.map((d) => `<tr data-d="${d.id}"><td>${esc(d.nome)}</td>${['t', 'c', 'e'].map((k) => `<td class="num"><input type="number" min="0" step="1" data-k="${k}" style="width:80px"></td>`).join('')}</tr>`).join('');
    calcSim(); $('dlg-sim').showModal();
  });
  function linhasSim() {
    return [...$('si-disc').querySelectorAll('tr')].map((tr) => {
      const v = (k) => +tr.querySelector(`[data-k="${k}"]`).value || 0;
      return { disciplina_id: tr.dataset.d, nome: discPor(tr.dataset.d)?.nome, total: v('t'), certas: v('c'), erradas: v('e') };
    }).filter((x) => x.total || x.certas || x.erradas);
  }
  function calcSim(ev) {
    const l = linhasSim();
    if (l.length && ev?.target?.closest('#si-disc')) { $('si-total').value = soma(l, (x) => x.total); $('si-certas').value = soma(l, (x) => x.certas); $('si-erradas').value = soma(l, (x) => x.erradas); }
    const t = +$('si-total').value || 0, c = +$('si-certas').value || 0, e = +$('si-erradas').value || 0;
    $('si-calc').innerHTML = t ? (c + e > t ? '<span class="error">Certas + erradas passam do total de itens.</span>' : `Nota líquida: <b>${c - e}</b> de ${t} (${pct(c - e, t)}%) · ${t - c - e} em branco`) : '';
  }
  $('form-sim').addEventListener('input', calcSim);
  $('form-sim').addEventListener('submit', async (ev) => {
    if (ev.submitter?.value !== 'ok') return;
    ev.preventDefault();
    const row = { plano_id: plano.id, nome: $('si-nome').value.trim(), data: $('si-data').value, total: +$('si-total').value, certas: +$('si-certas').value, erradas: +$('si-erradas').value,
      minutos: +$('si-min').value || null, obs: $('si-obs').value.trim() || null, por_disciplina: linhasSim() };
    if (row.certas + row.erradas > row.total) return toast('Certas + erradas passam do total de itens.', true);
    const { data, error } = await sb.from('estudo_simulados').insert(row).select().single();
    if (error) return fail(error);
    sims.unshift(data); sims.sort((a, b) => b.data.localeCompare(a.data));
    $('dlg-sim').close(); toast(`Simulado salvo: nota líquida ${liquida(data)}.`); render();
  });

  // ===================== Questões (banco de provas certo/errado) =====================
  let provaAberta = null;
  const textoPor = (id) => textosQ.find((t) => t.id === id);
  const provaPor = (id) => provas.find((p) => p.id === id);
  const ultimaResp = () => { const m = new Map(); resps.forEach((r) => m.set(r.item_id, r)); return m; };   // resps em ordem de data
  const validos = () => itensQ.filter((i) => i.gabarito === 'C' || i.gabarito === 'E');
  function errosAgora() { const u = ultimaResp(); return validos().filter((i) => u.get(i.id)?.correta === false); }

  // --- classificação automática por palavras do edital (disciplina e tópico)
  const PARADA = new Set('acerca sobre entre como pela pelo pelos pelas para com sem que dos das nos nas aos uma uns umas seus suas sua seu este esta esse essa isso isto aquele julgue itens item seguir seguem seguintes subsequentes proximos proximo relativos relativo respeito texto considerando caso deve devem pode podem sera serao ser sao esta estao forma modo base acordo segundo conforme cada todo toda todos todas outro outra outros outras mais menos quando onde qual quais ainda apenas tambem bem alem desde lei leis nocoes nocao conceitos geral gerais publica publico publicas publicos brasil federal nacional resolucao resolucoes servico servicos tipologia tipologias aspectos disposto disposicoes previsoes relacao referente refere pessoal'.split(' '));
  const tokens = (s) => norm(s).replace(/(\d)\.(\d)/g, '$1$2').split(/[^a-z0-9]+/).filter((w) => (w.length >= 4 || /^\d{3,}$/.test(w)) && !PARADA.has(w)).map((w) => (/^\d/.test(w) ? w : w.slice(0, 7)));
  function vocabularios() {
    const v = discs.map((d) => {
      const m = new Map();
      const add = (txt, peso) => tokens(txt).forEach((t) => m.set(t, (m.get(t) || 0) + peso));
      add(d.nome, 3); topsDe(d.id).forEach((t) => add(t.titulo, 1));
      return { d, m };
    });
    const df = new Map(); v.forEach(({ m }) => m.forEach((_, t) => df.set(t, (df.get(t) || 0) + 1)));
    return { v, idf: (t) => Math.log(1 + v.length / (df.get(t) || 1)) };
  }
  const REGRAS = [
    [/\bLGPD\b|13\.709|prote[cç][aã]o de dados pessoais/i, /lgpd|protecao de dados/],
    [/\bANPD\b|autoridade nacional de prote/i, /anpd/],
    [/\bGDPR\b|direito comparado|uni[aã]o europeia.*dados/i, /comparad/],
    [/\bCF\b|constitui[cç][aã]o federal|constitucional/i, /constitucional/],
    [/9\.784|processo administrativo|atos? administrativ|administra[cç][aã]o (p[uú]blica )?(direta|indireta)|poderes administrativos|improbidade|8\.112|licita[cç]/i, /administrativo/],
    [/\bLAI\b|acesso [àa] informa[cç][aã]o|12\.527/i, /administrativo|transparen/],
    [/ag[eê]ncias? regulador|regula[cç][aã]o|regulat[oó]ri|13\.848|impacto regulat/i, /regulacao|agencias/],
    [/seguran[cç]a da informa|ciberseguran|seguran[cç]a cibern|incidentes? de seguran|criptograf|ISO\/IEC 27/i, /seguranca/],
    [/marco civil|12\.965|crimes? cibern|direito digital/i, /digital/],
    [/intelig[eê]ncia artificial|computa[cç][aã]o em nuvem|bancos? de dados|big data|ci[eê]ncia de dados/i, /tecnologia|tratamento de dados/],
    [/governan[cç]a p[uú]blica|gest[aã]o de riscos|planejamento estrat|[eé]tica no servi|conflito de interesses/i, /administracao publica|governanca/],
    [/racioc[ií]nio l[oó]gico|proposi[cç]|probabilidade|estat[ií]stica|an[aá]lise combinat/i, /logic|raciocinio|estatist/],
  ];
  const INGLES = /\b(the|and|of|to|is|are|which|with|that|according|text)\b/gi;
  // o comando ("Acerca de X, julgue…") diz o assunto; o enunciado só desempata. Sem certeza, fica sem disciplina.
  function classificarGrupo(comando, textoBase, enunciados, voc) {
    const port = discs.find((d) => /portugu/i.test(d.nome)), ing = discs.find((d) => /ingl/i.test(d.nome));
    const tudo = [comando, textoBase, enunciados].join(' ');
    if (ing && ((tudo.match(INGLES) || []).length > tudo.split(/\s+/).length * 0.08 || /\bjudge\b/i.test(comando))) return { d: ing, conf: 1 };
    if (port && textoBase && /lingu[ií]stic|gramatical|coes[aã]o|coer[eê]ncia|sentidos|ideias|vocábulo|pontua|tipologia textual|gênero textual/i.test(comando)) return { d: port, conf: 1 };
    // assuntos inequívocos no comando → disciplina cujo nome combina (se o plano tiver uma)
    for (const [re, nome] of REGRAS) {
      if (!re.test(comando)) continue;
      const d = discs.find((x) => nome.test(norm(x.nome)));
      if (d) return { d, conf: 1 };
    }
    const cmd = new Set(tokens(comando.replace(/julgue.*$/i, ''))), en = new Set(tokens(enunciados));
    const sc = voc.v.map(({ d, m }) => {
      let s = 0;
      for (const t of cmd) if (m.has(t)) s += 3 * Math.min(m.get(t), 3) * voc.idf(t);
      for (const t of en) if (m.has(t)) s += 0.5 * Math.min(m.get(t), 3) * voc.idf(t);
      return { d, s };
    }).sort((a, b) => b.s - a.s);
    const [p1, p2] = sc;
    return p1 && p1.s >= 8 && p1.s >= 1.35 * (p2?.s || 0) ? { d: p1.d, conf: p1.s / ((p2?.s || 0) + 1) } : null;
  }
  function topicoDe(d, txt) {
    const tk = new Set(tokens(txt)); let melhor = null;
    for (const t of topsDe(d.id)) {
      const tt = [...new Set(tokens(t.titulo))]; if (!tt.length) continue;
      const sc = tt.filter((x) => tk.has(x)).length / Math.sqrt(tt.length);
      if (!melhor || sc > melhor.sc) melhor = { t, sc };
    }
    return melhor && melhor.sc >= 0.9 ? melhor.t : null;
  }
  // itens com o mesmo comando são do mesmo assunto: classifica o grupo todo junto
  function classificar(itens, textoDe) {
    const voc = vocabularios(), grupos = [];
    for (const i of itens) { const g = grupos[grupos.length - 1]; if (g && g.comando === i.comando) g.itens.push(i); else grupos.push({ comando: i.comando, itens: [i] }); }
    for (const g of grupos) {
      const r = classificarGrupo(g.comando || '', textoDe(g.itens[0]) || '', g.itens.map((i) => i.enunciado).join(' '), voc);
      for (const i of g.itens) {
        i.disciplina_id = r ? r.d.id : null;
        const t = r ? topicoDe(r.d, (g.comando || '') + ' ' + i.enunciado) : null;
        i.topico_id = t ? t.id : null;
      }
    }
    return itens;
  }

  // --- lista de provas
  function renderQuestoes() {
    $('q-lista').classList.toggle('hidden', !!provaAberta);
    $('q-prova').classList.toggle('hidden', !provaAberta);
    if (provaAberta) return renderProva();
    const u = ultimaResp(), resp = (l) => l.filter((i) => u.has(i.id)), cert = (l) => l.filter((i) => u.get(i.id)?.correta === true).length;
    const qv = validos(), r = resp(qv);
    $('q-resumo').textContent = `${itensQ.length} itens em ${provas.length} provas · ${r.length} respondidos${r.length ? ` · ${pct(cert(r), r.length)}% de acerto (última resposta)` : ''}`;
    const ne = errosAgora().length; $('n-erros').textContent = ne; $('btn-erros').disabled = !ne;
    $('provas-body').innerHTML = provas.map((p) => {
      const l = itensQ.filter((i) => i.prova_id === p.id), rr = resp(l);
      return `<tr><td><b>${esc(p.nome)}</b><div class="small muted">${[p.banca, p.ano, p.arquivo].filter(Boolean).map(esc).join(' · ')}</div></td>
        <td class="num">${l.length}${l.some((i) => i.gabarito === 'X') ? ` <span class="small muted">(${l.filter((i) => i.gabarito === 'X').length} anul.)</span>` : ''}</td>
        <td class="num ${l.some((i) => !i.disciplina_id) ? 'neg' : ''}">${l.filter((i) => !i.disciplina_id).length || ''}</td>
        <td class="num">${rr.length || ''}</td><td class="num">${rr.length ? pct(cert(rr), rr.length) + '%' : ''}</td>
        <td style="white-space:nowrap"><button data-ver-prova="${p.id}">Ver itens</button> <button class="danger" data-del-prova="${p.id}" title="Excluir prova">✕</button></td></tr>`;
    }).join('') || '<tr><td colspan="6" class="vazio">Nenhuma prova ainda. Clique em <b>📄 Importar prova (PDF)</b>.</td></tr>';
    const linhas = [...discs.map((d) => ({ nome: d.nome, l: qv.filter((i) => i.disciplina_id === d.id) })), { nome: 'Sem disciplina', l: qv.filter((i) => !i.disciplina_id) }].filter((x) => x.l.length);
    $('q-disc-body').innerHTML = linhas.map((x) => { const rr = resp(x.l); return `<tr><td>${esc(x.nome)}</td><td class="num">${x.l.length}</td><td class="num">${rr.length || ''}</td><td class="num">${rr.length ? pct(cert(rr), rr.length) + '%' : ''}</td><td class="num neg">${rr.filter((i) => u.get(i.id).correta === false).length || ''}</td></tr>`; }).join('')
      || '<tr><td colspan="5" class="vazio">—</td></tr>';
  }
  $('provas-body').addEventListener('click', async (ev) => {
    const v = ev.target.closest('[data-ver-prova]'), d = ev.target.closest('[data-del-prova]');
    if (v) { provaAberta = v.dataset.verProva; return renderQuestoes(); }
    if (d) {
      const p = provaPor(d.dataset.delProva);
      if (!confirm(`Excluir a prova "${p.nome}" com os itens e as respostas dadas a eles?`)) return;
      const { error } = await sb.from('estudo_provas').delete().eq('id', p.id);
      if (error) return fail(error);
      const fora = new Set(itensQ.filter((i) => i.prova_id === p.id).map((i) => i.id));
      provas = provas.filter((x) => x.id !== p.id); itensQ = itensQ.filter((i) => !fora.has(i.id)); textosQ = textosQ.filter((t) => t.prova_id !== p.id); resps = resps.filter((r) => !fora.has(r.item_id));
      render();
    }
  });
  $('q-voltar').addEventListener('click', () => { provaAberta = null; renderQuestoes(); });

  // --- itens de uma prova
  function renderProva() {
    const p = provaPor(provaAberta); if (!p) { provaAberta = null; return renderQuestoes(); }
    const l = itensQ.filter((i) => i.prova_id === p.id);
    $('qp-nome').textContent = p.nome;
    $('qp-sub').textContent = `${l.length} itens (${l[0]?.numero ?? ''}–${l[l.length - 1]?.numero ?? ''}) · ${l.filter((i) => !i.disciplina_id).length} sem disciplina · clique no item para ver inteiro`;
    $('qp-disc').innerHTML = opcoesDisc($('qp-disc').value, '(sem disciplina)');
    if (!$('qp-de').value && l.length) { $('qp-de').value = l[0].numero; $('qp-ate').value = l[l.length - 1].numero; }
    let cmd = null;
    $('qp-body').innerHTML = l.map((i) => {
      const cab = i.comando !== cmd ? `<tr><td></td><td colspan="3" class="small muted" style="padding-top:14px"><i>${esc(i.comando || '(sem comando)')}</i>${i.texto_id ? ` <span class="pill">${esc(textoPor(i.texto_id)?.rotulo || 'texto')}</span>` : ''}</td></tr>` : '';
      cmd = i.comando;
      const t = topPor(i.topico_id);
      return `${cab}<tr><td class="num">${i.numero}</td><td><span class="pill ${i.gabarito === 'C' ? 'visto' : i.gabarito === 'E' ? 'atraso' : ''}">${i.gabarito || '?'}</span></td>
        <td><select data-item-disc="${i.id}" style="max-width:220px">${opcoesDisc(i.disciplina_id, '(sem disciplina)')}</select>${t ? `<div class="small muted" title="tópico sugerido">${esc(t.titulo.slice(0, 60))}</div>` : ''}</td>
        <td class="qp-item" data-abrir><span class="curto">${esc(i.enunciado.slice(0, 160))}${i.enunciado.length > 160 ? '…' : ''}</span><div class="full">${i.texto_id ? `<div class="run-texto">${esc(textoPor(i.texto_id)?.texto || '')}</div>` : ''}${esc(i.enunciado)}</div></td></tr>`;
    }).join('');
  }
  $('qp-body').addEventListener('click', (ev) => { const c = ev.target.closest('[data-abrir]'); if (c && !ev.target.closest('select')) c.classList.toggle('aberto'); });
  $('qp-body').addEventListener('change', async (ev) => {
    const s = ev.target.closest('[data-item-disc]'); if (!s) return;
    await salvarDiscItens([itensQ.find((i) => i.id === s.dataset.itemDisc)], s.value || null);
  });
  async function salvarDiscItens(lista, discId, topicos) {
    try {
      for (const i of lista) {
        const patch = { disciplina_id: discId, topico_id: topicos ? topicos.get(i.id) || null : null };
        const { error } = await sb.from('estudo_itens').update(patch).eq('id', i.id);
        if (error) throw error;
        Object.assign(i, patch);
      }
      toast(`${lista.length} ${lista.length === 1 ? 'item atualizado' : 'itens atualizados'}.`); renderProva();
    } catch (e) { fail(e); }
  }
  $('qp-aplicar').addEventListener('click', () => {
    const de = +$('qp-de').value, ate = +$('qp-ate').value;
    const l = itensQ.filter((i) => i.prova_id === provaAberta && i.numero >= de && i.numero <= ate);
    if (!l.length) return toast('Nenhum item nessa faixa.', true);
    salvarDiscItens(l, $('qp-disc').value || null);
  });
  $('qp-classificar').addEventListener('click', async () => {
    const l = itensQ.filter((i) => i.prova_id === provaAberta);
    const copia = classificar(l.map((i) => ({ ...i })), (i) => textoPor(i.texto_id)?.texto);
    const mud = copia.filter((c, k) => !l[k].disciplina_id && c.disciplina_id);
    if (!mud.length) return toast('Nada a classificar (ou nenhuma disciplina reconheceu os itens).');
    for (const c of mud) {
      const i = l.find((x) => x.id === c.id);
      const { error } = await sb.from('estudo_itens').update({ disciplina_id: c.disciplina_id, topico_id: c.topico_id }).eq('id', i.id);
      if (error) return fail(error);
      i.disciplina_id = c.disciplina_id; i.topico_id = c.topico_id;
    }
    toast(`${mud.length} itens classificados.`); renderProva();
  });

  // --- importar PDF
  let lido = null;
  $('btn-imp-prova').addEventListener('click', () => {
    $('form-prova').reset(); lido = null; $('pr-previa').classList.add('hidden'); $('pr-ok').disabled = true; $('pr-status').textContent = '';
    $('dlg-prova').showModal();
  });
  $('pr-ler').addEventListener('click', async () => {
    const arq = $('pr-arq').files[0];
    if (!arq) return toast('Escolha o PDF do caderno de provas.', true);
    $('pr-status').textContent = 'Lendo o PDF…'; $('pr-ler').disabled = true;
    try {
      lido = await ProvaPDF.lerProva(arq, $('pr-gab').files[0] || null, $('pr-gab-txt').value.trim() || null);
      const it = lido.itens, semGab = it.filter((i) => !i.gabarito), anul = it.filter((i) => i.gabarito === 'X');
      const blocos = [...new Set(it.map((i) => i.bloco).filter(Boolean))].join(' / ');
      $('pr-nome').value = [lido.orgao, lido.ano].filter(Boolean).join(' ') + (blocos ? ' — ' + blocos : '') || arq.name.replace(/\.pdf$/i, '');
      $('pr-ano').value = lido.ano || '';
      if (discs.length && $('pr-classificar').checked) classificar(it, (i) => lido.textos.find((t) => t.rotulo === i.rotulo_texto)?.texto);
      $('pr-status').innerHTML = it.length
        ? `<b>${it.length} itens</b> (${it[0].numero}–${it[it.length - 1].numero}) · ${lido.textos.length} textos de apoio · gabarito ${it.length - semGab.length}/${it.length}${anul.length ? ` · ${anul.length} anulados` : ''}${semGab.length ? ` · <span class="error">${semGab.length} sem gabarito</span>` : ''}`
        : '<span class="error">Nenhum item reconhecido. É um caderno de provas objetivas certo/errado do Cebraspe?</span>';
      let cmd = null;
      $('pr-lista').innerHTML = it.map((i) => {
        const cab = i.comando !== cmd ? `<h4>${esc(i.comando || '(sem comando)')}${i.rotulo_texto ? ` <span class="pill">${esc(i.rotulo_texto)}</span>` : ''}</h4>` : ''; cmd = i.comando;
        return `${cab}<div><b>${i.numero}</b> <span class="pill ${i.gabarito === 'C' ? 'visto' : i.gabarito === 'E' ? 'atraso' : ''}">${i.gabarito || '?'}</span> ${esc(i.enunciado.slice(0, 140))}${i.enunciado.length > 140 ? '…' : ''}${i.disciplina_id ? ` <span class="small muted">→ ${esc(discPor(i.disciplina_id)?.nome)}</span>` : ''}</div>`;
      }).join('');
      $('pr-previa').classList.toggle('hidden', !it.length); $('pr-ok').disabled = !it.length;
    } catch (e) { console.error(e); $('pr-status').innerHTML = `<span class="error">Não consegui ler o PDF: ${esc(e.message || e)}</span>`; }
    $('pr-ler').disabled = false;
  });
  $('form-prova').addEventListener('submit', async (ev) => {
    if (ev.submitter?.value !== 'ok') return;
    ev.preventDefault();
    if (!lido) return;
    $('pr-ok').disabled = true;
    try {
      if (!$('pr-classificar').checked) lido.itens.forEach((i) => { i.disciplina_id = null; i.topico_id = null; });
      const { data: p, error } = await sb.from('estudo_provas').insert({ plano_id: plano.id, nome: $('pr-nome').value.trim() || 'Prova', banca: $('pr-banca').value.trim() || null, ano: +$('pr-ano').value || null, arquivo: $('pr-arq').files[0]?.name || null }).select().single();
      if (error) throw error;
      provas.push(p);
      const mapa = {};
      if (lido.textos.length) {
        const { data, error: e2 } = await sb.from('estudo_textos').insert(lido.textos.map((t) => ({ prova_id: p.id, rotulo: t.rotulo, texto: t.texto }))).select();
        if (e2) throw e2;
        data.forEach((t) => (mapa[t.rotulo] = t.id)); textosQ.push(...data);
      }
      const rows = lido.itens.map((i) => ({ prova_id: p.id, numero: i.numero, bloco: i.bloco, comando: i.comando, texto_id: mapa[i.rotulo_texto] || null, enunciado: i.enunciado, gabarito: i.gabarito, disciplina_id: i.disciplina_id || null, topico_id: i.topico_id || null }));
      for (let k = 0; k < rows.length; k += 200) {
        const { data, error: e3 } = await sb.from('estudo_itens').insert(rows.slice(k, k + 200)).select();
        if (e3) throw e3;
        itensQ.push(...data);
      }
      $('dlg-prova').close(); toast(`Prova importada: ${rows.length} itens.`); provaAberta = p.id; render();
    } catch (e) { fail(e); $('pr-ok').disabled = false; }
  });

  // --- configurar e resolver simulado
  const LS_RUN = 'mantini.estudos.simulado.v1';
  let run = JSON.parse(localStorage.getItem(LS_RUN) || 'null'), runTimer = null;
  function disponiveis() {
    const f = $('ru-filtro').value, u = ultimaResp();
    const ds = new Set([...$('ru-discs').querySelectorAll('input:checked')].map((i) => i.value));
    const ps = new Set([...$('ru-provas').querySelectorAll('input:checked')].map((i) => i.value));
    return validos().filter((i) => ps.has(i.prova_id) && ds.has(i.disciplina_id || '') && (f === 'todos' || (f === 'ineditos' ? !u.has(i.id) : u.get(i.id)?.correta === false)));
  }
  function abrirConfigSim(filtro) {
    if (run && run.plano === plano.id && confirm('Há um simulado em andamento. Continuar de onde parou?')) return retomarRun();
    if (!validos().length) return toast('Importe uma prova com gabarito primeiro.', true);
    const qv = validos(), conta = (id) => qv.filter((i) => (i.disciplina_id || '') === id).length;
    $('ru-nome').value = `Simulado ${sims.length + 1}`; $('ru-filtro').value = filtro || 'todos'; $('ru-modo').value = 'prova'; $('ru-ordem').value = filtro === 'erros' ? 'prova' : 'aleatoria';
    $('ru-discs').innerHTML = [...discs.map((d) => [d.id, d.nome]), ['', 'Sem disciplina']].filter(([id]) => conta(id)).map(([id, n]) => `<label><input type="checkbox" value="${id}" checked> ${esc(n)} <span class="muted">(${conta(id)})</span></label>`).join('');
    $('ru-provas').innerHTML = provas.map((p) => `<label><input type="checkbox" value="${p.id}" checked> ${esc(p.nome)}</label>`).join('');
    atualizarDisp(true); $('dlg-run').showModal();
  }
  function atualizarDisp(reset) {
    const n = disponiveis().length;
    if (reset || +$('ru-qtd').value > n || !$('ru-qtd').value) $('ru-qtd').value = Math.min(n, 60);
    $('ru-disp').textContent = `${n} itens disponíveis com esses filtros (anulados ficam de fora).`;
  }
  $('form-run').addEventListener('change', (ev) => { if (ev.target.id !== 'ru-qtd') atualizarDisp(); });
  $('btn-novo-sim-q').addEventListener('click', () => abrirConfigSim());
  $('btn-erros').addEventListener('click', () => abrirConfigSim('erros'));
  $('form-run').addEventListener('submit', (ev) => {
    if (ev.submitter?.value !== 'ok') return;
    ev.preventDefault();
    let l = disponiveis(); const qtd = Math.max(1, +$('ru-qtd').value || l.length);
    if (!l.length) return toast('Nenhum item com esses filtros.', true);
    const ordemProva = (a, b) => provas.indexOf(provaPor(a.prova_id)) - provas.indexOf(provaPor(b.prova_id)) || a.numero - b.numero;
    if ($('ru-ordem').value === 'aleatoria') {
      // embaralha por grupo de comando (itens do mesmo texto ficam juntos), depois corta
      const grupos = []; l.sort(ordemProva).forEach((i) => { const g = grupos[grupos.length - 1]; if (g && g[0].prova_id === i.prova_id && g[0].comando === i.comando) g.push(i); else grupos.push([i]); });
      for (let k = grupos.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [grupos[k], grupos[j]] = [grupos[j], grupos[k]]; }
      l = grupos.flat().slice(0, qtd);
    } else l = l.sort(ordemProva).slice(0, qtd);
    run = { plano: plano.id, nome: $('ru-nome').value.trim() || 'Simulado', modo: $('ru-modo').value, ids: l.map((i) => i.id), resp: {}, idx: 0, acumulado: 0, inicio: Date.now() };
    salvarRun(); $('dlg-run').close(); retomarRun();
  });
  const salvarRun = () => (run ? localStorage.setItem(LS_RUN, JSON.stringify(run)) : localStorage.removeItem(LS_RUN));
  const tempoRun = () => (run ? run.acumulado + (run.inicio ? Date.now() - run.inicio : 0) : 0);
  function retomarRun() {
    run.ids = run.ids.filter((id) => itensQ.some((i) => i.id === id));
    if (!run.ids.length) { run = null; salvarRun(); return toast('Os itens desse simulado não existem mais.', true); }
    if (!run.inicio) run.inicio = Date.now();
    salvarRun(); mostrar('run'); window.scrollTo(0, 0); desenharItem();
    clearInterval(runTimer); runTimer = setInterval(() => { const s = Math.floor(tempoRun() / 1000); $('run-tempo').textContent = `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; }, 500);
  }
  function desenharItem() {
    const id = run.ids[run.idx], i = itensQ.find((x) => x.id === id), tx = textoPor(i.texto_id), p = provaPor(i.prova_id);
    $('run-nome').textContent = run.nome;
    $('run-prog').textContent = `item ${run.idx + 1} de ${run.ids.length} · ${Object.keys(run.resp).length} respondidos · ${run.modo === 'treino' ? 'treino' : 'prova'}`;
    $('run-texto-wrap').classList.toggle('hidden', !tx);
    if (tx) { $('run-texto-rot').textContent = tx.rotulo ? 'Texto ' + tx.rotulo : 'Texto'; $('run-texto').textContent = tx.texto; }
    $('run-comando').textContent = i.comando || '';
    $('run-num').textContent = `${run.idx + 1}.`;
    $('run-enunciado').textContent = i.enunciado;
    const r = run.resp[id];
    document.querySelectorAll('#view-run .resp').forEach((b) => b.classList.toggle('sel', r !== undefined && b.dataset.resp === r));
    const fb = $('run-feedback');
    if (run.modo === 'treino' && r !== undefined) {
      const ok = r === i.gabarito;
      fb.className = 'fb ' + (r === '' ? 'neutro' : ok ? 'ok' : 'nok');
      fb.textContent = `${r === '' ? 'Em branco.' : ok ? '✓ Acertou.' : '✗ Errou.'} Gabarito: ${i.gabarito === 'C' ? 'CERTO' : 'ERRADO'} · ${p?.nome || ''}, item ${i.numero}`;
    } else fb.className = 'hidden';
    $('run-ant').disabled = run.idx === 0; $('run-prox').disabled = run.idx === run.ids.length - 1;
    $('run-grade').innerHTML = run.ids.map((x, k) => {
      const rr = run.resp[x], it = itensQ.find((y) => y.id === x);
      const cls = run.modo === 'treino' && rr !== undefined && rr !== '' ? (rr === it.gabarito ? 'certo' : 'errado') : rr !== undefined ? 'resp-ok' : '';
      return `<button data-ir="${k}" class="${cls} ${k === run.idx ? 'atual' : ''}">${k + 1}${rr ? ' ' + rr : ''}</button>`;
    }).join('');
  }
  function responder(v) {
    const id = run.ids[run.idx];
    if (run.modo === 'treino' && run.resp[id] !== undefined) return;     // no treino a resposta vale a primeira vez
    run.resp[id] = v; salvarRun();
    if (run.modo === 'prova' && run.idx < run.ids.length - 1) run.idx++;
    desenharItem();
  }
  document.querySelectorAll('#view-run .resp').forEach((b) => b.addEventListener('click', () => responder(b.dataset.resp)));
  $('run-ant').addEventListener('click', () => { run.idx--; salvarRun(); desenharItem(); });
  $('run-prox').addEventListener('click', () => { run.idx++; salvarRun(); desenharItem(); });
  $('run-grade').addEventListener('click', (ev) => { const b = ev.target.closest('[data-ir]'); if (b) { run.idx = +b.dataset.ir; salvarRun(); desenharItem(); } });
  document.addEventListener('keydown', (ev) => {
    if ($('view-run').classList.contains('hidden') || ev.target.closest('input, textarea, select') || document.querySelector('dialog[open]')) return;
    const k = ev.key.toLowerCase();
    if (k === 'c') responder('C'); else if (k === 'e') responder('E'); else if (k === 'b') responder('');
    else if (ev.key === 'ArrowRight' && run.idx < run.ids.length - 1) { run.idx++; desenharItem(); } else if (ev.key === 'ArrowLeft' && run.idx > 0) { run.idx--; desenharItem(); }
  });
  $('run-sair').addEventListener('click', () => { run.acumulado = tempoRun(); run.inicio = null; salvarRun(); clearInterval(runTimer); mostrar('plano'); render(); toast('Simulado pausado. Para continuar: ❓ Questões → ▶ Novo simulado.'); });
  $('run-fim').addEventListener('click', async () => {
    const falta = run.ids.length - Object.keys(run.resp).length;
    if (falta && !confirm(`${falta} itens sem resposta vão contar como em branco. Finalizar?`)) return;
    $('run-fim').disabled = true;
    try { await finalizarRun(); } catch (e) { fail(e); }
    $('run-fim').disabled = false;
  });
  async function finalizarRun() {
    const its = run.ids.map((id) => itensQ.find((i) => i.id === id));
    const nota = (l) => { const c = l.filter((i) => run.resp[i.id] === i.gabarito).length, e = l.filter((i) => run.resp[i.id] && run.resp[i.id] !== i.gabarito).length; return { total: l.length, certas: c, erradas: e }; };
    const g = nota(its), minutos = Math.max(1, Math.round(tempoRun() / 60000));
    const porDisc = [...new Set(its.map((i) => i.disciplina_id))].map((d) => ({ disciplina_id: d, nome: discPor(d)?.nome || 'Sem disciplina', ...nota(its.filter((i) => i.disciplina_id === d)) }));
    const { data: sim, error } = await sb.from('estudo_simulados').insert({ plano_id: plano.id, nome: run.nome, data: hoje(), ...g, minutos, por_disciplina: porDisc, origem: 'questoes', obs: run.modo === 'treino' ? 'treino' : null }).select().single();
    if (error) throw error;
    sims.unshift(sim);
    const rows = its.map((i) => { const r = run.resp[i.id] || null; return { item_id: i.id, simulado_id: sim.id, resposta: r, correta: r ? r === i.gabarito : null }; });
    for (let k = 0; k < rows.length; k += 300) {
      const { data, error: e2 } = await sb.from('estudo_respostas').insert(rows.slice(k, k + 300)).select('item_id, resposta, correta, respondido_em, simulado_id');
      if (e2) throw e2; resps.push(...data);
    }
    // tempo e questões entram nas sessões (uma por disciplina), para o painel e a meta da semana
    for (const d of porDisc) {
      if (!d.disciplina_id) continue;
      const m = Math.max(1, Math.round((minutos * d.total) / g.total)), resp = d.certas + d.erradas;
      const { data, error: e3 } = await sb.from('estudo_sessoes').insert({ plano_id: plano.id, disciplina_id: d.disciplina_id, data: hoje(), minutos: m, tipo: 'questoes', questoes: resp || null, acertos: resp ? d.certas : null, obs: run.nome }).select().single();
      if (e3) throw e3; sess.unshift(data);
    }
    // erro em item com tópico: baixa o domínio e antecipa a revisão para amanhã
    const amanha = addDias(hoje(), 1);
    for (const i of its) {
      const t = topPor(i.topico_id), r = run.resp[i.id];
      if (!t || !r || r === i.gabarito) continue;
      const patch = { dominio: Math.max(0, t.dominio - 1) };
      if (t.status === 'visto' && (!t.proxima_revisao || t.proxima_revisao > amanha)) patch.proxima_revisao = amanha;
      try { await atualizarTopico(t, patch); } catch (e) { console.error(e); }
    }
    const respostas = run.resp; run = null; salvarRun(); clearInterval(runTimer);
    mostrarResultado(sim, its, respostas);
  }
  function verSimulado(id) {
    const sim = sims.find((s) => s.id === id), rr = resps.filter((r) => r.simulado_id === id);
    const its = rr.map((r) => itensQ.find((i) => i.id === r.item_id)).filter(Boolean);
    if (!its.length) return toast('Os itens deste simulado não estão mais no banco.', true);
    mostrarResultado(sim, its, Object.fromEntries(rr.map((r) => [r.item_id, r.resposta || ''])));
  }
  let resAtual = null;
  function mostrarResultado(sim, its, respostas) {
    resAtual = { sim, its, respostas };
    mostrar('res'); window.scrollTo(0, 0);
    $('res-nome').textContent = `${sim.nome} — ${brDate(sim.data)}`;
    const liq = sim.certas - sim.erradas, br = sim.total - sim.certas - sim.erradas;
    $('res-resumo').innerHTML = `<div class="card"><span>Nota líquida</span><b>${liq}</b><small>de ${sim.total} itens (${pct(liq, sim.total)}%)</small></div>
      <div class="card"><span>Certas</span><b class="pos">${sim.certas}</b></div><div class="card"><span>Erradas</span><b class="neg">${sim.erradas}</b></div>
      <div class="card"><span>Em branco</span><b>${br}</b></div><div class="card"><span>Tempo</span><b>${fmtMin(sim.minutos)}</b><small>${sim.minutos && sim.total ? Math.round((sim.minutos * 60) / sim.total) + ' s por item' : ''}</small></div>`;
    $('res-disc').innerHTML = (sim.por_disciplina || []).map((d) => `<tr><td>${esc(d.nome)}</td><td class="num">${d.total}</td><td class="num pos">${d.certas}</td><td class="num neg">${d.erradas}</td><td class="num">${d.total - d.certas - d.erradas}</td><td class="num"><b>${d.certas - d.erradas}</b></td></tr>`).join('');
    desenharItensResultado();
  }
  function desenharItensResultado() {
    const { its, respostas } = resAtual, so = $('res-so-erros').checked;
    $('res-itens').innerHTML = its.map((i, k) => {
      const r = respostas[i.id] || '', ok = r && r === i.gabarito;
      if (so && ok) return '';
      const tx = textoPor(i.texto_id), p = provaPor(i.prova_id);
      return `<div class="card res-item ${r ? (ok ? 'certo' : 'errado') : ''}">
        <div class="small muted">${k + 1}. ${esc(p?.nome || '')} · item ${i.numero}${discPor(i.disciplina_id) ? ' · ' + esc(discPor(i.disciplina_id).nome) : ''}</div>
        ${tx ? `<details><summary class="small">Texto ${esc(tx.rotulo || '')}</summary><div class="run-texto">${esc(tx.texto)}</div></details>` : ''}
        <p class="small muted">${esc(i.comando || '')}</p><p>${esc(i.enunciado)}</p>
        <p><b>Sua resposta:</b> ${r || 'em branco'} · <b>Gabarito:</b> ${i.gabarito} ${r ? (ok ? '<span class="pos">✓</span>' : '<span class="neg">✗</span>') : ''}</p></div>`;
    }).join('');
  }
  $('res-so-erros').addEventListener('change', desenharItensResultado);
  $('res-voltar').addEventListener('click', () => { mostrar('plano'); location.hash = 'simulados'; setAba('simulados'); });

  // ===================== Desempenho =====================
  function renderDesempenho() {
    const meta = (+plano.horas_semana || 0) * 60, ini = inicioSemana(hoje());
    $('meta-semana').textContent = fmtH(meta);
    const semanas = Array.from({ length: 10 }, (_, i) => addDias(ini, -7 * (9 - i)));
    const vals = semanas.map((s) => soma(sess.filter((x) => x.data >= s && x.data <= addDias(s, 6)), (x) => x.minutos));
    const max = Math.max(meta, ...vals, 1);
    $('graf-semanas').innerHTML = semanas.map((s, i) => `<div class="col" title="semana de ${brDate(s)}"><b>${vals[i] ? fmtH(vals[i]).replace(' h', 'h') : ''}</b><i class="${vals[i] >= meta && meta ? 'ok' : ''}" style="height:${(vals[i] / max) * 100}%"></i><span>${brCurta(s)}</span></div>`).join('');
    const d7 = addDias(hoje(), -6);
    $('desemp-body').innerHTML = discs.map((d) => {
      const t = topsDe(d.id), v = t.filter((x) => x.status === 'visto').length, s = sess.filter((x) => x.disciplina_id === d.id);
      const q = soma(s, (x) => x.questoes), a = soma(s, (x) => x.acertos), p = pct(v, t.length);
      return `<tr><td><b>${esc(d.nome)}</b></td><td class="num">${(+d.peso).toLocaleString('pt-BR')}</td>
        <td style="min-width:140px"><div class="linha-barra"><span class="barra ${p === 100 ? 'ok' : ''}"><i style="width:${p}%"></i></span><span class="small muted">${v}/${t.length}</span></div></td>
        <td class="num">${t.length ? domMedio(d.id).toFixed(1).replace('.', ',') : '—'}</td><td class="num">${fmtH(minDisc(d.id, d7))}</td><td class="num">${fmtH(minDisc(d.id))}</td>
        <td class="num">${q || ''}</td><td class="num ${q && pct(a, q) < 60 ? 'neg' : ''}">${q ? pct(a, q) + '%' : ''}</td></tr>`;
    }).join('') || '<tr><td colspan="8" class="vazio">Sem disciplinas.</td></tr>';
  }

  // ===================== Plano (config) =====================
  function renderConfig() {
    $('pl-nome').value = plano.nome; $('pl-banca').value = plano.banca || ''; $('pl-cargo').value = plano.cargo || '';
    $('pl-data').value = plano.data_prova || ''; $('pl-horas').value = plano.horas_semana; $('pl-obs').value = plano.observacoes || '';
    $('pl-dias').innerHTML = DIAS.map((n, i) => `<label><input type="checkbox" value="${i}" ${(plano.dias_semana || []).includes(i) ? 'checked' : ''}> ${n}</label>`).join('');
  }
  $('form-plano').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const row = { nome: $('pl-nome').value.trim(), banca: $('pl-banca').value.trim() || null, cargo: $('pl-cargo').value.trim() || null, data_prova: $('pl-data').value || null,
      horas_semana: +$('pl-horas').value || 0, observacoes: $('pl-obs').value.trim() || null, dias_semana: [...$('pl-dias').querySelectorAll('input:checked')].map((i) => +i.value) };
    const { data, error } = await sb.from('estudo_planos').update(row).eq('id', plano.id).select().single();
    if (error) return fail(error);
    Object.assign(plano, data); toast('Plano salvo.'); render();
  });
  $('btn-novo-plano').addEventListener('click', () => { telaInicio(true); });
  $('btn-excluir-plano').addEventListener('click', async () => {
    const r = prompt(`Excluir o plano "${plano.nome}" com todas as disciplinas, tópicos, sessões e simulados?\nDigite EXCLUIR para confirmar.`);
    if ((r || '').trim().toUpperCase() !== 'EXCLUIR') return;
    const { error } = await sb.from('estudo_planos').delete().eq('id', plano.id);
    if (error) return fail(error);
    if (timer?.plano === plano.id) { timer = null; salvarTimer(); }
    planos = planos.filter((p) => p.id !== plano.id); plano = null; toast('Plano excluído.');
    await abrir();
  });

  // ===================== Materiais =====================
  const TIPOS_MAT = { lei: 'Lei', decreto: 'Decreto', norma: 'Norma ANPD', guia: 'Guia oficial', jurisprudencia: 'Jurisprudência', estrangeira: 'Norma estrangeira', curso: 'Curso/aula', outro: 'Outro' };
  const CATALOGO = Object.values(window.MateriaisEstudo || {}).flat();
  let matFiltroDisc = '', matEdit = null;
  const chaveMat = (m) => (m.url || norm(m.titulo)) + '|' + (m.disciplina_id || '');
  // Liga cada material do catálogo à disciplina (e ao tópico) do plano pelo nome.
  function sugeridosFaltando() {
    const ja = new Set(mats.map(chaveMat)), out = [];
    CATALOGO.forEach((c) => {
      const d = discs.find((x) => norm(x.nome) === c.disc) || discs.find((x) => norm(x.nome).startsWith(c.disc)) || discs.find((x) => norm(x.nome).includes(c.disc)); if (!d) return;
      const t = c.top ? topsDe(d.id).find((x) => norm(x.titulo).includes(c.top)) : null;
      const row = { plano_id: plano.id, disciplina_id: d.id, topico_id: t ? t.id : null, titulo: c.titulo, url: c.url, tipo: c.tipo, descricao: c.descricao };
      const k = chaveMat(row); if (ja.has(k)) return; ja.add(k); out.push(row);
    });
    return out;
  }
  async function adicionarSugeridos(silencioso) {
    const novos = sugeridosFaltando();
    if (!novos.length) { if (!silencioso) toast('Nenhum material novo: os sugeridos já estão no plano.'); return 0; }
    let ordem = mats.length;
    novos.forEach((r) => (r.ordem = ordem++));
    const { data, error } = await sb.from('estudo_materiais').insert(novos).select();
    if (error) throw error;
    mats.push(...data);
    if (!silencioso) toast(`${data.length} materiais adicionados.`);
    return data.length;
  }
  function renderMateriais() {
    if (matFiltroDisc) { $('mat-disc').dataset.v = matFiltroDisc; matFiltroDisc = ''; $('mat-q').value = ''; $('mat-tipo').value = ''; $('mat-lido').value = ''; }
    const dv = $('mat-disc').dataset.v ?? $('mat-disc').value;
    $('mat-disc').innerHTML = '<option value="">Todas</option>' + discs.map((d) => `<option value="${d.id}">${esc(d.nome)}</option>`).join('') + '<option value="-">Sem disciplina</option>';
    $('mat-disc').value = [...$('mat-disc').options].some((o) => o.value === dv) ? dv : ''; delete $('mat-disc').dataset.v;
    const tv = $('mat-tipo').value;
    $('mat-tipo').innerHTML = '<option value="">Todos</option>' + Object.entries(TIPOS_MAT).map(([k, v]) => `<option value="${k}">${v}</option>`).join(''); $('mat-tipo').value = tv;
    const lidos = mats.filter((m) => m.lido).length;
    $('mat-resumo').textContent = `${mats.length} materiais · ${lidos} lidos (${pct(lidos, mats.length)}%)`;
    const faltam = CATALOGO.length ? sugeridosFaltando().length : 0;
    $('btn-sugeridos').classList.toggle('hidden', !faltam);
    $('mat-sugestao').innerHTML = !mats.length && faltam ? `<div class="card" style="margin-bottom:14px"><b>Há ${faltam} materiais oficiais sugeridos para este plano</b> (leis, normas da ANPD e guias).<div class="row" style="margin-top:10px"><button class="primary" data-sugeridos>📥 Adicionar ao plano</button></div></div>` : '';
    const q = norm($('mat-q').value), fd = $('mat-disc').value, ft = $('mat-tipo').value, fl = $('mat-lido').value;
    const lista = mats.filter((m) => (!q || norm(m.titulo + ' ' + (m.descricao || '') + ' ' + (topPor(m.topico_id)?.titulo || '')).includes(q))
      && (!fd || (fd === '-' ? !discPor(m.disciplina_id) : m.disciplina_id === fd)) && (!ft || m.tipo === ft) && (!fl || (fl === 'sim') === m.lido));
    const grupos = [...discs.map((d) => ({ d, l: lista.filter((m) => m.disciplina_id === d.id) })), { d: null, l: lista.filter((m) => !discPor(m.disciplina_id)) }].filter((g) => g.l.length);
    $('mat-lista').innerHTML = grupos.map(({ d, l }) => `<div class="card mat-grupo"><h3>${d ? esc(d.nome) : 'Sem disciplina'} <span class="small muted">${l.filter((m) => m.lido).length}/${l.length} lidos</span></h3>${l.map(linhaMat).join('')}</div>`).join('')
      || (mats.length ? '<div class="card vazio">Nenhum material com esses filtros.</div>' : (faltam ? '' : '<div class="card vazio">Nenhum material. Use <b>+ Material</b> para guardar links de leis, aulas, resumos…</div>'));
  }
  function linhaMat(m) {
    const t = topPor(m.topico_id);
    const tit = m.url ? `<a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${esc(m.titulo)}</a>` : esc(m.titulo);
    return `<div class="mat ${m.lido ? 'lido' : ''}"><input type="checkbox" data-lido="${m.id}" ${m.lido ? 'checked' : ''} title="Marcar como lido">
      <div><div class="tit">${tit}</div><div class="meta"><span class="pill t-${m.tipo}">${TIPOS_MAT[m.tipo] || m.tipo}</span>${t ? ` · ${t.numero ? esc(t.numero) + ' ' : ''}${esc(t.titulo)}` : ''}${m.descricao ? ` · ${esc(m.descricao)}` : ''}</div></div>
      <div class="acoes"><button data-edit-mat="${m.id}" title="Editar">✎</button></div></div>`;
  }
  ['mat-q', 'mat-disc', 'mat-tipo', 'mat-lido'].forEach((id) => $(id).addEventListener('input', renderMateriais));
  async function clicarSugeridos(b) { try { b.disabled = true; await adicionarSugeridos(); render(); } catch (e) { fail(e); } finally { b.disabled = false; } }
  $('btn-sugeridos').addEventListener('click', (ev) => clicarSugeridos(ev.currentTarget));
  $('mat-sugestao').addEventListener('click', (ev) => { const b = ev.target.closest('[data-sugeridos]'); if (b) clicarSugeridos(b); });
  $('mat-lista').addEventListener('click', async (ev) => {
    const ck = ev.target.closest('[data-lido]'), ed = ev.target.closest('[data-edit-mat]');
    if (ed) return abrirMat(ed.dataset.editMat);
    if (!ck) return;
    const m = mats.find((x) => x.id === ck.dataset.lido);
    const { error } = await sb.from('estudo_materiais').update({ lido: ck.checked }).eq('id', m.id);
    if (error) { ck.checked = !ck.checked; return fail(error); }
    m.lido = ck.checked; renderMateriais();
  });
  function opcoesTopMat(discId, sel) { $('ma-top').innerHTML = '<option value="">—</option>' + (discId ? topsDe(discId).map((t) => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${esc((t.numero ? t.numero + ' ' : '') + t.titulo).slice(0, 140)}</option>`).join('') : ''); }
  function abrirMat(id) {
    const m = id ? mats.find((x) => x.id === id) : { tipo: 'outro', disciplina_id: $('mat-disc').value && $('mat-disc').value !== '-' ? $('mat-disc').value : null };
    matEdit = id || null;
    $('ma-titulo').value = m.titulo || ''; $('ma-url').value = m.url || ''; $('ma-desc').value = m.descricao || ''; $('ma-lido').checked = !!m.lido;
    $('ma-tipo').innerHTML = Object.entries(TIPOS_MAT).map(([k, v]) => `<option value="${k}" ${k === m.tipo ? 'selected' : ''}>${v}</option>`).join('');
    $('ma-disc').innerHTML = '<option value="">—</option>' + discs.map((d) => `<option value="${d.id}" ${d.id === m.disciplina_id ? 'selected' : ''}>${esc(d.nome)}</option>`).join('');
    opcoesTopMat(m.disciplina_id, m.topico_id);
    $('ma-excluir').classList.toggle('hidden', !id);
    $('dlg-mat').showModal();
  }
  $('ma-disc').addEventListener('change', () => opcoesTopMat($('ma-disc').value));
  $('btn-novo-mat').addEventListener('click', () => abrirMat());
  $('form-mat').addEventListener('submit', async (ev) => {
    if (ev.submitter?.value !== 'ok') return;
    ev.preventDefault();
    const row = { titulo: $('ma-titulo').value.trim(), url: $('ma-url').value.trim() || null, tipo: $('ma-tipo').value, descricao: $('ma-desc').value.trim() || null,
      disciplina_id: $('ma-disc').value || null, topico_id: $('ma-top').value || null, lido: $('ma-lido').checked };
    if (row.url && !/^https?:\/\//i.test(row.url)) return toast('O link precisa começar com http:// ou https://', true);
    const q = matEdit ? sb.from('estudo_materiais').update(row).eq('id', matEdit) : sb.from('estudo_materiais').insert({ ...row, plano_id: plano.id, ordem: mats.length });
    const { data, error } = await q.select().single();
    if (error) return fail(error);
    if (matEdit) Object.assign(mats.find((x) => x.id === matEdit), data); else mats.push(data);
    $('dlg-mat').close(); toast('Material salvo.'); render();
  });
  $('ma-excluir').addEventListener('click', async () => {
    if (!confirm('Excluir este material?')) return;
    const { error } = await sb.from('estudo_materiais').delete().eq('id', matEdit);
    if (error) return fail(error);
    mats = mats.filter((x) => x.id !== matEdit); $('dlg-mat').close(); render();
  });

  // ===================== Exportação =====================
  function exportar() {
    const linhasEdital = [['Bloco', 'Disciplina', 'Peso', 'Nº', 'Tópico', 'Situação', 'Domínio (0-5)', 'Visto em', 'Revisões', 'Próxima revisão', 'Minutos estudados', 'Anotações']];
    discs.forEach((d) => topsDe(d.id).forEach((t) => linhasEdital.push([d.bloco || '', d.nome, +d.peso, t.numero || '', t.titulo, STATUS[t.status], t.dominio, brDate(t.estudado_em), t.revisao_n, brDate(t.proxima_revisao), minTop(t.id), t.notas || ''])));
    const linhasSess = [['Data', 'Disciplina', 'Tópico', 'Tipo', 'Minutos', 'Horas', 'Questões', 'Acertos', 'Observação']];
    sess.slice().reverse().forEach((s) => linhasSess.push([brDate(s.data), discPor(s.disciplina_id)?.nome || '', topPor(s.topico_id)?.titulo || '', TIPOS[s.tipo] || s.tipo, s.minutos, Math.round(s.minutos / 6) / 10, s.questoes ?? '', s.acertos ?? '', s.obs || '']));
    const linhasSim = [['Data', 'Simulado', 'Itens', 'Certas', 'Erradas', 'Em branco', 'Nota líquida', '%', 'Minutos']];
    sims.slice().reverse().forEach((s) => linhasSim.push([brDate(s.data), s.nome, s.total, s.certas, s.erradas, s.total - s.certas - s.erradas, liquida(s), pct(liquida(s), s.total), s.minutos ?? '']));
    const linhasDisc = [['Disciplina', 'Peso', 'Tópicos', 'Vistos', '% visto', 'Domínio médio', 'Horas', 'Questões', '% acerto']];
    discs.forEach((d) => { const t = topsDe(d.id), v = t.filter((x) => x.status === 'visto').length, s = sess.filter((x) => x.disciplina_id === d.id), q = soma(s, (x) => x.questoes);
      linhasDisc.push([d.nome, +d.peso, t.length, v, pct(v, t.length), Math.round(domMedio(d.id) * 10) / 10, Math.round(minDisc(d.id) / 6) / 10, q, q ? pct(soma(s, (x) => x.acertos), q) : '']); });
    const linhasMat = [['Disciplina', 'Tópico', 'Tipo', 'Material', 'Link', 'Lido', 'Observação']];
    mats.forEach((m) => linhasMat.push([discPor(m.disciplina_id)?.nome || '', topPor(m.topico_id)?.titulo || '', TIPOS_MAT[m.tipo] || m.tipo, m.titulo, m.url || '', m.lido ? 'sim' : 'não', m.descricao || '']));
    const nome = norm(plano.nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'plano';
    Export.download(Export.xlsx([{ name: 'Edital', rows: linhasEdital }, { name: 'Sessões', rows: linhasSess }, { name: 'Simulados', rows: linhasSim }, { name: 'Por disciplina', rows: linhasDisc }, { name: 'Materiais', rows: linhasMat }]), `estudos-${nome}-${hoje()}.xlsx`);
  }
  $('btn-xlsx').addEventListener('click', exportar);
  $('btn-xlsx2').addEventListener('click', exportar);

  // ===================== Início / criação de plano =====================
  function telaInicio(podeVoltar) {
    mostrar('inicio');
    $('lista-modelos-inicio').innerHTML = MODELOS.map(botaoModelo).join('')
      + (podeVoltar ? '' : '');
    let v = document.getElementById('btn-voltar-plano');
    if (podeVoltar && !v) { v = document.createElement('button'); v.id = 'btn-voltar-plano'; v.textContent = '← Voltar ao plano atual'; v.onclick = () => { mostrar('plano'); render(); }; $('btn-plano-branco').after(v); }
    if (!podeVoltar && v) v.remove();
  }
  async function criarPlano(base, modelo) {
    const { data, error } = await sb.from('estudo_planos').insert(base).select().single();
    if (error) throw error;
    planos.push(data);
    await carregarPlano(data.id);
    if (modelo) { await aplicarDisciplinas(modelo.disciplinas); await adicionarSugeridos(true); }
    mostrar('plano'); location.hash = modelo ? 'edital' : 'config'; setAba(modelo ? 'edital' : 'config'); preencherCrono();
  }
  $('lista-modelos-inicio').addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-modelo]'); if (!b) return;
    const m = MODELOS.find((x) => x.id === b.dataset.modelo);
    try { b.disabled = true; await criarPlano({ ...m.plano }, m); toast('Plano criado com o modelo. Ajuste o que precisar.'); } catch (e) { fail(e); b.disabled = false; }
  });
  $('btn-plano-branco').addEventListener('click', async () => {
    const nome = prompt('Nome do plano (ex.: concurso, cargo):'); if (!nome || !nome.trim()) return;
    try { await criarPlano({ nome: nome.trim() }); toast('Plano criado. Preencha a data da prova e a meta de horas.'); } catch (e) { fail(e); }
  });

  async function abrir() {
    await carregarPlanos();
    if (!planos.length) return telaInicio(false);
    await carregarPlano(localStorage.getItem(LS_PLANO));
    mostrar('plano'); preencherCrono(); setAba(location.hash.slice(1) || 'hoje');
  }
  Auth.ready.then(() => abrir().catch(fail));
})();
