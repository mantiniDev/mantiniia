// Estudos — materiais públicos sugeridos (leis, decretos, normas da ANPD, guias oficiais) para o edital ANPD 2026.
// Só links oficiais e gratuitos, conferidos. "disc" é o nome da disciplina (sem acento, minúsculo): vale o nome
// exato, depois o que começa com ele, depois o que o contém. "top" (opcional) é um pedaço do título do tópico.
(function () {
  'use strict';
  const P = 'https://www.planalto.gov.br/ccivil_03/';
  const A = 'https://www.gov.br/anpd/pt-br/';
  const REG = A + 'acesso-a-informacao/institucional/atos-normativos/regulamentacoes_anpd';
  const GUIA = A + 'centrais-de-conteudo/materiais-educativos-e-publicacoes/';
  const DOU = 'https://www.in.gov.br/en/web/dou/-/';
  const L = (disc, tipo, titulo, url, top, descricao) => ({ disc, tipo, titulo, url, top: top || null, descricao: descricao || null });

  // links usados em mais de uma disciplina
  const U = {
    lgpd: P + '_ato2015-2018/2018/lei/l13709.htm',
    l15352: P + '_ato2023-2026/2026/lei/L15352.htm',
    l13848: P + '_ato2019-2022/2019/lei/l13848.htm',
    l9784: P + 'leis/l9784.htm',
    l8112: P + 'leis/l8112cons.htm',
    l8429: P + 'leis/l8429.htm',
    lai: P + '_ato2011-2014/2011/lei/l12527.htm',
    d7724: P + '_ato2011-2014/2012/decreto/d7724.htm',
    cf: P + 'constituicao/constituicao.htm',
    eca: P + '_ato2023-2026/2025/lei/L15211.htm',
    d12880: P + '_ato2023-2026/2026/decreto/D12880.htm',
    d12881: P + '_ato2023-2026/2026/decreto/D12881.htm',
    mci: P + '_ato2011-2014/2014/lei/l12965.htm',
    d8771: P + '_ato2015-2018/2016/decreto/d8771.htm',
    d12975: P + '_ato2023-2026/2026/decreto/D12975.htm',
    d12976: P + '_ato2023-2026/2026/decreto/D12976.htm',
    d10411: P + '_ato2019-2022/2020/decreto/D10411.htm',
    r1: REG + '/resolucao-cd-anpd-no1-2021',
    r2: REG + '/resolucao-cd-anpd-no-2-de-27-de-janeiro-de-2022',
    r4: DOU + 'resolucao-cd/anpd-n-4-de-24-de-fevereiro-de-2023-466146077',
    r15: DOU + 'resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024',
    r18: DOU + 'resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074',
    r19: REG + '/resolucao-cd-anpd-no-19-de-23-de-agosto-de-2024',
    enun1: DOU + 'enunciado-cd/anpd-n-1-de-22-de-maio-de-2023-485306934',
    gAgentes: GUIA + 'guia-orientativo-para-definicoes-dos-agentes-de-tratamento-de-dados-pessoais-e-do-encarregado',
    gEncarregado: GUIA + 'guia_da_atuacao_do_encarregado_anpd.pdf',
    gLegitimo: GUIA + 'guia_orientativo_hipoteses_legais_tratamento_de_dados_pessoais_legitimo_interesse',
    gPoderPublico: GUIA + 'guia_orientativo_tratamento_de_dados_pessoais_pelo_poder_publico',
    gSeguranca: GUIA + 'guia-orientativo-sobre-seguranca-da-informacao-para-agentes-de-tratamento-de-pequeno-porte',
    gIdade: GUIA + 'guia-mecanismos-de-afericao-de-idade.pdf',
    gFornecedores: GUIA + 'guia-fornecedores-de-produtos-ou-servicos-de-tecnologia-da-informacao.pdf',
    glossario: GUIA + 'glossario-anpd',
    pgEca: A + 'assuntos/eca-digital',
    pgMci: A + 'assuntos/marco-civil-da-internet',
    gdpr: 'https://eur-lex.europa.eu/legal-content/PT/TXT/?uri=CELEX:32016R0679',
    aiact: 'https://eur-lex.europa.eu/legal-content/PT/TXT/?uri=CELEX:32024R1689',
  };

  const ITENS = [
    // ================= CONHECIMENTOS BÁSICOS (todos os cargos) =================
    L('lingua portuguesa', 'guia', 'Manual de Redação da Presidência da República (3ª ed.)', 'https://www.gov.br/pt-br/servicos/consultar-o-manual-de-redacao-da-presidencia-da-republica', 'correspondencia oficial', 'Base do item 7 (correspondência oficial).'),
    L('lingua portuguesa', 'decreto', 'Decreto 6.583/2008 — Acordo Ortográfico', P + '_ato2007-2010/2008/decreto/d6583.htm', 'ortografia'),
    L('lingua portuguesa', 'outro', 'Provas anteriores do Cebraspe (concursos encerrados)', 'https://www.cebraspe.org.br/concursos/encerrado', 'compreensao', 'Português do Cebraspe se aprende fazendo prova: importe na aba Questões.'),

    L('etica publica', 'decreto', 'Decreto 1.171/1994 — Código de Ética do servidor público federal', P + 'decreto/d1171.htm', 'decreto 1.171'),
    L('etica publica', 'lei', 'Lei 8.112/1990 — Deveres e proibições (arts. 116 a 117)', U.l8112, 'lei 8.112'),
    L('etica publica', 'lei', 'Lei 12.813/2013 — Conflito de interesses (arts. 3º a 5º, 8º e 10)', P + '_ato2011-2014/2013/lei/l12813.htm', 'conflito com a funcao publica'),
    L('etica publica', 'lei', 'Lei 9.784/1999 — Impedimento e suspeição (arts. 18 a 21)', U.l9784, 'impedimento e suspeicao'),

    L('nocoes de regulacao', 'lei', 'Lei 13.848/2019 — Lei das Agências Reguladoras', U.l13848, '13.848/2019'),
    L('nocoes de regulacao', 'lei', 'Lei 15.352/2026 — Cria a Agência Nacional de Proteção de Dados', U.l15352, 'entidades reguladoras federais', 'Lei de criação da ANPD como agência: citada no preâmbulo do edital.'),
    L('nocoes de regulacao', 'decreto', 'Decreto 10.411/2020 — Análise de Impacto Regulatório (AIR)', U.d10411, 'ferramentas de planejamento'),
    L('nocoes de regulacao', 'lei', 'LINDB — Decreto-Lei 4.657/1942 (arts. 20 a 30)', P + 'decreto-lei/del4657compilado.htm', 'lindb'),
    L('nocoes de regulacao', 'lei', 'Lei 13.874/2019 — Lei da Liberdade Econômica', P + '_ato2019-2022/2019/lei/l13874.htm', 'liberdade economica'),
    L('nocoes de regulacao', 'norma', 'ANPD — Resolução 23/2024: Agenda Regulatória 2025-2026', REG + '/resolucao-no-23-de-9-de-dezembro-de-2024', 'agenda regulatoria e o processo'),
    L('nocoes de regulacao', 'norma', 'ANPD — Resolução 31/2025: altera a Agenda Regulatória', 'https://www.in.gov.br/web/dou/-/resolucao-cd/anpd-n-31-de-22-de-dezembro-de-2025-677950080', 'monitoramento e revisoes'),
    L('nocoes de regulacao', 'norma', 'ANPD — Resolução 5/2023: Agenda de Avaliação de Resultado Regulatório', DOU + 'resolucao-cd/anpd-n-5-de-13-de-marco-de-2023-469722336', 'avaliacao de resultado'),
    L('nocoes de regulacao', 'norma', 'ANPD — Resolução 30/2025: Mapa de Temas Prioritários 2026-2027', 'https://www.in.gov.br/web/dou/-/resolucao-cd/anpd-n-30-de-23-de-dezembro-de-2025-677947163', 'regulacao responsiva'),

    L('nocoes de direito administrativo', 'lei', 'Lei 9.784/1999 — Processo administrativo federal', U.l9784, '9.784/1999'),
    L('nocoes de direito administrativo', 'lei', 'Lei 8.112/1990 — Regime jurídico dos servidores (compilada)', U.l8112, '8.112/1990'),
    L('nocoes de direito administrativo', 'lei', 'Lei 8.429/1992 — Improbidade administrativa (com a Lei 14.230/2021)', U.l8429, 'improbidade'),
    L('nocoes de direito administrativo', 'lei', 'Lei 12.527/2011 — Lei de Acesso à Informação', U.lai, 'lei de acesso a informacao'),
    L('nocoes de direito administrativo', 'decreto', 'Decreto 7.724/2012 — Regulamenta a LAI', U.d7724, 'lei de acesso a informacao'),
    L('nocoes de direito administrativo', 'decreto', 'Decreto 7.845/2012 — Informação classificada', P + '_ato2011-2014/2012/decreto/d7845.htm', 'lei de acesso a informacao'),
    L('nocoes de direito administrativo', 'lei', 'Lei 9.986/2000 — Dirigentes e pessoal das agências reguladoras', P + 'leis/l9986.htm', 'requisitos para investidura'),
    L('nocoes de direito administrativo', 'lei', 'Constituição Federal — arts. 37 a 41 (administração pública e servidores)', U.cf, 'disposicoes constitucionais'),

    L('nocoes de protecao de dados', 'lei', 'Lei 13.709/2018 — LGPD (compilada)', U.lgpd, 'lei geral de protecao', 'Leitura seca obrigatória.'),
    L('nocoes de protecao de dados', 'lei', 'Emenda Constitucional 115/2022 — proteção de dados como direito fundamental', P + 'constituicao/emendas/emc/emc115.htm', 'direito fundamental'),
    L('nocoes de protecao de dados', 'norma', 'Resolução CD/ANPD 18/2024 — Atuação do encarregado', U.r18, '18, de 16 de julho'),
    L('nocoes de protecao de dados', 'norma', 'Resolução CD/ANPD 15/2024 — Comunicação de incidente de segurança', U.r15, 'comunicacao de incidentes'),
    L('nocoes de protecao de dados', 'norma', 'Resolução CD/ANPD 19/2024 — Transferência internacional', U.r19, 'transferencia internacional'),
    L('nocoes de protecao de dados', 'norma', 'Resolução CD/ANPD 1/2021 — Fiscalização e processo sancionador', U.r1, 'fiscalizacao e sancoes'),
    L('nocoes de protecao de dados', 'guia', 'Guia ANPD — Tratamento de dados pelo Poder Público', U.gPoderPublico, 'setor publico'),
    L('nocoes de protecao de dados', 'guia', 'Glossário ANPD de proteção de dados', U.glossario, 'conceitos fundamentais'),
    L('nocoes de protecao de dados', 'lei', 'Lei 15.211/2025 — ECA Digital', U.eca, '15.211/2025'),
    L('nocoes de protecao de dados', 'decreto', 'Decreto 12.880/2026 — Regulamenta o ECA Digital', U.d12880, '15.211/2025'),
    L('nocoes de protecao de dados', 'guia', 'Guia ANPD — Mecanismos de aferição de idade', U.gIdade, 'afericao de idade'),
    L('nocoes de protecao de dados', 'lei', 'Lei 12.965/2014 — Marco Civil da Internet', U.mci, 'marco civil'),
    L('nocoes de protecao de dados', 'jurisprudencia', 'STF — Tema 987 (art. 19 do Marco Civil)', 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=987', 'supremo tribunal federal'),
    L('nocoes de protecao de dados', 'decreto', 'Decreto 12.975/2026 — Altera o Decreto 8.771/2016 (Marco Civil)', U.d12975, 'marco civil'),
    L('nocoes de protecao de dados', 'decreto', 'Decreto 12.976/2026 — Proteção de mulheres na internet', U.d12976, 'protecao de mulheres'),
    L('nocoes de protecao de dados', 'lei', 'Lei 15.352/2026 — Agência Nacional de Proteção de Dados', U.l15352, 'competencias e atribuicoes'),
    L('nocoes de protecao de dados', 'decreto', 'Decreto 12.881/2026 — Estrutura regimental da ANPD', U.d12881, 'regimento interno', 'O edital cita a Resolução CD/ANPD 36/2026 (regimento interno): confira na página de regulamentações.'),
    L('nocoes de protecao de dados', 'outro', 'ANPD — Página oficial de regulamentações (procure o regimento interno)', REG, 'regimento interno'),

    // ================= CARGO 2 — DIREITO =================
    L('direito constitucional', 'lei', 'Constituição Federal de 1988 (compilada)', U.cf),
    L('direito constitucional', 'jurisprudencia', 'A Constituição e o Supremo (STF) — CF comentada artigo por artigo', 'https://portal.stf.jus.br/constituicao-supremo/', 'interpretacao constitucional'),
    L('direito constitucional', 'lei', 'Emenda Constitucional 115/2022 — proteção de dados (art. 5º, LXXIX)', P + 'constituicao/emendas/emc/emc115.htm', 'protecao de dados pessoais'),
    L('direito constitucional', 'lei', 'Lei 9.507/1997 — Habeas data', P + 'leis/l9507.htm', 'direitos e deveres fundamentais'),
    L('direito constitucional', 'lei', 'Lei 9.868/1999 — ADI e ADC', P + 'leis/l9868.htm', 'sistema brasileiro de controle'),
    L('direito constitucional', 'lei', 'Lei 9.882/1999 — ADPF', P + 'leis/l9882.htm', 'arguicao de descumprimento'),

    L('direito administrativo', 'lei', 'Lei 9.784/1999 — Processo administrativo federal', U.l9784, 'processo administrativo'),
    L('direito administrativo', 'lei', 'Lei 8.112/1990 — Regime jurídico dos servidores', U.l8112, 'formas de provimento'),
    L('direito administrativo', 'lei', 'Lei 8.429/1992 — Improbidade administrativa', U.l8429, 'dever de probidade'),
    L('direito administrativo', 'lei', 'Lei 13.848/2019 — Lei das Agências Reguladoras', U.l13848, 'agencias reguladoras'),
    L('direito administrativo', 'lei', 'Lei 15.352/2026 — Agência Nacional de Proteção de Dados', U.l15352, 'agencias reguladoras'),
    L('direito administrativo', 'norma', 'Resolução CD/ANPD 1/2021 — Fiscalização e processo administrativo sancionador', U.r1, 'regulamento do processo de fiscalizacao', 'Citada nominalmente no edital.'),
    L('direito administrativo', 'norma', 'Resolução CD/ANPD 4/2023 — Dosimetria e aplicação de sanções', U.r4, 'dosimetria', 'Citada nominalmente no edital.'),
    L('direito administrativo', 'lei', 'Lei 9.873/1999 — Prescrição da ação punitiva', P + 'leis/l9873.htm', 'processo administrativo'),

    L('protecao de dados pessoais', 'lei', 'Lei 13.709/2018 — LGPD (compilada)', U.lgpd, null, 'Centro da prova: leia a lei seca mais de uma vez.'),
    L('protecao de dados pessoais', 'guia', 'Glossário ANPD de proteção de dados', U.glossario, 'dados anonimizados'),
    L('protecao de dados pessoais', 'guia', 'Guia ANPD — Legítimo interesse', U.gLegitimo, 'aplicacao, requisitos, limites'),
    L('protecao de dados pessoais', 'guia', 'Guia ANPD — Tratamento para fins acadêmicos e pesquisas', GUIA + 'guia-orientativo-tratamento-de-dados-pessoais-para-fins-academicos-e-para-a-realizacao-de-estudos-e-pesquisas', 'regimes especiais'),
    L('protecao de dados pessoais', 'guia', 'Guia ANPD — Agentes de tratamento e encarregado (v2)', U.gAgentes, 'controlador, operador'),
    L('protecao de dados pessoais', 'norma', 'Resolução CD/ANPD 18/2024 — Atuação do encarregado', U.r18, '18, de 16 de julho'),
    L('protecao de dados pessoais', 'guia', 'Guia ANPD — Atuação do encarregado', U.gEncarregado, 'encarregado pelo tratamento'),
    L('protecao de dados pessoais', 'norma', 'Resolução CD/ANPD 2/2022 — Agentes de tratamento de pequeno porte', U.r2, '2, de 27 de janeiro'),
    L('protecao de dados pessoais', 'guia', 'Guia ANPD — Segurança da informação para pequeno porte', U.gSeguranca, 'medidas tecnicas e administrativas'),
    L('protecao de dados pessoais', 'norma', 'Resolução CD/ANPD 15/2024 — Comunicação de incidente de segurança', U.r15, '15, de 24 de abril'),
    L('protecao de dados pessoais', 'norma', 'Resolução CD/ANPD 19/2024 — Transferência internacional e cláusulas-padrão', U.r19, '19, de 23 de agosto'),
    L('protecao de dados pessoais', 'norma', 'Resolução CD/ANPD 32/2026 — Adequação da União Europeia', 'https://www.in.gov.br/web/dou/-/resolucao-n-32-de-26-de-janeiro-de-2026-683334547', 'nivel adequado de protecao'),
    L('protecao de dados pessoais', 'guia', 'Guia ANPD — Tratamento de dados pelo Poder Público', U.gPoderPublico, 'regras aplicaveis ao tratamento'),
    L('protecao de dados pessoais', 'guia', 'Guia ANPD — Transparência e proteção de dados pessoais', GUIA + 'guia-transparencia-e-protecao-de-dados.pdf', 'transparencia e finalidade publica'),
    L('protecao de dados pessoais', 'lei', 'Lei 12.527/2011 — LAI (interface com a LGPD)', U.lai, 'transparencia e finalidade publica'),
    L('protecao de dados pessoais', 'norma', 'Resolução CD/ANPD 1/2021 — Fiscalização e processo sancionador', U.r1, 'procedimento de fiscalizacao'),
    L('protecao de dados pessoais', 'norma', 'Resolução CD/ANPD 4/2023 — Dosimetria', U.r4, 'dosimetria e individualizacao'),
    L('protecao de dados pessoais', 'norma', 'Enunciado CD/ANPD 1/2023 — Dados de crianças e adolescentes', U.enun1, '22 de maio de 2023'),
    L('protecao de dados pessoais', 'guia', 'Guia ANPD — Cookies e proteção de dados pessoais', GUIA + 'guia_orientativo_cookies_e_protecao_de_dados_pessoais', 'hipoteses legais'),
    L('protecao de dados pessoais', 'guia', 'ANPD — Relatório de Impacto à Proteção de Dados (RIPD): orientações e modelo', A + 'canais_atendimento/agente-de-tratamento/relatorio-de-impacto-a-protecao-de-dados-pessoais-ripd', 'relatorio de impacto'),
    L('protecao de dados pessoais', 'guia', 'ANPD — Fascículo: vazamento de dados', GUIA + 'fasciculo_vazamento_de_dados', 'incidentes de seguranca envolvendo'),
    L('protecao de dados pessoais', 'guia', 'Guia ANPD — LGPD no contexto eleitoral (com o TSE)', GUIA + 'guia_lgpd_final.pdf', 'aspectos gerais'),
    L('protecao de dados pessoais', 'lei', 'Lei 12.414/2011 — Cadastro positivo (proteção do crédito)', P + '_ato2011-2014/2011/lei/l12414.htm', 'hipoteses legais'),
    L('protecao de dados pessoais', 'decreto', 'Decreto 10.046/2019 — Compartilhamento de dados na administração federal', P + '_ato2019-2022/2019/decreto/D10046.htm', 'pelo poder publico'),

    L('protecao de criancas', 'lei', 'Lei 15.211/2025 — ECA Digital', U.eca, null, 'Lei nova e cobrada em profundidade: leia inteira.'),
    L('protecao de criancas', 'decreto', 'Decreto 12.880/2026 — Regulamenta o ECA Digital', U.d12880, null, 'Citado nominalmente no edital.'),
    L('protecao de criancas', 'outro', 'ANPD — Página do ECA Digital (orientações e notícias)', U.pgEca, 'obrigacoes de fornecedores'),
    L('protecao de criancas', 'guia', 'Guia ANPD — Mecanismos de aferição de idade', U.gIdade, 'verificacao e afericao de idade'),
    L('protecao de criancas', 'guia', 'Guia ANPD — Fornecedores de produtos ou serviços de TI', U.gFornecedores, 'obrigacoes de fornecedores'),
    L('protecao de criancas', 'norma', 'Enunciado CD/ANPD 1/2023 — Dados de crianças e adolescentes', U.enun1, 'melhor interesse'),
    L('protecao de criancas', 'lei', 'Lei 8.069/1990 — Estatuto da Criança e do Adolescente (ECA)', P + 'leis/l8069.htm', 'doutrina da protecao integral'),

    L('direito digital', 'lei', 'Lei 12.965/2014 — Marco Civil da Internet', U.mci, 'marco civil da internet'),
    L('direito digital', 'decreto', 'Decreto 8.771/2016 — Regulamenta o Marco Civil', U.d8771, 'marco civil da internet'),
    L('direito digital', 'decreto', 'Decreto 12.975/2026 — Altera o Decreto 8.771/2016', U.d12975, 'decretos 12.975'),
    L('direito digital', 'decreto', 'Decreto 12.976/2026 — Proteção de mulheres na internet', U.d12976, 'decretos 12.975'),
    L('direito digital', 'jurisprudencia', 'STF — Tema 987 (art. 19 do Marco Civil: responsabilidade dos provedores)', 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=987', 'interpretacao constitucional do regime', 'Julgado em 2025 com o Tema 533. Leia a tese fixada.'),
    L('direito digital', 'outro', 'PL 2.338/2023 — Marco legal da inteligência artificial (Senado)', 'https://www25.senado.leg.br/web/atividade/materias/-/materia/157233', 'inteligencia artificial', 'Projeto em tramitação: acompanhe a versão aprovada.'),
    L('direito digital', 'lei', 'Lei 12.737/2012 — Crimes informáticos', P + '_ato2011-2014/2012/lei/l12737.htm', 'aspectos introdutorios'),
    L('direito digital', 'outro', 'ANPD — Página sobre o Marco Civil da Internet', U.pgMci, 'competencias regulatorias'),
    L('direito digital', 'lei', 'Lei 8.078/1990 — Código de Defesa do Consumidor', P + 'leis/l8078compilado.htm', 'direito do consumidor'),
    L('direito digital', 'lei', 'Código Civil — direitos da personalidade (arts. 11 a 21)', P + 'leis/2002/l10406compilada.htm', 'intimidade, privacidade'),
    L('direito digital', 'lei', 'Lei 11.419/2006 — Processo eletrônico', P + '_ato2004-2006/2006/lei/l11419.htm', 'processo eletronico'),
    L('direito digital', 'estrangeira', 'AI Act — Regulamento (UE) 2024/1689 (EUR-Lex, em português)', U.aiact, 'tratamento de dados pessoais em sistemas'),

    // ================= Prova discursiva =================
    L('prova discursiva', 'outro', 'Provas discursivas anteriores do Cebraspe (com padrão de respostas)', 'https://www.cebraspe.org.br/concursos/encerrado', 'treino', 'Na página de cada concurso, baixe a prova e o "padrão de respostas".'),
    L('prova discursiva', 'guia', 'Manual de Redação da Presidência da República', 'https://www.gov.br/pt-br/servicos/consultar-o-manual-de-redacao-da-presidencia-da-republica', 'estrutura do texto'),

    // ================= Cargo 1 — Dados e Regulação =================
    L('regulacao', 'decreto', 'Decreto 10.411/2020 — AIR', U.d10411, 'agenda regulatoria'),
    L('regulacao', 'lei', 'Lei Complementar 182/2021 — Sandbox regulatório', P + 'leis/lcp/lcp182.htm', 'sandbox'),
    L('ciencia de dados', 'lei', 'Lei 14.129/2021 — Governo digital (dados abertos)', P + '_ato2019-2022/2021/lei/l14129.htm', 'dados abertos'),

    // ================= Cargo 3 — Qualquer formação =================
    L('direito constitucional e administrativo', 'lei', 'Lei 13.848/2019 — Lei das Agências Reguladoras', U.l13848, 'autarquias especiais'),
    L('direito constitucional e administrativo', 'lei', 'Lei 15.352/2026 — Agência Nacional de Proteção de Dados', U.l15352, '15.352/2026'),
    L('direito constitucional e administrativo', 'lei', 'Constituição Federal de 1988', U.cf, 'organizacao do estado'),
    L('politicas publicas digitais', 'lei', 'Lei 14.129/2021 — Lei do Governo Digital', P + '_ato2019-2022/2021/lei/l14129.htm', '14.129/2021'),
    L('politicas publicas digitais', 'estrangeira', 'GDPR — Regulamento (UE) 2016/679 (EUR-Lex)', U.gdpr, 'regulacao de plataformas'),
    L('politicas publicas digitais', 'estrangeira', 'AI Act — Regulamento (UE) 2024/1689 (EUR-Lex)', U.aiact, 'regulacao de plataformas'),
    L('gestao publica', 'lei', 'Lei 14.133/2021 — Licitações e contratos', P + '_ato2019-2022/2021/lei/l14133.htm', 'lei 14.133'),
    L('gestao publica', 'decreto', 'Decreto 9.203/2017 — Governança pública', P + '_ato2015-2018/2017/decreto/d9203.htm', 'planejamento estrategico'),

    // ================= Cargo 4 — TI =================
    L('seguranca da informacao', 'guia', 'Guia ANPD — Segurança da informação para pequeno porte', U.gSeguranca, 'normas nbr iso'),
    L('seguranca da informacao', 'outro', 'NBR ISO/IEC 27001 e 27002:2022 — são pagas (ABNT)', null, 'normas nbr iso', 'Sem link: o texto oficial é vendido pela ABNT.'),
    L('seguranca de redes', 'decreto', 'Decreto 9.637/2018 — Política Nacional de Segurança da Informação (PNSI)', P + '_ato2015-2018/2018/decreto/D9637.htm', 'mecanismos e solucoes'),
    L('governanca de ti', 'lei', 'Lei 12.965/2014 — Marco Civil da Internet', U.mci, 'marco civil'),
    L('governanca de ti', 'norma', 'Resolução CD/ANPD 15/2024 — Comunicação de incidente de segurança', U.r15, '15, de 24 de abril'),
  ];

  window.MateriaisEstudo = { anpd2026: ITENS };
})();
