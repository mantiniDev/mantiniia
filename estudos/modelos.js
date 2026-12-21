// Estudos — modelos de plano (conteúdo programático provável) para começar antes de sair o edital.
// Quando o edital for publicado, use "Importar edital" (cola o texto do Cebraspe) e ajuste as disciplinas.
(function () {
  'use strict';

  const ANPD = {
    id: 'anpd2026',
    titulo: 'ANPD 2026 — Especialista em Regulação e Proteção de Dados',
    descricao: 'Cebraspe · nível superior · conteúdo provável (o edital ainda não saiu: confira e ajuste quando for publicado).',
    plano: {
      nome: 'ANPD 2026 — Especialista em Regulação e Proteção de Dados',
      banca: 'Cebraspe',
      cargo: 'Especialista em Regulação e Proteção de Dados',
      data_prova: '2027-04-18',   // data prevista no termo de referência; atualize pelo edital
      horas_semana: 20,
      observacoes: 'Modelo montado antes do edital, com base em concursos de agências reguladoras (Cebraspe) e na legislação de proteção de dados. Substitua pelo conteúdo oficial quando o edital sair.',
    },
    disciplinas: [
      { nome: 'Língua Portuguesa', bloco: 'Conhecimentos gerais', peso: 1, topicos: [
        'Compreensão e interpretação de textos de gêneros variados', 'Tipologia e gêneros textuais', 'Ortografia oficial e acentuação gráfica',
        'Mecanismos de coesão textual (referenciação, substituição, conectores)', 'Classes de palavras e emprego de tempos e modos verbais',
        'Sintaxe da oração e do período (coordenação e subordinação)', 'Concordância verbal e nominal', 'Regência verbal e nominal; crase',
        'Pontuação', 'Colocação pronominal', 'Reescrita de frases e parágrafos (sentido, correção, substituição de palavras)',
        'Redação oficial (Manual de Redação da Presidência da República)'] },
      { nome: 'Língua Inglesa', bloco: 'Conhecimentos gerais', peso: 1, topicos: [
        'Compreensão de textos escritos (temas de tecnologia, regulação e privacidade)', 'Vocabulário técnico e falsos cognatos',
        'Aspectos gramaticais relevantes para a compreensão (tempos verbais, conectivos, referência)'] },
      { nome: 'Raciocínio Lógico e Análise de Dados', bloco: 'Conhecimentos gerais', peso: 1, topicos: [
        'Proposições, conectivos e tabelas-verdade', 'Equivalências e negações lógicas', 'Argumentação e validade de argumentos',
        'Lógica de primeira ordem (quantificadores)', 'Conjuntos e diagramas', 'Análise combinatória e probabilidade',
        'Estatística descritiva (média, mediana, moda, dispersão)', 'Leitura e interpretação de tabelas e gráficos'] },
      { nome: 'Direito Constitucional', bloco: 'Conhecimentos gerais', peso: 1, topicos: [
        'Princípios fundamentais da Constituição de 1988', 'Direitos e garantias fundamentais (art. 5º), incluindo o direito à proteção de dados (inciso LXXIX, EC 115/2022)',
        'Remédios constitucionais; habeas data', 'Organização do Estado; competência privativa da União para legislar sobre proteção de dados (art. 22, XXX)',
        'Administração pública (arts. 37 a 41)', 'Poderes Legislativo, Executivo e Judiciário; funções essenciais à justiça',
        'Ordem econômica e princípios da atividade econômica (art. 170 e seguintes)', 'Noções de controle de constitucionalidade'] },
      { nome: 'Direito Administrativo', bloco: 'Conhecimentos gerais', peso: 1, topicos: [
        'Princípios da administração pública', 'Organização administrativa: autarquias, autarquias de regime especial e agências reguladoras',
        'Atos administrativos (requisitos, atributos, invalidação, convalidação)', 'Poderes administrativos (polícia, regulamentar, hierárquico, disciplinar)',
        'Processo administrativo federal (Lei 9.784/1999)', 'Processo administrativo sancionador: tipicidade, dosimetria, prescrição (Lei 9.873/1999)',
        'Agentes públicos e regime jurídico (Lei 8.112/1990)', 'Improbidade administrativa (Lei 8.429/1992, com a Lei 14.230/2021)',
        'Licitações e contratos (Lei 14.133/2021) — noções', 'Responsabilidade civil do Estado', 'Controle da administração pública',
        'Lei de Acesso à Informação (Lei 12.527/2011 e Decreto 7.724/2012)'] },
      { nome: 'Regulação e Agências Reguladoras', bloco: 'Conhecimentos gerais', peso: 1, topicos: [
        'Fundamentos da regulação: falhas de mercado, assimetria de informação, externalidades', 'Teorias da regulação: interesse público, captura, escolha pública',
        'Lei Geral das Agências Reguladoras (Lei 13.848/2019)', 'Análise de Impacto Regulatório (Decreto 10.411/2020) e avaliação de resultado regulatório',
        'Regulação responsiva, autorregulação e corregulação', 'Participação social: consultas e audiências públicas; agenda regulatória',
        'Lei de Liberdade Econômica (Lei 13.874/2019) e abuso do poder regulatório', 'Sandbox regulatório e regulação de novas tecnologias',
        'Fiscalização orientativa e preventiva; enforcement e sanções'] },
      { nome: 'Administração Pública, Governança e Ética', bloco: 'Conhecimentos gerais', peso: 1, topicos: [
        'Governança pública (Decreto 9.203/2017)', 'Gestão de riscos e controles internos', 'Planejamento estratégico e indicadores de desempenho',
        'Gestão de processos e de projetos', 'Governo digital (Lei 14.129/2021) e compartilhamento de dados (Decreto 10.046/2019)',
        'Ética no serviço público (Decreto 1.171/1994) e conflito de interesses (Lei 12.813/2013)', 'Transparência, accountability e controle social'] },

      { nome: 'LGPD — Lei 13.709/2018', bloco: 'Conhecimentos específicos', peso: 3, topicos: [
        'Fundamentos, objetivos e âmbito de aplicação (arts. 1º a 4º); hipóteses de não aplicação', 'Conceitos (art. 5º): dado pessoal, sensível, anonimizado, titular, controlador, operador, encarregado',
        'Princípios (art. 6º)', 'Hipóteses legais de tratamento (art. 7º)', 'Consentimento (arts. 8º e 9º)', 'Legítimo interesse (art. 10) e teste de balanceamento',
        'Dados pessoais sensíveis (arts. 11 a 13)', 'Dados de crianças e adolescentes (art. 14)', 'Término do tratamento (arts. 15 e 16)',
        'Direitos do titular (arts. 17 a 22); revisão de decisões automatizadas (art. 20)', 'Tratamento pelo poder público (arts. 23 a 32)',
        'Transferência internacional de dados (arts. 33 a 36)', 'Agentes de tratamento: controlador, operador e encarregado (arts. 37 a 41)',
        'Responsabilidade e ressarcimento de danos (arts. 42 a 45)', 'Segurança, sigilo e comunicação de incidentes (arts. 46 a 49)',
        'Boas práticas e governança (arts. 50 e 51)', 'Sanções administrativas (arts. 52 a 54)', 'ANPD e Conselho Nacional de Proteção de Dados (arts. 55-A a 58-B)',
        'Relatório de Impacto à Proteção de Dados Pessoais (RIPD)'] },
      { nome: 'Regulamentos e Orientações da ANPD', bloco: 'Conhecimentos específicos', peso: 3, topicos: [
        'Natureza jurídica e estrutura da ANPD (Lei 14.460/2022, regimento interno e transformação em agência reguladora)',
        'Regulamento de fiscalização e processo sancionador (Resolução CD/ANPD 1/2021)', 'Agentes de tratamento de pequeno porte (Resolução CD/ANPD 2/2022)',
        'Dosimetria e aplicação de sanções (Resolução CD/ANPD 4/2023)', 'Comunicação de incidente de segurança (Resolução CD/ANPD 15/2024)',
        'Atuação do encarregado (Resolução CD/ANPD 18/2024)', 'Transferência internacional e cláusulas-padrão contratuais (Resolução CD/ANPD 19/2024)',
        'Guias orientativos: agentes de tratamento e encarregado; legítimo interesse; cookies; tratamento pelo poder público',
        'Guias orientativos: segurança da informação para pequeno porte; anonimização e pseudonimização', 'Enunciados do Conselho Diretor (ex.: tratamento de dados de crianças e adolescentes)',
        'Agenda regulatória e mapa de temas prioritários da ANPD', 'Proteção de crianças no ambiente digital (ECA Digital — Lei 15.211/2025)'] },
      { nome: 'Direito Digital e Legislação Correlata', bloco: 'Conhecimentos específicos', peso: 2, topicos: [
        'Marco Civil da Internet (Lei 12.965/2014) e Decreto 8.771/2016', 'Relação entre LAI e LGPD (transparência x proteção de dados)',
        'Código de Defesa do Consumidor e bancos de dados de consumidores', 'Lei do Cadastro Positivo (Lei 12.414/2011)',
        'Habeas data (Lei 9.507/1997)', 'Crimes cibernéticos (Lei 12.737/2012 e Lei 14.155/2021)', 'Direitos da personalidade no Código Civil',
        'Jurisprudência do STF sobre proteção de dados (ADI 6387 — dados do IBGE; ADI 6649 — compartilhamento na administração pública)',
        'Regulação de inteligência artificial no Brasil (projeto de marco legal)', 'Defesa da concorrência e plataformas digitais (interface ANPD x CADE)'] },
      { nome: 'Proteção de Dados no Direito Comparado', bloco: 'Conhecimentos específicos', peso: 1, topicos: [
        'GDPR: princípios, bases legais, direitos, DPO, DPIA e sanções', 'Decisões de adequação e transferências internacionais (Schrems I e II)',
        'Convenção 108+ do Conselho da Europa e Diretrizes da OCDE', 'Modelos de autoridades de proteção de dados e cooperação internacional',
        'AI Act europeu — noções'] },
      { nome: 'Segurança da Informação e Privacidade', bloco: 'Conhecimentos específicos', peso: 2, topicos: [
        'Conceitos: confidencialidade, integridade, disponibilidade, autenticidade', 'ABNT NBR ISO/IEC 27001 e 27002 (SGSI e controles)',
        'ABNT NBR ISO/IEC 27701 (gestão da privacidade) e 29100 (estrutura de privacidade)', 'Gestão de riscos (ISO/IEC 27005 e ISO 31000)',
        'Controle de acesso, identidade e autenticação multifator', 'Criptografia: simétrica, assimétrica, hash, assinatura e certificado digital',
        'Gestão e resposta a incidentes de segurança', 'Privacy by design e privacy by default', 'Técnicas de anonimização e pseudonimização; risco de reidentificação',
        'Backup, continuidade de negócios e recuperação de desastres', 'Programa de Privacidade e Segurança da Informação do governo federal (PPSI)'] },
      { nome: 'Tecnologia e Tratamento de Dados', bloco: 'Conhecimentos específicos', peso: 1, topicos: [
        'Computação em nuvem: modelos de serviço e responsabilidades', 'Bancos de dados, big data e ciência de dados — noções',
        'Inteligência artificial, perfilamento e decisões automatizadas', 'Cookies, rastreamento e publicidade comportamental',
        'Biometria e reconhecimento facial', 'Internet das coisas e cidades inteligentes', 'Governança de dados e ciclo de vida do dado',
        'Redes, internet e protocolos — noções'] },
    ],
  };

  window.ModelosEstudo = [ANPD];
})();
