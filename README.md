# mantini.ia.br — sistemas e conteúdos digitais

Produção de sistemas e conteúdos digitais — mostruário dos projetos, publicado em **https://www.mantini.ia.br**.

- **Projetos** (abertos ao público): [idbike](https://idbike.com.br) e [Remendo](https://remendo.com.br),
  em cartões com a imagem oficial de cada um (`assets/projetos/`).
- **Ferramentas sob medida** (público): apresenta o serviço de ferramentas internas para qualquer ramo, sem exemplos,
  com contato por WhatsApp e e-mail.
- **Ferramentas internas** (só aparecem com login): in_clock, Processos, Clientes, Kit LGPD, Estudos e Juntar vídeos. Ficam num `<template id="tpl-ferramentas">`
  em `index.html`, que só é montado na página depois do login.

Tudo é **HTML + CSS + JavaScript puro**, sem build. O acesso às ferramentas exige **login (e-mail e senha)**,
feito pelo **Supabase** (projeto `mantini-ia`), que também guarda os dados e arquivos dos sistemas que precisam de servidor.

**Novo projeto público no mostruário:** salve a imagem de capa (1200×630) em `assets/projetos/` e copie um
bloco `<a class="projeto">` em `index.html`.

## Estrutura

```
index.html          página inicial (projetos, sob medida e, com login, as ferramentas internas)
assets/base.css     visual compartilhado (cartões, botões, tabelas, modo escuro)
assets/export.js    exportação sem bibliotecas: .xlsx, .csv e .zip
assets/agenda.js    audiências: contador de dias, notificações e arquivo de agenda (.ics)
assets/icon.svg     símbolo (logo) — também icon-512.png
assets/sistemas/    ícones dos sistemas (emblema padrão + símbolo central)
clientes/           sistema Clientes (clientes, contratos de honorários, parcelas, recibo em PDF)
videos/             Juntar vídeos (AVI MJPEG da câmera de ação → um MP4 H.264, tudo no navegador)
lgpd/               Kit LGPD (inventário das operações de tratamento por empresa; catalogo.js = bases legais e modelos)
estudos/            Estudos (plano de estudos para concurso; modelos.js = conteúdo do Edital nº 1 – ANPD 2026, 4 cargos)
assets/icon.svg     emblema (favicon, topo); logo-quadrado.svg = como o original; logo.svg = emblema + nome
assets/logo-antigo.jpg  logo original (referência); PNG: icon-512/192 (app, redes), favicon-32, emblema-512
ferramentas/gerar_icones.py  gera todos os SVG do logo e dos sistemas; exportar_png.js gera os PNG
assets/logo.svg     logo completo (símbolo + nome)
assets/fonts/       Orbitron (fonte do logo, licença OFL)
assets/config.js    endereço e chave pública do Supabase
assets/auth.js      login compartilhado (protege as páginas, mostra usuário/Sair)
assets/vendor/      supabase-js 2.119.0 (MIT), PDF.js 6.5 (Apache-2.0) e pdf-lib 1.17 (MIT), hospedados no site
login/              tela de login e recuperação de senha
in_clock/           in_clock — tarefas, ponto/banco de horas, relatórios
processos/          Processos — controle pessoal de processos e documentos
supabase/migrations estrutura do banco (tabelas, regras de acesso, armazenamento, agendador)
supabase/functions  aviso-diario (e-mail diário, Resend), admin (painel) e djen (publicações do CNJ)
CNAME               domínio (www.mantini.ia.br)
```

## Sistemas

### in_clock (`/in_clock/`)
Versão web do Clock (Java/Swing), renomeado para in_clock. Mesmas funções:

- **Tarefas** — nome, categoria, quantidade; Iniciar/Parar; a tarefa pausa/retoma junto com o Ponto;
  reunião com cronômetro separado (categoria "reunião"); lançamento manual com duração (`1h30m`, `90m`, `1:30`);
  filtro Hoje/Semana/Mês/Tudo; duplo-clique edita nome, categoria, quantidade, data e duração.
- **Ponto** — Entrada/Pausa/Retomar/Saída, saldo do dia e da semana, banco de horas acumulado;
  editor de dia (entrada, saída, pausas) e "Novo dia" para registros retroativos.
  O ícone da aba fica **verde** com ponto aberto e **amarelo** em pausa.
- **Relatórios** — período (inclui personalizado), resumo por categoria e por dia,
  exportação **.xlsx** (abas: Lançamentos, Resumo por dia, Por categoria, Ponto)
  e **CSV** (um por seção, em .zip; `;`/`,` decimal para Excel BR ou `,`/`.` internacional).
- **Ajustes** — meta diária e semanal; backup/restauração em .json; **importar `clock_data.txt`** do Clock em Java
  (lançamentos, ponto, tarefa em andamento e metas; reimportar não duplica).

> Os dados ficam no navegador em que foram lançados. Para trocar de computador/navegador,
> use **Ajustes → Baixar backup** e **Restaurar backup**.

### Processos (`/processos/`)
Controle pessoal de processos judiciais:

- cadastro pelo número CNJ (formata, confere o dígito verificador e sugere o tribunal);
- **documentos** baixados do tribunal: arraste para o processo, visualize (PDF/imagem) ou baixe;
- **andamento**: data da última publicação + em qual documento o processo está. Ao carregar documentos,
  o sistema sempre pede o andamento; processos sem andamento há N dias (padrão 7) ficam em destaque;
- **audiências** (data/hora, tipo, local ou link): contador de dias ("em 3 dias", "amanhã"), em vermelho até 7 dias
  e amarelo até 30; aviso no portal e na lista para as audiências dos próximos N dias (padrão 7); notificação do
  navegador (1 vez por dia, ao abrir o site); botão para adicionar à agenda (.ics com lembretes 1 dia e 2 h antes)
  ou ao Google Agenda;
- histórico de andamentos, busca, filtro por situação e exportação .xlsx.
- **dois tipos de arquivo**: *documentos de andamento* (acumulam e pedem o registro do andamento) e
  *processo completo* (só a versão mais recente, com a data em que foi carregado; não é andamento e não entra no
  histórico; ao enviar um novo, o anterior é apagado do armazenamento, para não ocupar espaço);
- **PDFs acima de 50 MB** (limite do Supabase gratuito) são **comprimidos no navegador** antes do envio
  (PDF.js + pdf-lib, em `assets/pdf-compress.js`): cada página vira imagem JPEG, começando em 150 dpi e reduzindo só
  se for preciso. O texto deixa de ser pesquisável. Ex.: 208 MB / 70 páginas → 25 MB em ~15 s;
- **DJEN (publicações por OAB)**: botão ⚖️ OABs cadastra as OABs; 3x por dia (8h, 13h, 19h) a função `djen`
  consulta a API de Comunicações do CNJ (roda em São Paulo, `x-region: sa-east-1`, pois a API só aceita acesso do
  Brasil). Cada publicação entra uma vez só (id e hash); processo novo é cadastrado automaticamente
  ("Parte A x Parte B") e a publicação vira andamento (marcado "DJEN"). Aba **Publicações (DJEN)** com busca,
  não lidas e inteiro teor;
- **Lixeira** (processos e documentos): "Excluir" move para a lixeira (aviso com **Desfazer**); fica 30 dias com tudo
  (documentos, andamentos, audiências, publicações) e pode ser restaurado; depois o servidor apaga de vez,
  inclusive os arquivos. O e-mail diário avisa exclusões das últimas 24 h e o que sai da lixeira em até 3 dias;
- **Prazos processuais** (aba ⏳ Prazos e seção no processo): cada publicação do DJEN recebe uma **sugestão** de
  prazo (tipo de ato, dias, úteis/corridos e audiência marcada no texto), que só vale depois de conferida. A contagem
  (`assets/prazos.js`) segue o CPC: publicação no 1º dia útil após a disponibilização, início no 1º dia útil seguinte
  (art. 224), dias úteis (art. 219) ou corridos, prorrogação de início/vencimento em dia sem expediente ou com
  expediente reduzido, recesso de 20/12 a 20/01 (art. 220), feriados nacionais e móveis (Páscoa) e, nos tribunais
  federais e superiores, os da Lei 5.010/66. Feriados locais e suspensões ficam na tabela `feriados` (padrão do
  sistema + os de cada usuário). Botão **Cumprido** guarda a data do protocolo; prazos vão para a agenda (.ics) e
  para o e-mail diário (vencidos e os dos próximos 7 dias, mais as publicações aguardando definição).
- **e-mail diário às 7h** (botão ✉️ Avisos): audiências próximas, publicações novas do DJEN (últimas 24 h, com
  destaque para processos novos), processos sem andamento e a situação das buscas no DJEN por OAB. Chega **todo
  dia**, mesmo sem novidade ("nenhuma publicação no DJEN"), e alerta se uma OAB ficou mais de 1 dia sem busca.
  Também lista as audiências já marcadas para depois do prazo de aviso. Se o DJEN falhar (erro 5xx), a busca
  tenta de novo após 5 s e 20 s. Cada consulta leva um marcador de horário (`_=`), porque o servidor do DJEN guarda a
  resposta de consultas idênticas: sem isso, uma busca feita antes de as publicações do dia entrarem repetia "nenhuma".

Dados no Supabase (tabelas `processos`, `andamentos`, `documentos`, `audiencias`) e arquivos no bucket **privado**
`documentos`. Regras RLS garantem que cada usuário só vê, envia e apaga o que é seu.

### Clientes (`/clientes/`)

- **Clientes:** ficha (PF/PJ) com CPF/CNPJ validado pelos dígitos verificadores, e-mail, telefone (botão WhatsApp),
  endereço e observações; vínculo com os processos do sistema Processos (para quem tem acesso aos dois).
- **Contratos:** tipo do contrato (padrão "Honorários advocatícios"; também prestação de serviços, consultoria,
  desenvolvimento de sistemas, locação ou texto livre) e forma de cobrança: valor fixo (à vista ou parcelado), mensal, êxito (%) ou fixo + êxito. As parcelas
  são geradas na hora (o centavo que sobra vai na última; dia 31 vira o último dia dos meses mais curtos).
- **Anexos do contrato:** contrato assinado, aditivos etc. (PDF, Word ou foto, até 50 MB cada), no cadastro do
  contrato, pelo botão "Anexar" ou arrastando o arquivo para o cartão. Bucket **privado** `contratos`
  (`<user_id>/<contrato_id>/<arquivo>`), aberto só por link temporário de 5 minutos; apagar o contrato, o cliente ou a
  conta (admin) apaga os arquivos.
- **Atraso (por contrato):** multa (%), juros de mora simples (% ao mês, proporcional aos dias, ou % ao dia) e
  correção monetária (IPCA, INPC ou IGP-M, séries públicas do Banco Central/SGS lidas pelo navegador e guardadas por
  12 h; se o Banco Central não responder, usa a última cópia guardada — o valor não cai por falha do BCB — e, sem
  cópia nenhuma, o valor aparece com o aviso "⚠️ sem correção"). A correção acumula do mês do vencimento até o mês anterior ao pagamento (último índice divulgado); multa e
  juros incidem sobre o valor corrigido. Botão "cláusula padrão" (multa 2% + juros 1% a.m. + IPCA). O valor original
  fica guardado; o atualizado aparece nas parcelas, no painel, na cobrança pelo WhatsApp e é sugerido no "Recebido"
  (recalcula pela data do pagamento e anota o detalhamento na parcela).
- **Recebimento:** data, valor, forma (PIX, transferência…). Recebeu menos? Oferece lançar o saldo como nova parcela.
- **Recibo em PDF** (pdf-lib, gerado no navegador): antes de gerar abre uma tela com tudo editável (quem pagou,
  CPF/CNPJ, valor, "referente a", pagamento, quitação, cidade/data e quem assina), com prévia do texto. O que for
  editado fica guardado na parcela (`recibo_dados`) e a reimpressão sai igual. **Numeração própria de cada contrato**
  (001, 002…), via `proximo_recibo_contrato()`; o número pode ser trocado no recibo (a sequência continua depois do maior). O texto do serviço ("honorários advocatícios", "consultoria"…) vem dos
  ⚙️ Dados do recibo e cada contrato passa a usar o último texto editado nele.
- **Cobrar:** abre o WhatsApp do cliente com a mensagem pronta (valor, vencimento e chave PIX).
- **Painel:** vencidas, a receber no mês, recebido no mês e no ano; aba Parcelas com filtros e exportação .xlsx.
- E-mail diário das 7h: seção "💰 Valores a receber" (vencidas e próximos 7 dias).

Tabelas `clientes`, `clientes_processos`, `contratos`, `contratos_anexos`, `parcelas` e `emitente`, com RLS (dono + acesso ao sistema
"clientes"); gatilho confere que vínculos, contratos e parcelas apontam para registros do mesmo usuário.

### Kit LGPD (`/lgpd/`)

Para consultoria: cada **empresa atendida** tem o seu inventário das operações de tratamento (ROPA — LGPD, art. 37).

- **Empresa:** razão social, CNPJ validado, setor, endereço e encarregado (DPO, art. 41); pode ser puxada do sistema
  Clientes (pessoas jurídicas), para quem tem acesso aos dois.
- **Operação de tratamento:** área, responsável, papel (controladora/operadora), finalidade, hipótese legal (art. 7º
  ou art. 11) com justificativa, titulares, crianças e adolescentes (art. 14), dados pessoais, dados sensíveis (art. 5º,
  II), volume, origem, formato e sistemas, compartilhamento, operadores, transferência internacional (art. 33),
  retenção e descarte, medidas de segurança (art. 46), risco e revisão.
- **Ajudas:** 10 modelos prontos (folha, saúde ocupacional, recrutamento, clientes, faturamento, fornecedores, câmeras,
  portaria, site/cookies, marketing); indicador de preenchimento; pontos de atenção (dado sensível com base do art. 7º,
  legítimo interesse → LIA, consentimento, crianças, transferência sem mecanismo, RIPD quando o risco é alto) e risco
  sugerido. Os modelos e as listas ficam em `lgpd/catalogo.js`.
- **Saída:** planilha .xlsx do inventário (uma linha por operação) e relatório em PDF (capa com resumo + uma página
  por operação).

Tabelas `organizacoes` e `tratamentos`, com RLS (dono + acesso ao sistema "lgpd") e gatilho que confere o dono.

### Estudos (`/estudos/`)

Plano de estudos para concurso (primeiro plano: **ANPD 2026 — Especialista em Regulação de Proteção de Dados**, Cebraspe, Edital nº 1 de 18/12/2026,
prova em 18/4/2027).

- **Plano:** nome, banca, cargo, data da prova (contagem regressiva), meta de horas por semana e dias de estudo.
  Vários planos por pessoa (troca no topo).
- **Edital:** disciplinas (bloco, peso, nº de itens) e tópicos. Cada tópico tem situação (○ não estudado → ◐ estudando →
  ✓ visto), domínio de 0 a 5 estrelas, anotações e o tempo estudado nele. Começa por um **modelo** (`estudos/modelos.js`,
  um por cargo do edital oficial: P1 básicos, P2 específicos e a discursiva) ou por **Importar edital**: cola o texto do Cebraspe
  (`DISCIPLINA: 1 item. 2 item. 2.1 subitem…`), com prévia antes de gravar. Os números só valem em sequência (1, 2, 2.1,
  2.2, 3…; o edital pode pular o x.1), para não confundir "Lei 8.112 de 1990" com um item; "CONHECIMENTOS BÁSICOS/ESPECÍFICOS" vira o bloco. Também
  aceita título com ponto (`PROTEÇÃO DE DADOS PESSOAIS. Lei…`), título que quebra de linha e ignora o cabeçalho
  `CARGO n: …`. Também aceita `# Disciplina` + um tópico por linha. Disciplina com o mesmo nome só recebe os tópicos novos (nada é apagado).
- **Hoje:** dias até a prova, horas na semana × meta, meta do dia, % do edital visto e % de acerto (30 dias).
  **Sugestão do dia**: a meta semanal é dividida por peso × quanto falta dominar (disciplina com tudo visto pesa menos);
  mostra as 3 disciplinas mais atrasadas na semana com o próximo tópico.
- **Cronômetro** (disciplina, tópico, tipo: teoria, questões, revisão, lei seca, videoaula): continua contando com a aba
  fechada (fica no navegador); ao encerrar, lança a sessão com questões/acertos e pode marcar o tópico.
- **Revisões espaçadas:** tópico marcado como visto → revisão em 1, 7, 15, 30, 60 e 90 dias. "Difícil" volta para 1 dia
  e baixa o domínio; "Fácil" pula um intervalo e sobe o domínio.
- **Simulados:** itens, certas e erradas (também por disciplina); **nota líquida do Cebraspe = certas − erradas**, com
  gráfico da evolução.
- **Desempenho:** horas por semana (10 semanas) × meta e quadro por disciplina (edital visto, domínio, horas, acertos).
- **Materiais:** links públicos e gratuitos por disciplina e tópico: leis e decretos (Planalto), resoluções, portarias,
  enunciado e guias orientativos da ANPD (gov.br/anpd e Diário Oficial), GDPR e AI Act (EUR-Lex). O catálogo sugerido
  fica em `estudos/materiais.js` (cada item aponta para um pedaço do nome da disciplina e do tópico do modelo) e entra no
  plano com "Adicionar materiais sugeridos" (planos novos pelo modelo já recebem). Marca ✓ o que já leu, filtra por
  disciplina, tipo e lidos, e cadastra os seus (aula, resumo, PDF). No Edital, cada disciplina tem o atalho
  "📎 Materiais" e o tópico mostra os materiais ligados a ele.
- **Questões (banco de questões do Cebraspe):** "Importar prova" lê no navegador o PDF do caderno e o PDF do gabarito
  definitivo (`estudos/prova-pdf.js`, com o PDF.js de `assets/vendor`): separa textos de apoio, comandos ("Julgue os
  itens…") e itens, e marca o gabarito (C, E ou anulado). O gabarito também pode ser colado como texto. Cada item é
  ligado a uma disciplina/tópico do edital pelo assunto do comando (itens fora do edital ficam "sem disciplina"); a
  correção à mão é por item ou por faixa ("itens de 24 a 33 → Regulação"). **As questões ficam só no Supabase, na conta
  de cada pessoa; nenhum PDF ou item vai para este repositório.**
- **Simulado com questões:** escolhe disciplinas, provas, quantidade, itens inéditos ou só os errados, ordem da prova ou
  aleatória (mantendo os itens de um mesmo texto juntos), modo prova (corrige no fim) ou treino (mostra o gabarito na
  hora). Cronômetro, atalhos C/E/B e setas, pausa e continua depois. Ao finalizar: nota líquida, resultado por
  disciplina e item a item; grava o simulado, as horas de estudo por disciplina e, em cada erro, baixa o domínio do
  tópico e agenda a revisão para o dia seguinte. **Caderno de erros** refaz só o que você errou.
- Planilha **.xlsx** (Edital, Sessões, Simulados, Por disciplina, Materiais).

Tabelas `estudo_planos`, `estudo_disciplinas`, `estudo_topicos`, `estudo_sessoes`, `estudo_simulados`, `estudo_provas`,
`estudo_textos`, `estudo_itens`, `estudo_respostas` e `estudo_materiais`, com RLS (dono + acesso ao sistema "estudos") e gatilho que confere
que tudo aponta para registros do mesmo usuário.

### Juntar vídeos (`/videos/`)

Junta vários .avi de câmera de ação (MJPEG + áudio PCM) num único MP4 (H.264 + AAC, ou Opus se o navegador não tiver
AAC), pronto para o YouTube. **Nada é enviado ao servidor**: tudo roda no navegador (Chrome/Edge no computador).

- `videos/avi.js` lê o AVI em blocos de 16 MB (não carrega o arquivo inteiro). Segue o índice `idx1`, como os players:
  muitas câmeras gravam menos quadros e repetem entradas no índice para manter os 30 fps (sem isso o vídeo encurta e o
  áudio sai de sincronia). Sem índice (ou em AVI OpenDML/AVIX), lê em sequência.
- `videos/app.js`: confere se todos têm a mesma resolução, fps e áudio; decodifica os JPEG com `ImageDecoder`, codifica
  com `VideoEncoder` (usa a aceleração do computador quando houver) e `AudioEncoder` (reamostra o áudio se preciso);
  alinha o áudio ao vídeo no início de cada arquivo; monta o MP4 com **mp4-muxer** (MIT, `assets/vendor`) gravando
  direto no arquivo escolhido (`showSaveFilePicker`), sem acumular na memória.
- Saída segundo as recomendações de upload do YouTube: MP4 com o índice ("moov") no início — gravando direto no disco,
  o espaço é reservado no começo —, sem edit lists, H.264 High progressivo, GOP de meia taxa de quadros (quadro-chave a
  cada 0,5 s), áudio AAC-LC 48 kHz estéreo (Opus 48 kHz se o navegador não tiver AAC). B-frames não são controláveis no
  WebCodecs.
- Qualidade: 1080p (10 ou 20 Mbps), **1440p · 24 Mbps (padrão)** ou 4K · 45 Mbps. O aumento de resolução é feito na placa
  de vídeo (OffscreenCanvas com suavização "high"); vale a pena porque o YouTube usa compressão bem melhor (VP9/AV1, mais
  bitrate) para vídeos enviados em 1440p ou mais, inclusive para quem assiste em 1080p.
- Só exige login (não usa o banco); qualquer conta vê a ferramenta.
- **Resumo dos melhores momentos** (`videos/resumo.js`): gera um MP4 curto só com os lances escolhidos.
  - Análise: volume do som e energia abaixo de 200 Hz (vento) a cada 0,5 s, movimento da imagem (diferença entre
    quadros reduzidos a 32×18) e uma miniatura a cada 2 s. É feita na mesma passada de "Juntar e converter" ou à parte
    ("Analisar vídeos", sem converter).
  - **Futebol**: picos de volume em relação à mediana de ±30 s (gritos/comemoração); o lance começa ~70% antes do pico.
    Precisa de vídeo com som. São sugestões: a pessoa confirma pelas miniaturas.
  - **Bike**: com o GPX/TCX do Strava, velocidade a cada segundo (distância em ±2,5 s), casada com o vídeo pela hora do
    arquivo (a câmera grava a hora do fim; início = fim − duração). "Alinhar automaticamente" procura o ajuste de relógio
    em que a velocidade do GPS mais se parece com o vento/movimento do vídeo (correlação). Opcional: velocidade escrita
    no vídeo. Sem GPX, os trechos são estimados pelo vento e pelo movimento.
  - Montagem: relê só os arquivos que têm lance e codifica só esses quadros; o áudio de cada lance é alinhado ao
    primeiro quadro dele. Quadro JPEG que não decodifica é trocado pelo anterior (não encurta o lance).
  - "Gerar o resumo junto" (quadro Converter): o destino do resumo é pedido no clique e ele sai ao fim da conversão.
  - **De um MP4 já pronto** (`videos/mp4.js`): lê o índice (moov) de MP4/MOV não fragmentado — H.264, HEVC, VP9 ou AV1,
    com AAC, MP3 ou Opus — e decodifica com WebCodecs. Análise: todo o som e só os quadros-chave (reduzidos na placa
    de vídeo antes de ler). Montagem: de cada lance, decodifica a partir do quadro-chave anterior e reamostra para a
    taxa de quadros fixa. Um .mp4 solto na área de arrastar vai direto para o resumo.

## E-mail diário

- Agendador do banco (`pg_cron`) chama a função `aviso-diario` todo dia às 10:00 UTC (7h de Brasília),
  com um código secreto guardado no Vault.
- A função lê as preferências de cada usuário (tabela `preferencias`), monta o resumo e envia pelo **Resend**.
- Segredos da função (Supabase → Edge Functions → Secrets): `RESEND_API_KEY` (obrigatório) e
  `EMAIL_FROM` (opcional, ex.: `mantini.ia.br <avisos@mantini.ia.br>` depois de verificar o domínio no Resend).

## Admin (`/admin/`)

Usuários e controle de acesso, com a mesma segurança do admin do idbike:

- **3 travas no servidor** (função `admin` no Supabase), conferidas a cada chamada: login válido,
  conta na tabela `admins` (vazia = ninguém entra) e **segundo fator** (aplicativo autenticador, sessão `aal2`).
  No primeiro acesso o admin cadastra o autenticador pelo QR code.
- Sessão só na aba (sessionStorage) e saída após 30 min parado; página fora do Google, sem scripts de fora
  (CSP) e sem poder ser aberta dentro de outro site.
- Tentativa de quem não é admin: registrada e alerta por e-mail aos admins (no máximo 1 por hora).
- Funções: criar usuário (senha temporária com troca obrigatória ou link por e-mail), sistemas liberados por
  usuário (aplicado também no banco), bloquear (corta o acesso na hora), renovar senha, encerrar sessões,
  zerar autenticador, dar/tirar admin e excluir conta (apaga também os documentos).
- **Auditoria**: tudo o que o admin faz fica em `admin_log`, visível no painel.
- O link **🔐 Admin** aparece na barra só para quem é admin.

## Login

- Sem cadastro aberto: os acessos são criados no painel do Supabase (*Authentication → Users → Add user*).
- Todas as páginas de sistema carregam `assets/auth.js` com `data-protect`: sem sessão, vão para `/login/`.
- "Esqueci minha senha" envia um link por e-mail que abre `/login/` para definir uma nova senha.
- Para proteger um sistema novo, inclua no fim da página:
  ```html
  <script src="../assets/vendor/supabase-2.119.0.js"></script>
  <script src="../assets/config.js"></script>
  <script src="../assets/auth.js" data-root="../" data-protect></script>
  ```
  e um `<span id="user-slot"></span>` na barra do topo.

## Privacidade (o repositório é público)

- O repositório contém **só o código**. Os dados do in_clock ficam no navegador de quem usa; os processos e
  documentos ficam no Supabase, acessíveis só com login e só para o dono. Nada disso vai para o GitHub.
- A chave em `assets/config.js` é a chave **pública** (publishable) do Supabase, feita para ficar no navegador.
  A chave secreta (service_role) **nunca** deve entrar no repositório.
- O `.gitignore` bloqueia backups (`*backup*.json`), exportações (`.xlsx`, `.csv`, `.zip`),
  `clock_data.txt`, transcripts `.jsonl` e `.env`. Guarde material privado em `privado/` (ignorada).
- **Nunca** coloque senhas, tokens ou dados de clientes/processos no código. Se um dia um sistema
  precisar de dados online, eles vão para um banco com login (ex.: Supabase), não para o repositório.
- Se algo sensível for commitado por engano, apagar o arquivo não basta (fica no histórico):
  troque a credencial/segredo e peça ajuda para reescrever o histórico.

## Adicionar um novo sistema

1. Crie uma pasta, ex.: `meu-sistema/index.html`.
2. Reaproveite o visual: `<link rel="stylesheet" href="../assets/base.css">`
   (e `<script src="../assets/export.js"></script>` se precisar exportar planilha).
3. Adicione um cartão dentro do `<template id="tpl-ferramentas">` em `index.html` apontando para `meu-sistema/`.
   **Ícone:** todo sistema usa o emblema padrão do site (o logo original, `assets/logo-antigo.jpg`, redesenhado
   em vetor) trocando só o símbolo do meio. Desenhe o símbolo em `ferramentas/gerar_icones.py` (quadro 64×64,
   branco, até ~11 px do centro), acrescente na lista do fim e rode `python3 ferramentas/gerar_icones.py`.
   Use o arquivo gerado no cartão, no `<link rel="icon">` e na barra do topo
   (`<span class="sys-name"><img src="../assets/sistemas/meu-sistema.svg" alt="">Nome</span>`).
4. Use uma chave própria no localStorage (ex.: `mantini.meu-sistema.v1`).

## Rodar localmente

```bash
python3 -m http.server 8000
```
e abra http://localhost:8000.

## Publicação (GitHub Pages + domínio)

1. *Settings → Pages → Build and deployment*: **Deploy from a branch**, branch `main`, pasta `/ (root)`.
2. Em *Custom domain*, informe `www.mantini.ia.br` (o arquivo `CNAME` já está no repo) e marque **Enforce HTTPS**
   quando o certificado ficar pronto.
3. DNS no registro.br (zona de `mantini.ia.br`):
   - `www` → **CNAME** `mantinidev.github.io`
   - raiz (`mantini.ia.br`) → **A** `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
     (o GitHub redireciona a raiz para o `www`).

Cada push no `main` publica a nova versão em ~1 minuto.
