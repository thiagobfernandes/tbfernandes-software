# Requisitos do backend — TBFernandes Software

Versão 0.1 · 2026-10-26 · Status: proposta para revisão

Este documento descreve o que a API do backend precisa fazer para substituir o armazenamento simulado do frontend (`tbfernandes-frontend/src/lib/sample-data/store.ts`). Os requisitos foram levantados a partir das telas e dos tipos do frontend (`tbfernandes-frontend/src/features/*/types`). Cada requisito tem um identificador usado no código, nos testes e no [backlog](backlog.md).

Prioridade (MoSCoW): **M** = obrigatório no MVP, **S** = deveria ter, **C** = pode ter, **W** = fora do escopo agora.

## 1. Visão geral

Plataforma pessoal e profissional de gestão de um único usuário (por enquanto): empresas, projetos e tarefas; conhecimento (notas, snippets, métodos); metas; aprendizado; finanças; contatos; e um assistente que responde perguntas sobre esses dados.

### 1.1 Atores

| Ator | Descrição |
|---|---|
| Usuário (dono) | Thiago. Único usuário na v1; todas as tabelas já têm `owner_id` para permitir multiusuário. |
| Frontend web | Next.js em `tbfernandes-frontend/`, cliente HTTP da API. |
| Provedor Open Finance | Pluggy. Fornece contas e transações bancárias. |
| Provedor de IA | Planejado para o assistente; atrás de uma interface em `application`. |

### 1.2 Escopo da v1 (MVP)

Dentro: Work (empresas, projetos, tarefas), Knowledge, Goals, Learning, Finance com lançamentos manuais, Contacts, e o assistente baseado em regras (igual ao do frontend).
Fora: login multiusuário, assistente com IA, notificações, app mobile. Esses itens estão no backlog como épicos futuros.

## 2. Requisitos funcionais

### 2.1 Work — Empresas (`/companies`)

| ID | Requisito | Prio |
|---|---|---|
| RF-WRK-01 | Cadastrar empresa com nome, nome fantasia, relação (`contractor`, `client`, `partner`, `own`), status, descrição, data de início e contato principal. | M |
| RF-WRK-02 | Editar empresa, inclusive o status (`active`, `inactive`, `closed`). Excluir só empresa sem projetos (RN-01). | M |
| RF-WRK-03 | Listar empresas e ver o detalhe com seus projetos e o progresso das tarefas. | M |

### 2.2 Work — Projetos (`/projects`)

| ID | Requisito | Prio |
|---|---|---|
| RF-WRK-04 | Cadastrar projeto com nome, descrição, empresa (opcional), categoria, status, cor, datas de início e prazo, próxima entrega e meta vinculada. | M |
| RF-WRK-05 | Editar projeto e mudar o status (`planned`, `active`, `paused`, `completed`). Excluir projeto mantém as tarefas, sem projeto (RN-01). | M |
| RF-WRK-06 | Listar projetos, filtrando por empresa, e ver o detalhe com tarefas, notas e snippets vinculados. | M |

### 2.3 Work — Tarefas (`/tasks`)

| ID | Requisito | Prio |
|---|---|---|
| RF-WRK-07 | Criar tarefa com título, descrição, projeto, status, prioridade, tag, datas, critério de pronto, checklist e meta vinculada. | M |
| RF-WRK-08 | Editar tarefa. | M |
| RF-WRK-09 | Mudar o status de uma tarefa (quadro kanban com arrastar e soltar), registrando a conclusão (RN-06). | M |
| RF-WRK-10 | Excluir tarefa, com confirmação no frontend. | M |
| RF-WRK-11 | Listar tarefas filtrando por projeto, status e prazo (visões lista, quadro e linha do tempo). | M |
| RF-WRK-12 | Manter checklist itemizado da tarefa (adicionar, marcar, remover itens). | M |
| RF-WRK-13 | Painel (dashboard) com totais: tarefas abertas, atrasadas, concluídas na semana, projetos ativos. | S |

### 2.3.1 Work — Agenda (`/calendar`, visões Dia e Semana)

| ID | Requisito | Prio |
|---|---|---|
| RF-WRK-14 | Agendar um intervalo de horário (título, data, início, fim, tarefa opcional, nota), editar e excluir. Por início e fim ou por início e duração. | S |
| RF-WRK-15 | Na grade de horas, clicar e arrastar numa área vazia seleciona o intervalo (de 15 em 15 min) e abre o agendamento já preenchido com o dia, o início e o fim. | S |
| RF-WRK-22 | Ver as rotinas no calendário: na grade de horas, cada dia programado é um bloco do horário da rotina até o horário mais a meta de minutos (30 min sem meta); sem horário, fica no topo do dia; no mês, um resumo de feitas/total. Marcar e desmarcar o dia direto no calendário (nunca no futuro, RN-32). | S |
| RF-WRK-23 | Organizar as tarefas de um projeto em sprints (nome, objetivo, início e fim): o quadro só mostra tarefas depois de escolher o projeto, abre na sprint em andamento (ou na próxima planejada) e permite ver todas as sprints, uma sprint ou o backlog sem sprint, com fase, prazo e progresso da sprint escolhida. | S |
| RF-WRK-16 | Apontar em tempo real: iniciar um cronômetro dizendo no que estou trabalhando (descrição, projeto e tarefa opcionais), ver o tempo correndo e parar. Trocar de atividade para o apontamento atual e inicia o próximo no mesmo instante. | S |
| RF-WRK-17 | Lançar, editar e excluir apontamentos de períodos passados; retomar um apontamento anterior com a mesma descrição, projeto e tarefa. | S |
| RF-WRK-18 | Ver os apontamentos por dia (navegando entre os dias), com o total do dia, de hoje e da semana; o apontamento em andamento aparece no cabeçalho de todas as telas, com botão para parar. | S |
| RF-WRK-19 | Cadastrar rotinas: algo feito todo dia ou em dias da semana escolhidos, com horário e meta de tempo opcionais, data de início, projeto, tarefa e meta opcionais (a meta serve para hábitos sem projeto, como estudar ou treinar); editar, pausar, retomar e excluir. | S |
| RF-WRK-20 | Ver as rotinas programadas de cada dia (navegando entre os dias) e marcar ou desmarcar cada uma como feita; ver quantas foram feitas, a sequência de dias seguidos de cada rotina e a maior sequência. | S |
| RF-WRK-21 | Iniciar o cronômetro a partir de uma rotina: o apontamento leva a rotina, a tarefa e o projeto dela, e o tempo apontado no dia aparece na rotina contra a meta. | S |

### 2.4 Knowledge (`/knowledge`, `/methods`)

| ID | Requisito | Prio |
|---|---|---|
| RF-KNW-01 | CRUD de notas em Markdown com tags. | M |
| RF-KNW-02 | CRUD de snippets de código com linguagem, explicação, URL de origem e tags. | M |
| RF-KNW-03 | Vincular notas e snippets a projetos e tarefas (muitos para muitos). | M |
| RF-KNW-04 | Buscar notas e snippets por texto e por tag. | S |
| RF-KNW-05 | Grafo de conhecimento: nós (metas, empresas, projetos, tarefas, notas, snippets, contatos) e arestas, para a tela de grafo. A posição dos nós continua sendo calculada no navegador. | S |
| RF-KNW-06 | CRUD de métodos de trabalho com categoria, passos ordenados, exemplos e data da última revisão. | M |
| RF-KNW-07 | Links `[[Título]]` no texto das notas apontam para outra nota, snippet ou método pelo título (sem diferenciar maiúsculas). Viram links na leitura, arestas no grafo e "Mencionada em" na nota de destino. Hoje são resolvidos só no navegador. | S |

### 2.5 Goals (`/goals`)

| ID | Requisito | Prio |
|---|---|---|
| RF-GOL-01 | CRUD de metas com área, status, prioridade, estado atual, resultado desejado, critério de pronto, prazo e indicador mensurável. | M |
| RF-GOL-02 | Submetas (meta com meta-pai). | M |
| RF-GOL-03 | CRUD de marcos (milestones) de uma meta, marcando como feitos. | M |
| RF-GOL-04 | Atualizar o valor atual do indicador. | M |
| RF-GOL-05 | Mostrar o que está vinculado a uma meta: projetos, tarefas, estudos e compras. | S |
| RF-GOL-06 | Atualizar o progresso da meta quando uma tarefa vinculada é concluída (evento `TaskCompleted`, RN-22). | C |

### 2.6 Learning (`/learning`, `/certifications`)

| ID | Requisito | Prio |
|---|---|---|
| RF-LRN-01 | CRUD de estudos com status, meta, habilidades, datas e próxima atividade. | M |
| RF-LRN-02 | CRUD de materiais (vídeo, artigo, livro etc.) com status de consumo, opcionalmente ligados a um estudo. | M |
| RF-LRN-03 | CRUD de habilidades com nível autodeclarado de 1 a 5 e evidência. | M |
| RF-LRN-04 | CRUD de certificações com emissor, status, datas e URL de validação, ligadas a estudos. | M |
| RF-LRN-05 | CRUD de formação acadêmica. | M |
| RF-LRN-06 | Avisar certificações que vencem nos próximos 60 dias. | C |

### 2.7 Finance (`/finance`)

| ID | Requisito | Prio |
|---|---|---|
| RF-FIN-01 | CRUD de lançamentos (receita ou despesa), com escopo pessoal ou empresa, categoria, valor em BRL, data e recorrência. | M |
| RF-FIN-02 | Fluxo de caixa por mês: entradas, saídas e saldo, separados por escopo. | M |
| RF-FIN-03 | CRUD de metas de compra com valor estimado, reservado, economia mensal, prioridade, data desejada e status. | M |
| RF-FIN-04 | Projeção de quando a meta de compra será atingida com a economia mensal. | S |
| RF-FIN-05 | Conectar contas bancárias via Open Finance (Pluggy) e importar transações. | S (épico FIN-OF) |

### 2.8 Contacts (`/contacts`)

| ID | Requisito | Prio |
|---|---|---|
| RF-CTC-01 | CRUD de contatos com empresa (cadastrada ou só o nome), cargo, e-mail, telefone, perfil, especialidades, contexto e próximo contato. | M |
| RF-CTC-02 | Registrar interações (reunião, ligação, mensagem, evento, indicação). | M |
| RF-CTC-03 | Criar uma tarefa de follow-up a partir de uma interação. | S |
| RF-CTC-04 | Listar contatos com próximo contato vencido ou próximo. | S |

### 2.8.1 Prospecting (`/prospecting`)

| Id | Requisito | Prior. |
|---|---|---|
| RF-PRS-01 | Guardar os leads abordados pela prospecção automática (nome, cidade, WhatsApp, Instagram, Maps, classificação e status), identificados pelo id do worker (`externalId`). | M |
| RF-PRS-02 | Registrar cada mensagem enviada ou recebida (etapa, texto, horário) e manter as datas de 1º contato, última mensagem e última resposta e o status do lead. | M |
| RF-PRS-03 | Receber leads e mensagens do worker de prospecção (tb-site-factory, no computador do usuário) por uma rota pública autenticada por chave (`X-Ingest-Key`). | M |
| RF-PRS-05 | Antes de cada envio, o worker cria um pedido com o texto; o usuário envia agora ou cancela na tela, e o worker conectado por SSE (`/webhooks/prospecting/events`) recebe a decisão na hora. | M |
| RF-PRS-06 | Escrever uma mensagem para o lead no chat da tela; ela sai pelo worker assim que ele estiver conectado, sem aprovação, sem horário e fora do limite diário, e a sequência automática daquele lead para. | M |
| RF-PRS-04 | Mostrar o funil (leads, contatados, responderam, opt-out, fecharam, taxa de resposta, envios por dia e por cidade) e permitir ao usuário anotar e marcar o resultado de cada lead. | M |

### 2.9 Assistant (`/assistant`)

| ID | Requisito | Prio |
|---|---|---|
| RF-AST-01 | Responder perguntas sobre os dados (projetos, tarefas atrasadas, metas, finanças) com links para os registros usados, igual à versão por regras do frontend. Perguntas em português ou inglês. | S |
| RF-AST-02 | Responder com um modelo de IA, transformando a pergunta em uma consulta estruturada sobre os dados, usando só leitura (RN-20). | W |
| RF-AST-03 | Responder perguntas abertas com o conteúdo das notas e snippets (RAG), mostrando o trecho de cada fonte usada. Funciona sem chave (busca por palavras) e melhora com embeddings e modelo de IA. | S |

### 2.10 Transversais

| ID | Requisito | Prio |
|---|---|---|
| RF-GEN-01 | Exportar todos os dados do usuário em JSON. | S |
| RF-GEN-02 | Importar os dados salvos no navegador (localStorage `tbf-sample-data-v2`) para a API, para migrar o que já foi usado no modo simulado. | S |
| RF-GEN-03 | Configurações do usuário: nome, fuso horário, idioma. | C |

## 3. Regras de negócio

| ID | Regra | Onde |
|---|---|---|
| RN-01 | Empresa com projetos não é excluída (409); deve ser encerrada. Excluir um projeto mantém suas tarefas, sem projeto, e remove os vínculos de notas e snippets. Excluir uma empresa desvincula os contatos. Igual ao comportamento do frontend. | Work |
| RN-02 | Uma data de fim (prazo, término, validade) nunca é anterior à data de início. | Todos (`Require.dateOrder`) |
| RN-03 | A empresa do projeto precisa existir; empresa encerrada não recebe projeto ativo. | `ProjectService` |
| RN-04 | Todo dado pertence a um dono; uma requisição nunca lê nem altera dado de outro dono (retorna 404). | Todos |
| RN-05 | Referências entre módulos (ex.: `task.goal_id`) são validadas pela aplicação, não por FK. | Todos |
| RN-06 | Ao mudar para `done`, a tarefa registra `completedAt`; ao sair de `done`, o campo é limpo. | `Task` |
| RN-07 | Tarefa bloqueada não vai direto para `done`; precisa ser desbloqueada antes. | `Task` |
| RN-08 | Progresso do checklist: `0 <= done <= total`. Com itens, o progresso vem dos itens. | `Task` |
| RN-09 | Excluir uma meta exclui suas submetas e marcos. | Goals |
| RN-10 | Excluir um contato exclui suas interações. | Contacts |
| RN-11 | Código de snippet é guardado exatamente como digitado e nunca é executado. | Knowledge |
| RN-12 | Receita da empresa não é renda pessoal: o fluxo de caixa separa os escopos `personal` e `business`. | Finance |
| RN-13 | Nível de habilidade é autodeclarado (1 a 5); não é medida objetiva. | Learning |
| RN-14 | Certificação `obtained` exige data de obtenção; validade, se houver, é posterior. | Learning |
| RN-15 | Com Open Finance desligado, os lançamentos manuais funcionam normalmente. | Finance |
| RN-16 | Transação importada não é duplicada: `(owner_id, external_id)` é único. | Finance |
| RN-17 | Meta de compra `bought` exige o valor pago. | Finance |
| RN-18 | Valor reservado pode passar do estimado (sinaliza folga), mas nunca é negativo. | Finance |
| RN-19 | Uma meta não pode ser submeta dela mesma nem de uma descendente (sem ciclos). | Goals |
| RN-20 | Cada banco conectado tem um escopo, escolhido ao conectar, e tudo que ele importa entra nesse escopo. | Finance |
| RN-21 | Uma conexão bancária pertence a uma só conta. | Finance |
| RN-22 | Só transações liquidadas viram lançamento; pendentes (parcelas futuras, fatura aberta) esperam. | Finance |
| RN-20 | O assistente só lê dados; nunca cria, altera ou exclui. | Assistant |
| RN-21 | Só uma meta com indicador aceita atualização de progresso. | Goals |
| RN-23 | Um contato aponta para uma empresa cadastrada ou só para o nome de uma organização, nunca os dois. | Contacts |
| RN-24 | Uma interação gera no máximo uma tarefa de follow-up. | Contacts |
| RN-25 | Senha entre 12 e 128 caracteres, sem regras de composição; trocar a senha exige a atual. Login errado responde igual para e-mail desconhecido e senha errada. | Identity |
| RN-26 | O fim de um agendamento é depois do início, no mesmo dia. | `Appointment` |
| RN-27 | Dois agendamentos do mesmo dono não ocupam o mesmo horário (encostar, como 10:00–11:00 e 11:00–12:00, pode). | `Appointment.ensureNoOverlap` |
| RN-28 | Só um apontamento em andamento (sem fim) por dono; iniciar outro exige parar o atual (409). | `TimeEntry.ensureCanCoexistWith` + índice único parcial |
| RN-29 | O fim de um apontamento é depois do início, e nenhum dos dois fica no futuro (tolerância de 1 minuto para diferença de relógio). | `TimeEntry` |
| RN-30 | Dois apontamentos do mesmo dono não se sobrepõem; o em andamento conta até agora. Encostar pode. | `TimeEntry.ensureCanCoexistWith` |
| RN-31 | Uma rotina tem de 1 a 7 dias da semana (1 = segunda … 7 = domingo; sem dias informados = todo dia); a meta de tempo, se houver, vai de 1 a 1440 minutos; o horário é `HH:mm`. | `Routine` |
| RN-32 | Uma rotina só é marcada num dia em que está programada (ativa, a partir da data de início e num dos seus dias da semana) e nunca num dia futuro. | `Routine.isDueOn`, `RoutineCheck.create` |
| RN-33 | Uma rotina é marcada no máximo uma vez por dia (409). | `RoutineCheckService` + índice único |
| RN-34 | A rotina não gera tarefas: ela aponta para a tarefa que avança (marcar o dia não conclui a tarefa) e o projeto vem da tarefa. Um apontamento com rotina herda a tarefa e o projeto dela quando não tem os seus. Excluir a rotina apaga as marcações e mantém os apontamentos, sem a rotina; excluir a tarefa ou o projeto deixa a rotina sem vínculo. | `RoutineService`, `TimeEntryService` + FKs |
| RN-35 | Um lead que pediu para sair não recebe mais mensagens (422), e o worker nunca desfaz um opt-out nem um "fechou" marcado pelo usuário ao sincronizar de novo. | `Lead.syncFrom`, `Lead.messageRecorded` |
| RN-36 | A mesma mensagem (lead, direção e horário) é registrada uma vez só: o worker pode reenviar depois de uma falha e recebe a já gravada (200). | `LeadIngestionService.record` + índice único |
| RN-37 | Um pedido de envio sem decisão sai sozinho 1 hora depois de criado, se o worker estiver rodando; aprovado, sai na hora. O worker reserva o pedido antes de enviar, então um cancelamento que chega antes sempre vence, e cada pedido é enviado uma vez só. | `SendRequest` |
| RN-38 | A saudação automática do WhatsApp Business de uma clínica (etapa `AUTO_REPLY`) não é resposta: não marca o lead como respondido nem para os follow-ups. Uma resposta já registrada pode virar automática, e o lead é recontado. | `Lead.received`, `Lead.repliesRecounted`, `LeadMessage.reclassify` |
| RN-40 | Uma tarefa só entra numa sprint do mesmo projeto (422); sem projeto, a tarefa não tem sprint. Excluir a sprint mantém as tarefas no projeto, sem sprint; excluir o projeto apaga as sprints dele. | `TaskService.checkSprint`, `Task` + FKs |
| RN-41 | Uma sprint não muda de projeto depois de criada (422); o fim nunca vem antes do início (RN-02). A fase (planejada, em andamento, encerrada) vem das datas. | `SprintService.update`, `Sprint` |
| RN-22 | Concluir uma tarefa vinculada a uma meta ativa a meta se ela estiver planejada; se o indicador da meta é contado em `tasks`, ele soma 1. | Goals (`Goal.linkedTaskCompleted`) |

## 4. Requisitos não funcionais

### 4.1 Arquitetura e manutenibilidade

| ID | Requisito |
|---|---|
| RNF-ARQ-01 | Monólito modular: um módulo Nest por domínio; módulos só usam a API pública (`index.ts`) ou eventos uns dos outros. Verificado por teste (`src/architecture.spec.ts`). |
| RNF-ARQ-02 | Clean architecture dentro de cada módulo: `domain` em TypeScript puro, `application` com casos de uso, `infrastructure` com persistência e integrações, `protocols` com DTOs e `web` com controllers. Regra de dependência verificada por `src/architecture.spec.ts` e pelo ESLint. |
| RNF-ARQ-03 | Integrações externas (Pluggy, IA) sempre atrás de uma interface em `application`, com uma implementação desligável por configuração. |
| RNF-ARQ-04 | Esquema do banco versionado só por Flyway; Hibernate apenas valida (`ddl-auto=validate`). |
| RNF-ARQ-05 | Contrato da API em OpenAPI (springdoc), usado para gerar os tipos TypeScript do frontend. |

### 4.2 Segurança

| ID | Requisito |
|---|---|
| RNF-SEG-01 | Autenticação obrigatória antes de qualquer deploy fora da máquina local (épico IDN). Sessão por cookie HttpOnly, SameSite=Lax, porque o frontend já envia `credentials: "include"`. |
| RNF-SEG-02 | CORS liberado só para a origem do frontend (`tbf.cors.allowed-origins`). |
| RNF-SEG-03 | Toda tabela de raiz de agregado tem `owner_id`; toda consulta filtra por ele. |
| RNF-SEG-04 | Validação de entrada com Bean Validation na borda e invariantes no domínio. |
| RNF-SEG-05 | Segredos (credenciais Pluggy, banco de produção) só por variáveis de ambiente; nunca no repositório. |
| RNF-SEG-06 | Erros não expõem stack trace nem SQL; formato Problem Details. |

### 4.3 Desempenho e confiabilidade

| ID | Requisito |
|---|---|
| RNF-DES-01 | p95 abaixo de 300 ms nas listagens com até 5 000 registros por coleção, medido localmente. |
| RNF-DES-02 | Listagens com mais de 100 itens possíveis são paginadas (`page`, `size`). |
| RNF-CONF-01 | Concorrência otimista com coluna `version`; conflito retorna 409. |
| RNF-CONF-02 | Eventos entre módulos entregues só depois do commit da transação que os publicou. Desde o NestJS (ADR-009) não há registro persistente: um evento perdido num reinício não é reenviado. |
| RNF-CONF-04 | O assistente responde mesmo se o provedor de IA falhar ou estiver desligado: cai para as respostas por regras. |
| RNF-CONF-03 | Backup diário do PostgreSQL quando houver ambiente fora da máquina local. |

### 4.4 Qualidade e operação

| ID | Requisito |
|---|---|
| RNF-QLD-01 | Testes unitários para toda regra de negócio (RN-xx) no domínio. |
| RNF-QLD-02 | Testes de integração com PostgreSQL real via Testcontainers; nada de H2. |
| RNF-QLD-03 | Build e testes no CI (GitHub Actions) a cada PR. |
| RNF-OPS-01 | Health check em `/actuator/health`; mapa dos módulos em `/actuator/modulith`. |
| RNF-OPS-02 | Logs estruturados (JSON) fora do perfil `dev`. |
| RNF-OPS-03 | Ambiente local sobe com um comando (`docker compose up -d --build`; para desenvolver, `docker compose up -d postgres` e `npm run dev`). |

### 4.5 Interoperabilidade e usabilidade da API

| ID | Requisito |
|---|---|
| RNF-API-01 | REST JSON versionado em `/api/v1`. Campos em camelCase e enums em minúsculas, no mesmo formato dos tipos do frontend. |
| RNF-API-02 | Datas em ISO 8601: `date` para dias (`2026-10-23`), `instant` em UTC para momentos. |
| RNF-API-03 | Valores monetários em BRL com duas casas decimais (`numeric(14,2)`). |
| RNF-API-04 | Erros em RFC 9457 Problem Details: `errors` com erros por campo (400) e `rule` com a regra violada (422). |

## 5. Rastreabilidade

| Tela do frontend | Requisitos | Módulo |
|---|---|---|
| Dashboard | RF-WRK-13, RF-FIN-02, RF-GOL-01 | work, finance, goals |
| Companies / Company detail | RF-WRK-01..03 | work |
| Projects / Project detail | RF-WRK-04..06, RF-KNW-03 | work, knowledge |
| Tasks (escolha do projeto, sprints, lista, quadro, tabela) | RF-WRK-07..12, RF-WRK-23 | work |
| Calendar (mês, semana, dia, agendamentos, rotinas) | RF-WRK-14, RF-WRK-15, RF-WRK-22 | work |
| Apontamentos (`/time-tracking`) | RF-WRK-16, RF-WRK-17, RF-WRK-18 | work |
| Rotinas (`/routines`) | RF-WRK-19, RF-WRK-20, RF-WRK-21 | work |
| Knowledge, Snippets, Graph | RF-KNW-01..05 | knowledge |
| Methods | RF-KNW-06 | knowledge |
| Goals / Goal detail | RF-GOL-01..05 | goals |
| Learning, Certifications | RF-LRN-01..06 | learning |
| Finance (cash flow, purchases) | RF-FIN-01..04 | finance |
| Contacts | RF-CTC-01..04 | contacts |
| Prospecção (`/prospecting`) | RF-PRS-01..06 | prospecting |
| Assistant | RF-AST-01 | assistant |
| Settings | RF-GEN-01..03 | identity |

## Notificações (NTF)

| ID | Requisito |
|---|---|
| RF-NTF-01 | Consultar avisos persistidos do dono, contador de não lidos e marcar um ou todos como lidos. |
| RF-NTF-02 | Avisar sobre aprovação pendente, resposta real, pedido de não contato e falha de envio da Prospecção; saudações automáticas não geram aviso de resposta. |
| RF-NTF-03 | Lembrar tarefas abertas vencendo hoje ou atrasadas e contatos com próxima conversa vencida; verificar a cada 15 minutos e ao listar avisos. |
| RN-39 | Criar no máximo um aviso por dono e chave de deduplicação; repetir a leitura não altera o primeiro instante de leitura. |

## Planejamento financeiro (PLN)

Detalhes em [etapa 12](implementacao/etapa-12-planejamento-financeiro.md).

| ID | Requisito | Prio |
|---|---|---|
| RF-PLN-01 | Projeção mês a mês com cada conta em sua linha (vencimento, valor, certeza), receitas, despesas, sobra, sobra acumulada, reservas, dívidas e o que termina. | M |
| RF-PLN-02 | Compromissos com histórico: alterar a partir de um mês, valor de um mês só, suspender, reativar, encerrar e registrar pagamento. | M |
| RF-PLN-03 | Cartões com faturas importadas de CSV (date, title, amount) ou lançadas à mão, compras parceladas e classificação de assinaturas. | M |
| RF-PLN-04 | Reservas com aportes, retiradas e valores a receber; metas com prazo, pacote parcelado ligado e contribuição de terceiros. | M |
| RF-PLN-05 | Visão geral do mês: receber, pagar, sobrar, guardado, falta para a meta, saldo da conta, dívidas e próximo vencimento. | M |
| RF-PLN-06 | Relatório do mês: aumentos, reduções, parcelas que terminaram, risco e planejado × realizado. | S |
| RF-PLN-07 | Simulador que não grava até confirmar. | M |

| Regra | Descrição |
|---|---|
| RN-PLN-01 | Mês fechado não aceita alteração. |
| RN-PLN-02 | Dívida com total termina quando os pagamentos chegam nele; parcelas que passam do total são recusadas. |
| RN-PLN-03 | Sem juros, as parcelas somam o total; com juros, nunca menos que ele. |
| RN-PLN-04 | Todo valor é confirmado, estimado ou desconhecido. |
| RN-PLN-05 | Compra no cartão, assinatura no cartão e pagamento da fatura contam uma vez só. |
| RN-PLN-06 | Alterar a partir de um mês não reescreve os anteriores. |
| RN-PLN-07 | Reimportar um CSV não duplica transações; compras iguais legítimas continuam separadas. |
| RN-PLN-08 | Reserva não é saldo de conta; dinheiro a receber não está disponível. |
| RN-PLN-09 | Simulação nunca grava; confirmar aplica as mesmas operações. |
