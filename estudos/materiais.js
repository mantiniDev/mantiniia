// Estudos — materiais públicos sugeridos (leis, decretos, normas da ANPD, guias oficiais), por disciplina do modelo.
// Só links oficiais e gratuitos. "disc" é um pedaço do nome da disciplina (sem acento, minúsculo);
// "top" (opcional) é um pedaço do título do tópico a que o material se liga.
(function () {
  'use strict';
  const P = 'https://www.planalto.gov.br/ccivil_03/';
  const A = 'https://www.gov.br/anpd/pt-br/';
  const REG = A + 'acesso-a-informacao/institucional/atos-normativos/regulamentacoes_anpd';
  const GUIA = A + 'centrais-de-conteudo/materiais-educativos-e-publicacoes/';
  const DOU = 'https://www.in.gov.br/en/web/dou/-/';

  const L = (disc, tipo, titulo, url, top, descricao) => ({ disc, tipo, titulo, url, top: top || null, descricao: descricao || null });

  const ANPD = [
    // ---- Língua Portuguesa
    L('portuguesa', 'guia', 'Manual de Redação da Presidência da República (3ª ed.)', 'https://www.gov.br/pt-br/servicos/consultar-o-manual-de-redacao-da-presidencia-da-republica', 'redacao oficial'),
    L('portuguesa', 'decreto', 'Decreto 6.583/2008 — Acordo Ortográfico da Língua Portuguesa', P + '_ato2007-2010/2008/decreto/d6583.htm', 'ortografia'),

    // ---- Língua Inglesa (leitura técnica na própria área)
    L('inglesa', 'guia', 'ANPD — "How to protect your personal data" (guia em inglês)', GUIA + 'guia-como-proteger-seus-dados-pessoais-versao-ingles.pdf', 'compreensao', 'Bom para ler em inglês o vocabulário da área.'),
    L('inglesa', 'norma', 'ANPD — International Data Transfer Regulation (Res. 19/2024 em inglês)', A + 'centrais-de-conteudo/outros-documentos-e-publicacoes-institucionais/regulation-on-international-transfer-of-personal-data.pdf/@@display-file/file', 'vocabulario'),
    L('inglesa', 'estrangeira', 'GDPR em inglês (EUR-Lex)', 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32016R0679', 'vocabulario'),

    // ---- Raciocínio lógico
    L('raciocinio', 'outro', 'Provas anteriores do Cebraspe (concursos encerrados)', 'https://www.cebraspe.org.br/concursos/encerrado', null, 'Baixe o caderno e o gabarito definitivo e importe na aba Questões.'),

    // ---- Direito Constitucional
    L('constitucional', 'lei', 'Constituição Federal de 1988 (texto compilado)', P + 'constituicao/constituicao.htm'),
    L('constitucional', 'lei', 'Emenda Constitucional 115/2022 — proteção de dados como direito fundamental', P + 'constituicao/emendas/emc/emc115.htm', 'direitos e garantias'),
    L('constitucional', 'lei', 'Lei 9.507/1997 — Habeas data', P + 'leis/l9507.htm', 'habeas data'),
    L('constitucional', 'jurisprudencia', 'A Constituição e o Supremo (STF) — CF comentada artigo por artigo', 'https://portal.stf.jus.br/constituicao-supremo/'),

    // ---- Direito Administrativo
    L('administrativo', 'lei', 'Lei 9.784/1999 — Processo administrativo federal', P + 'leis/l9784.htm', 'processo administrativo federal'),
    L('administrativo', 'lei', 'Lei 9.873/1999 — Prescrição da ação punitiva da administração', P + 'leis/l9873.htm', 'sancionador'),
    L('administrativo', 'lei', 'Lei 8.112/1990 — Regime jurídico dos servidores (compilada)', P + 'leis/l8112cons.htm', 'agentes publicos'),
    L('administrativo', 'lei', 'Lei 8.429/1992 — Improbidade administrativa (com a Lei 14.230/2021)', P + 'leis/l8429.htm', 'improbidade'),
    L('administrativo', 'lei', 'Lei 14.133/2021 — Licitações e contratos', P + '_ato2019-2022/2021/lei/l14133.htm', 'licitacoes'),
    L('administrativo', 'lei', 'Lei 12.527/2011 — Lei de Acesso à Informação (LAI)', P + '_ato2011-2014/2011/lei/l12527.htm', 'acesso a informacao'),
    L('administrativo', 'decreto', 'Decreto 7.724/2012 — Regulamenta a LAI', P + '_ato2011-2014/2012/decreto/d7724.htm', 'acesso a informacao'),

    // ---- Regulação e agências
    L('regulacao', 'lei', 'Lei 13.848/2019 — Lei Geral das Agências Reguladoras', P + '_ato2019-2022/2019/lei/l13848.htm', 'lei geral das agencias'),
    L('regulacao', 'decreto', 'Decreto 10.411/2020 — Análise de Impacto Regulatório (AIR)', P + '_ato2019-2022/2020/decreto/D10411.htm', 'impacto regulatorio'),
    L('regulacao', 'lei', 'Lei 13.874/2019 — Lei de Liberdade Econômica', P + '_ato2019-2022/2019/lei/l13874.htm', 'liberdade economica'),
    L('regulacao', 'lei', 'Lei Complementar 182/2021 — Marco das startups (sandbox regulatório)', P + 'leis/lcp/lcp182.htm', 'sandbox'),
    L('regulacao', 'norma', 'ANPD — Portaria 16/2021: processo de regulamentação da ANPD', DOU + 'portaria-n-16-de-8-de-julho-de-2021-330970241', 'participacao social'),
    L('regulacao', 'norma', 'ANPD — Resolução 5/2023: Agenda de Avaliação de Resultado Regulatório', DOU + 'resolucao-cd/anpd-n-5-de-13-de-marco-de-2023-469722336', 'impacto regulatorio'),
    L('regulacao', 'norma', 'ANPD — Resolução 30/2025: Mapa de Temas Prioritários 2026-2027 (fiscalização)', 'https://www.in.gov.br/web/dou/-/resolucao-cd/anpd-n-30-de-23-de-dezembro-de-2025-677947163', 'fiscalizacao'),

    // ---- Administração pública, governança e ética
    L('administracao publica', 'decreto', 'Decreto 9.203/2017 — Política de governança pública federal', P + '_ato2015-2018/2017/decreto/d9203.htm', 'governanca publica'),
    L('administracao publica', 'lei', 'Lei 14.129/2021 — Governo digital', P + '_ato2019-2022/2021/lei/l14129.htm', 'governo digital'),
    L('administracao publica', 'decreto', 'Decreto 10.046/2019 — Compartilhamento de dados na administração federal', P + '_ato2019-2022/2019/decreto/D10046.htm', 'governo digital'),
    L('administracao publica', 'decreto', 'Decreto 1.171/1994 — Código de Ética do servidor público federal', P + 'decreto/d1171.htm', 'etica'),
    L('administracao publica', 'lei', 'Lei 12.813/2013 — Conflito de interesses', P + '_ato2011-2014/2013/lei/l12813.htm', 'etica'),

    // ---- LGPD
    L('lgpd', 'lei', 'Lei 13.709/2018 — Lei Geral de Proteção de Dados (LGPD, compilada)', P + '_ato2015-2018/2018/lei/l13709.htm', null, 'Leitura seca obrigatória: é o centro da prova.'),
    L('lgpd', 'guia', 'ANPD — Glossário de proteção de dados pessoais e da privacidade', GUIA + 'glossario-anpd', 'conceitos'),
    L('lgpd', 'guia', 'ANPD — Guia: definições dos agentes de tratamento e do encarregado (versão 2)', GUIA + 'guia-orientativo-para-definicoes-dos-agentes-de-tratamento-de-dados-pessoais-e-do-encarregado', 'agentes de tratamento'),
    L('lgpd', 'guia', 'ANPD — Guia: hipóteses legais — legítimo interesse', GUIA + 'guia_orientativo_hipoteses_legais_tratamento_de_dados_pessoais_legitimo_interesse', 'legitimo interesse'),
    L('lgpd', 'guia', 'ANPD — Guia: tratamento de dados pessoais pelo Poder Público', GUIA + 'guia_orientativo_tratamento_de_dados_pessoais_pelo_poder_publico', 'poder publico'),
    L('lgpd', 'guia', 'ANPD — Guia: tratamento para fins acadêmicos e de estudos e pesquisas', GUIA + 'guia-orientativo-tratamento-de-dados-pessoais-para-fins-academicos-e-para-a-realizacao-de-estudos-e-pesquisas', 'hipoteses legais'),
    L('lgpd', 'norma', 'ANPD — Enunciado CD/ANPD 1/2023: dados de crianças e adolescentes', DOU + 'enunciado-cd/anpd-n-1-de-22-de-maio-de-2023-485306934', 'criancas'),
    L('lgpd', 'norma', 'ANPD — Resolução 15/2024: comunicação de incidente de segurança', DOU + 'resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024', 'incidentes'),
    L('lgpd', 'norma', 'ANPD — Resolução 19/2024: transferência internacional e cláusulas-padrão', REG + '/resolucao-cd-anpd-no-19-de-23-de-agosto-de-2024', 'transferencia internacional'),
    L('lgpd', 'norma', 'ANPD — Resolução 18/2024: atuação do encarregado', DOU + 'resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074', 'encarregado'),
    L('lgpd', 'norma', 'ANPD — Resolução 4/2023: dosimetria e aplicação de sanções', DOU + 'resolucao-cd/anpd-n-4-de-24-de-fevereiro-de-2023-466146077', 'sancoes'),

    // ---- Regulamentos e orientações da ANPD
    L('regulamentos', 'lei', 'Lei 15.352/2026 — Transforma a ANPD em Agência Nacional de Proteção de Dados', P + '_ato2023-2026/2026/lei/L15352.htm', 'natureza juridica', 'Lei nova (fev/2026): forte candidata a cair na prova.'),
    L('regulamentos', 'lei', 'Lei 14.460/2022 — ANPD como autarquia de natureza especial', P + '_ato2019-2022/2022/lei/L14460.htm', 'natureza juridica'),
    L('regulamentos', 'outro', 'ANPD — Página oficial com todas as regulamentações (resoluções, portarias, enunciados)', REG, null, 'Confira aqui se saiu norma nova.'),
    L('regulamentos', 'norma', 'Resolução CD/ANPD 1/2021 — Fiscalização e processo administrativo sancionador', REG + '/resolucao-cd-anpd-no1-2021', 'fiscalizacao e processo sancionador'),
    L('regulamentos', 'norma', 'Resolução CD/ANPD 2/2022 — Agentes de tratamento de pequeno porte', REG + '/resolucao-cd-anpd-no-2-de-27-de-janeiro-de-2022', 'pequeno porte'),
    L('regulamentos', 'norma', 'Resolução CD/ANPD 4/2023 — Dosimetria e aplicação de sanções', DOU + 'resolucao-cd/anpd-n-4-de-24-de-fevereiro-de-2023-466146077', 'dosimetria'),
    L('regulamentos', 'norma', 'Resolução CD/ANPD 15/2024 — Comunicação de incidente de segurança', DOU + 'resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024', 'incidente'),
    L('regulamentos', 'norma', 'Resolução CD/ANPD 18/2024 — Atuação do encarregado', DOU + 'resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074', 'encarregado'),
    L('regulamentos', 'norma', 'Resolução CD/ANPD 19/2024 — Transferência internacional e cláusulas-padrão contratuais', REG + '/resolucao-cd-anpd-no-19-de-23-de-agosto-de-2024', 'transferencia internacional'),
    L('regulamentos', 'norma', 'Resolução CD/ANPD 32/2026 — Adequação da União Europeia (transferência internacional)', 'https://www.in.gov.br/web/dou/-/resolucao-n-32-de-26-de-janeiro-de-2026-683334547', 'transferencia internacional', 'Norma nova (jan/2026).'),
    L('regulamentos', 'norma', 'Resolução CD/ANPD 23/2024 — Agenda Regulatória 2025-2026', REG + '/resolucao-no-23-de-9-de-dezembro-de-2024', 'agenda regulatoria'),
    L('regulamentos', 'norma', 'Resolução CD/ANPD 31/2025 — Altera a Agenda Regulatória 2025-2026', 'https://www.in.gov.br/web/dou/-/resolucao-cd/anpd-n-31-de-22-de-dezembro-de-2025-677950080', 'agenda regulatoria'),
    L('regulamentos', 'norma', 'Resolução CD/ANPD 30/2025 — Mapa de Temas Prioritários 2026-2027', 'https://www.in.gov.br/web/dou/-/resolucao-cd/anpd-n-30-de-23-de-dezembro-de-2025-677947163', 'agenda regulatoria'),
    L('regulamentos', 'norma', 'Enunciado CD/ANPD 1/2023 — Tratamento de dados de crianças e adolescentes', DOU + 'enunciado-cd/anpd-n-1-de-22-de-maio-de-2023-485306934', 'enunciados'),
    L('regulamentos', 'guia', 'Guia — Definições dos agentes de tratamento e do encarregado (v2)', GUIA + 'guia-orientativo-para-definicoes-dos-agentes-de-tratamento-de-dados-pessoais-e-do-encarregado', 'guias orientativos: agentes'),
    L('regulamentos', 'guia', 'Guia — Atuação do encarregado', GUIA + 'guia_da_atuacao_do_encarregado_anpd.pdf', 'guias orientativos: agentes'),
    L('regulamentos', 'guia', 'Guia — Legítimo interesse', GUIA + 'guia_orientativo_hipoteses_legais_tratamento_de_dados_pessoais_legitimo_interesse', 'guias orientativos: agentes'),
    L('regulamentos', 'guia', 'Guia — Cookies e proteção de dados pessoais', GUIA + 'guia_orientativo_cookies_e_protecao_de_dados_pessoais', 'guias orientativos: agentes'),
    L('regulamentos', 'guia', 'Guia — Tratamento de dados pessoais pelo Poder Público', GUIA + 'guia_orientativo_tratamento_de_dados_pessoais_pelo_poder_publico', 'guias orientativos: agentes'),
    L('regulamentos', 'guia', 'Guia — Segurança da informação para agentes de pequeno porte', GUIA + 'guia-orientativo-sobre-seguranca-da-informacao-para-agentes-de-tratamento-de-pequeno-porte', 'guias orientativos: seguranca'),
    L('regulamentos', 'guia', 'Guia — Fornecedores de produtos ou serviços de TI', GUIA + 'guia-fornecedores-de-produtos-ou-servicos-de-tecnologia-da-informacao.pdf', 'guias orientativos: seguranca'),
    L('regulamentos', 'guia', 'Guia — Transparência e proteção de dados pessoais', GUIA + 'guia-transparencia-e-protecao-de-dados.pdf', 'guias orientativos: agentes'),
    L('regulamentos', 'guia', 'Guia — Mecanismos de aferição de idade', GUIA + 'guia-mecanismos-de-afericao-de-idade.pdf', 'eca digital'),
    L('regulamentos', 'lei', 'Lei 15.211/2025 — ECA Digital (crianças e adolescentes em ambientes digitais)', P + '_ato2023-2026/2025/lei/L15211.htm', 'eca digital'),
    L('regulamentos', 'outro', 'ANPD — Página do ECA Digital', A + 'assuntos/eca-digital', 'eca digital'),

    // ---- Direito digital e legislação correlata
    L('direito digital', 'lei', 'Lei 12.965/2014 — Marco Civil da Internet', P + '_ato2011-2014/2014/lei/l12965.htm', 'marco civil'),
    L('direito digital', 'decreto', 'Decreto 8.771/2016 — Regulamenta o Marco Civil da Internet', P + '_ato2015-2018/2016/decreto/d8771.htm', 'marco civil'),
    L('direito digital', 'lei', 'Lei 8.078/1990 — Código de Defesa do Consumidor (compilado)', P + 'leis/l8078compilado.htm', 'defesa do consumidor'),
    L('direito digital', 'lei', 'Lei 12.414/2011 — Cadastro Positivo', P + '_ato2011-2014/2011/lei/l12414.htm', 'cadastro positivo'),
    L('direito digital', 'lei', 'Lei 9.507/1997 — Habeas data', P + 'leis/l9507.htm', 'habeas data'),
    L('direito digital', 'lei', 'Lei 12.737/2012 — Crimes informáticos ("Lei Carolina Dieckmann")', P + '_ato2011-2014/2012/lei/l12737.htm', 'crimes ciberneticos'),
    L('direito digital', 'lei', 'Lei 14.155/2021 — Fraudes e furtos eletrônicos', P + '_ato2019-2022/2021/lei/L14155.htm', 'crimes ciberneticos'),
    L('direito digital', 'lei', 'Código Civil — Lei 10.406/2002 (direitos da personalidade: arts. 11 a 21)', P + 'leis/2002/l10406compilada.htm', 'personalidade'),
    L('direito digital', 'lei', 'Lei 12.529/2011 — Defesa da concorrência (CADE)', P + '_ato2011-2014/2011/lei/l12529.htm', 'concorrencia'),
    L('direito digital', 'outro', 'ANPD — Página sobre o Marco Civil da Internet', A + 'assuntos/marco-civil-da-internet', 'marco civil'),

    // ---- Direito comparado
    L('comparado', 'estrangeira', 'GDPR — Regulamento (UE) 2016/679, em português (EUR-Lex)', 'https://eur-lex.europa.eu/legal-content/PT/TXT/?uri=CELEX:32016R0679', 'gdpr'),
    L('comparado', 'estrangeira', 'AI Act — Regulamento (UE) 2024/1689, em português (EUR-Lex)', 'https://eur-lex.europa.eu/legal-content/PT/TXT/?uri=CELEX:32024R1689', 'ai act'),
    L('comparado', 'norma', 'Resolução CD/ANPD 32/2026 — Brasil reconhece a UE como adequada', 'https://www.in.gov.br/web/dou/-/resolucao-n-32-de-26-de-janeiro-de-2026-683334547', 'adequacao'),

    // ---- Segurança da informação
    L('seguranca', 'guia', 'ANPD — Guia de segurança da informação para agentes de pequeno porte', GUIA + 'guia-orientativo-sobre-seguranca-da-informacao-para-agentes-de-tratamento-de-pequeno-porte', 'conceitos'),
    L('seguranca', 'norma', 'Resolução CD/ANPD 15/2024 — Comunicação de incidente de segurança', DOU + 'resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024', 'incidentes'),
    L('seguranca', 'decreto', 'Decreto 9.637/2018 — Política Nacional de Segurança da Informação', P + '_ato2015-2018/2018/decreto/D9637.htm', 'conceitos'),
    L('seguranca', 'outro', 'Normas ABNT NBR ISO/IEC 27001, 27002, 27701 — são pagas (ABNT); estude pelo resumo dos controles', null, 'iso/iec 27001', 'Sem link: o texto oficial é vendido pela ABNT.'),

    // ---- Tecnologia e tratamento de dados
    L('tecnologia', 'guia', 'ANPD — Guia: cookies e proteção de dados pessoais', GUIA + 'guia_orientativo_cookies_e_protecao_de_dados_pessoais', 'cookies'),
    L('tecnologia', 'guia', 'ANPD — Guia: fornecedores de produtos ou serviços de TI', GUIA + 'guia-fornecedores-de-produtos-ou-servicos-de-tecnologia-da-informacao.pdf', 'nuvem'),
    L('tecnologia', 'guia', 'ANPD — Guia: mecanismos de aferição de idade', GUIA + 'guia-mecanismos-de-afericao-de-idade.pdf', 'biometria'),
  ];

  window.MateriaisEstudo = { anpd2026: ANPD };
})();
