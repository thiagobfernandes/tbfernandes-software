# Contrato da API

Versão 0.2 · 2026-10-26 · O contrato executável é o OpenAPI em `http://localhost:8080/v3/api-docs` (Swagger UI em `/swagger-ui.html`, desligado no perfil `prod`).

## Convenções

- Base: `/api/v1`. JSON em camelCase, enums em minúsculas (`"in_progress"`), datas ISO 8601 (`2026-10-26`), meses `YYYY-MM`.
- Ids são UUID v7. O corpo de resposta tem o mesmo formato dos tipos do frontend: `{ "id": "...", ...campos }`.
- `POST` cria e responde `201` com `Location`; `PUT` substitui os campos editáveis; `PATCH` muda uma parte (status, indicador); `DELETE` responde `204`.
- **Id escolhido pelo cliente (ADR-007)**: um `POST` pode enviar `X-Client-Id: <uuid>` para definir o id do registro criado. Se o id já existir, a resposta é 409 e nada é alterado. Sem o cabeçalho, a API gera o id.
- Campos desconhecidos no corpo são ignorados, então o frontend pode devolver o registro inteiro num `PUT`.
- **Paginação (PLT-09)**: toda lista aceita `page` (a partir de 0) e `size` (1 a 200, padrão 50). Sem `page`, a lista vem inteira. Os totais vão nos cabeçalhos `X-Total-Count`, `X-Page` e `X-Page-Size`, e o corpo continua um array.
- **Autenticação**: no modo `single-user` não há login. No modo `session`, toda rota fora de `/auth/*` exige sessão (401 sem ela), e toda escrita exige o cabeçalho `X-XSRF-TOKEN` com o valor do cookie `XSRF-TOKEN`. Ver [arquitetura](arquitetura.md#autenticação-etapa-6).
- Erros em Problem Details (RFC 9457):

| Status | Quando | Exemplo |
|---|---|---|
| 400 | campo inválido ou ausente | `{ "status": 400, "detail": "Invalid request", "errors": { "name": ["must not be blank"] } }` |
| 401 | sem sessão, ou login errado | `{ "status": 401, "detail": "E-mail or password is wrong" }` |
| 404 | registro não existe ou é de outro dono | `{ "status": 404, "detail": "Task 0192... not found" }` |
| 409 | conflito de estado ou de versão | empresa com projetos, versão desatualizada |
| 422 | regra de negócio | `{ "status": 422, "detail": "Unblock the task before completing it", "rule": "RN-07" }` |

## Identity

| Método | Rota | Uso | Item |
|---|---|---|---|
| GET | `/auth/session` | `{ mode, signedIn }`; também grava o cookie `XSRF-TOKEN` | IDN-01 |
| POST | `/auth/login` | `{ email, password }` → 204 e cookie `TBF_TOKEN` (JWT HttpOnly); 401 credenciais erradas, 429 tentativas demais | IDN-01 |
| POST | `/auth/logout` | apaga o cookie `TBF_TOKEN` | IDN-01 |
| GET / PUT | `/me` | perfil: nome, e-mail, idioma, fuso | IDN-02 |
| PUT | `/me/password` | `{ current, next }` (RN-25) | IDN-03 |

## Work

| Método | Rota | Uso | Item |
|---|---|---|---|
| GET / POST | `/companies` | lista, cria | WRK-01 |
| GET / PUT / DELETE | `/companies/{id}` | detalhe, edita, exclui (409 se tiver projetos, RN-01) | WRK-01, WRK-11 |
| GET | `/projects?companyId=` | lista, filtro por empresa | WRK-02 |
| POST | `/projects` | cria | WRK-02 |
| GET / PUT / DELETE | `/projects/{id}` | detalhe, edita, exclui (as tarefas ficam sem projeto) | WRK-02, WRK-11 |
| GET | `/tasks?projectId=&sprintId=&status=&dueFrom=&dueTo=&overdue=` | lista com filtros combináveis; a tarefa tem `sprintId` (422 RN-40 se a sprint for de outro projeto) | WRK-03, WRK-06, WRK-17 |
| POST | `/tasks` | cria | WRK-03 |
| GET / PUT / DELETE | `/tasks/{id}` | detalhe, edita, exclui | WRK-03 |
| PATCH | `/tasks/{id}/status` | `{ status }`, usado pelo quadro (RN-06, RN-07) | WRK-04 |
| GET / POST | `/sprints?projectId=` | lista (por início), cria `{ projectId, name, goal?, startDate, endDate }`; a resposta traz `phase` (`planned`, `active`, `closed`) pelas datas (422 RN-02, 404 projeto) | WRK-17 |
| GET / PUT / DELETE | `/sprints/{id}` | detalhe, edita (422 RN-41 ao trocar o projeto), exclui deixando as tarefas sem sprint | WRK-17 |
| GET | `/dashboard/summary` | contadores do painel | WRK-07 |
| GET / POST | `/appointments` | lista (por data e início), cria `{ title, date, startTime, endTime, taskId?, note? }`; horários `HH:mm:ss` (422 com RN-26 ou RN-27) | WRK-12 |
| GET / PUT / DELETE | `/appointments/{id}` | detalhe, edita, exclui | WRK-12 |
| GET / POST | `/time-entries` | lista (mais recentes primeiro), cria `{ description, startedAt, endedAt?, projectId?, taskId?, routineId?, note? }`; instantes ISO 8601; sem `endedAt` = em andamento; com `taskId`, o projeto vem da tarefa; resposta com `durationSeconds` (409 RN-28, 422 RN-29/RN-30, 404 projeto ou tarefa) | WRK-13 |
| GET / PUT / DELETE | `/time-entries/{id}` | detalhe, edita (parar = PUT com `endedAt`), exclui | WRK-13 |
| GET / POST | `/routines` | lista (ativas primeiro, por horário e título), cria `{ title, startDate, weekdays?, startTime?, targetMinutes?, projectId?, taskId?, goalId?, description?, active? }`; `goalId` liga a rotina a uma meta, com ou sem projeto; `weekdays` ISO (1 = segunda … 7 = domingo), ausente = todo dia; com `taskId`, o projeto vem da tarefa (400 dias vazios, 422 RN-31, 404 projeto ou tarefa) | WRK-14, WRK-15 |
| GET / PUT / DELETE | `/routines/{id}` | detalhe, edita (pausar = PUT com `active: false`), exclui junto com as marcações; os apontamentos ficam sem a rotina | WRK-14 |
| GET / POST | `/routine-checks` | lista (dia mais recente primeiro; filtros `routineId`, `from`, `to`), marca a rotina como feita `{ routineId, date, note? }` (422 RN-32, 409 RN-33, 404 rotina) | WRK-14 |
| GET / PUT / DELETE | `/routine-checks/{id}` | detalhe, edita só a nota, desmarca o dia | WRK-14 |

## Knowledge

| Método | Rota | Uso | Item |
|---|---|---|---|
| GET | `/notes?q=&tag=` | lista e busca | KNW-01, KNW-04 |
| POST | `/notes` | cria (`projectIds` e `taskIds` validados) | KNW-01, KNW-03 |
| GET / PUT / DELETE | `/notes/{id}` | detalhe, edita, exclui | KNW-01 |
| GET | `/snippets?q=&language=&tag=` | lista e busca | KNW-02, KNW-04 |
| POST | `/snippets` | cria (código guardado como enviado, RN-11) | KNW-02 |
| GET / PUT / DELETE | `/snippets/{id}` | detalhe, edita, exclui | KNW-02 |
| GET / POST | `/methods` | lista, cria | KNW-07 |
| GET / PUT / DELETE | `/methods/{id}` | detalhe, edita, exclui | KNW-07 |
| GET | `/graph` | nós e arestas do grafo (servido pelo módulo assistant, ver abaixo) | KNW-05 |

## Goals

| Método | Rota | Uso | Item |
|---|---|---|---|
| GET / POST | `/goals` | lista, cria (submeta por `parentId`, sem ciclo, RN-19) | GOL-01, GOL-02 |
| GET / PUT / DELETE | `/goals/{id}` | detalhe, edita, exclui com submetas e marcos (RN-09) | GOL-01 |
| PATCH | `/goals/{id}/indicator` | `{ current }` (RN-21) | GOL-01 |
| GET | `/goals/{id}/links` | projetos, tarefas, estudos e compras ligados à meta | GOL-04 |
| GET | `/milestones?goalId=` | lista | GOL-03 |
| POST | `/milestones` | cria | GOL-03 |
| PUT / DELETE | `/milestones/{id}` | edita, exclui | GOL-03 |

## Learning

| Método | Rota | Uso | Item |
|---|---|---|---|
| GET / POST | `/studies` | lista, cria | LRN-01 |
| GET / PUT / DELETE | `/studies/{id}` | detalhe, edita, exclui | LRN-01 |
| GET | `/materials?studyId=` | lista | LRN-02 |
| POST | `/materials` | cria | LRN-02 |
| GET / PUT / DELETE | `/materials/{id}` | detalhe, edita, exclui | LRN-02 |
| GET / POST | `/skills` | lista, cria (nível de 1 a 5, RN-13) | LRN-03 |
| GET / PUT / DELETE | `/skills/{id}` | detalhe, edita, exclui | LRN-03 |
| GET | `/certifications?expiringWithinDays=` | lista; com o filtro, só as que vencem na janela | LRN-04, LRN-06 |
| POST | `/certifications` | cria (RN-14) | LRN-04 |
| GET / PUT / DELETE | `/certifications/{id}` | detalhe, edita, exclui | LRN-04 |
| GET / POST | `/educations` | lista, cria | LRN-05 |
| GET / PUT / DELETE | `/educations/{id}` | detalhe, edita, exclui | LRN-05 |

## Finance

| Método | Rota | Uso | Item |
|---|---|---|---|
| GET | `/finance/entries?month=&scope=` | lançamentos do mês, por escopo `personal` ou `business` | FIN-01 |
| POST | `/finance/entries` | cria | FIN-01 |
| GET / PUT / DELETE | `/finance/entries/{id}` | detalhe, edita, exclui | FIN-01 |
| GET | `/finance/cash-flow?month=&months=6&scope=` | totais do mês, por categoria, e série dos últimos meses (RN-12) | FIN-02 |
| GET / POST | `/finance/purchases` | metas de compra (RN-17, RN-18) | FIN-03 |
| GET / PUT / DELETE | `/finance/purchases/{id}` | detalhe, edita, exclui | FIN-03 |
| GET | `/finance/purchases/{id}/projection` | quanto falta e quando a compra cabe no orçamento | FIN-04 |

Open Finance (épico FIN-OF):

| Método | Rota | O que faz | Item |
|---|---|---|---|
| GET | `/finance/connections/availability` | `{enabled}`: se a integração está ligada (RN-15) | FIN-OF-03 |
| GET | `/finance/connections` | conexões com status, última sincronização e contas | FIN-OF-08 |
| POST | `/finance/connections/token` | `{scope}` → token do widget | FIN-OF-03 |
| POST | `/finance/connections` | `{itemId, scope}` → registra a conexão, idempotente, e agenda a sincronização | FIN-OF-04 |
| POST | `/finance/connections/{id}/token` | token para entrar de novo, com o `itemId` | FIN-OF-08 |
| POST | `/finance/connections/{id}/sync` | sincroniza agora → `{imported, connection}`. Falha da Pluggy vem em `connection.lastError` | FIN-OF-05 |
| DELETE | `/finance/connections/{id}` | desconecta na Pluggy e aqui; os lançamentos ficam | FIN-OF-08 |
| POST | `/webhooks/pluggy` | público, autenticado por `X-Webhook-Secret`; trata `item/updated`, `item/error`, `item/deleted` e `transactions/deleted` | FIN-OF-06 |

Falha ao falar com a Pluggy responde 502.

## Contacts

| Método | Rota | Uso | Item |
|---|---|---|---|
| GET | `/contacts?dueWithinDays=` | lista; com o filtro, só quem tem próximo contato na janela | CTC-01, CTC-04 |
| POST | `/contacts` | cria (`companyId` ou `companyName`, nunca os dois, RN-23) | CTC-01 |
| GET / PUT / DELETE | `/contacts/{id}` | detalhe, edita, exclui junto com as interações | CTC-01 |
| GET | `/interactions?contactId=` | lista | CTC-02 |
| POST | `/interactions` | cria | CTC-02 |
| PUT / DELETE | `/interactions/{id}` | edita, exclui | CTC-02 |
| POST | `/interactions/{id}/follow-up` | `{ dueDate }` → cria a tarefa de follow-up, uma vez só (RN-24) | CTC-03 |

## Prospecting

| Método | Rota | Uso | Item |
|---|---|---|---|
| GET | `/prospecting/leads?status=` | lista, contato mais recente primeiro | PRS-01 |
| GET / DELETE | `/prospecting/leads/{id}` | detalhe; exclui junto com as mensagens | PRS-01 |
| PUT | `/prospecting/leads/{id}` | `{ status, notes }`: revisão do usuário | PRS-02 |
| GET | `/prospecting/messages?leadId=` | mensagens, mais recente primeiro | PRS-01 |
| GET | `/prospecting/summary` | funil, por status, classificação, cidade e envios por dia (30 dias) | PRS-04 |
| PUT | `/webhooks/prospecting/leads/{externalId}` | público, `X-Ingest-Key`; cria ou atualiza pelo id do worker (RN-35) | PRS-03 |
| POST | `/webhooks/prospecting/leads/{externalId}/messages` | público, `X-Ingest-Key`; `{ direction, stage, body, sentAt }` → 201, ou 200 se já registrada (RN-36) | PRS-03 |
| PUT | `/webhooks/prospecting/leads/{externalId}/messages` | `X-Ingest-Key`; `{ sentAt, stage: "auto_reply" \| "reply" }` reclassifica uma mensagem recebida e reconta o lead (RN-38) | PRS-07 |
| GET | `/webhooks/prospecting/summary` | público, `X-Ingest-Key`; o mesmo resumo, para a dashboard | PRS-04 |

| GET | `/prospecting/send-requests?status=` | pedidos de envio, mais recente primeiro | PRS-05 |
| POST | `/prospecting/send-requests` | `{ leadId, body }`: mensagem escrita no chat, já aprovada; 422 se o lead pediu para sair (RN-35) | PRS-06 |
| PUT | `/prospecting/send-requests/{id}` | `{ status: "approved" }` envia agora; `{ status: "cancelled" }` nunca envia (RN-37) | PRS-05 |
| GET | `/prospecting/worker` | `{ connected, lastSeenAt }`: se o worker está com o SSE aberto | PRS-05 |
| GET | `/webhooks/prospecting/events` | `X-Ingest-Key`; Server-Sent Events `send` e `cancel` com `{ requestId }`, `ping` a cada 25 s | PRS-05 |
| POST | `/webhooks/prospecting/leads/{externalId}/send-requests` | `X-Ingest-Key`; `{ stage, body }` cria o pedido, ou devolve o último do lead e etapa se não falhou | PRS-05 |
| GET | `/webhooks/prospecting/send-requests/ready` | `X-Ingest-Key`; aprovados ou sem decisão há 1 hora | PRS-05 |
| POST | `/webhooks/prospecting/send-requests/{id}/claim` | `X-Ingest-Key`; reserva antes de enviar (422 se não está liberado ou foi cancelado) | PRS-05 |
| POST | `/webhooks/prospecting/send-requests/{id}/result` | `X-Ingest-Key`; `{ sent, error }` | PRS-05 |

Sem `PROSPECTING_INGEST_KEY` (mínimo 32 caracteres), toda chamada do worker recebe 401. Os dados vão para o dono `TBF_AUTH_OWNER_ID`.

## Assistant

| Método | Rota | Uso | Item |
|---|---|---|---|
| POST | `/assistant/questions` | `{ question }` (até 500 caracteres) → resposta com referências | AST-01 a AST-04 |
| GET | `/graph` | `{ nodes: [{ id, kind, label, href }], edges: [{ source, target }] }` | KNW-05 |

Exemplo de resposta do assistente. O formato é o de `tbfernandes-frontend/src/features/assistant/lib/answer.ts`, mais o campo `source`:

```json
{
  "text": "You have 1 overdue task:\n- **Fix invoice totals**, overdue 2d (blocked)\n\nStart with blocked items: they usually need a message, not work.",
  "references": [{ "kind": "Task", "label": "Fix invoice totals", "href": "/tasks?q=Fix%20invoice%20totals" }],
  "source": "rules"
}
```

`source` vale `rules` enquanto nenhum modelo de IA estiver configurado (`TBF_ASSISTANT_MODEL=none`) ou quando as regras responderam. Com um modelo, vale `query` quando o texto veio da execução da consulta e `model` quando o modelo o reescreveu. Nos dois casos, o campo `query` traz a consulta usada (`subject`, `aggregate`, `text`, `statuses`, `priorities`, `openOnly`, `project`, `company`, `dueFrom`, `dueTo`, `month`, `sort`, `limit`) e as referências vêm da execução. Com as regras, `query` é `null`.

Perguntas abertas que nem a consulta nem as regras respondem buscam nas notas e snippets (AST-04, [etapa 11](implementacao/etapa-11-rag.md)). Nesse caso `source` vale `rag` quando o modelo escreveu a resposta a partir dos trechos, citando as fontes como `[1]`, `[2]` na ordem de `references`, e `search` quando não há modelo e a resposta só aponta os trechos. As referências trazem `excerpt`, o trecho usado (texto simples, até 280 caracteres); nas outras respostas `excerpt` é `null`.

```json
{
  "text": "Instale o Docker Engine dentro do Ubuntu e ative o systemd [1]. Para subir tudo, use `docker compose up -d` [2].",
  "references": [
    { "kind": "Nota", "label": "Docker no WSL", "href": "/knowledge?note=0192...", "excerpt": "Instale o Docker Engine dentro do Ubuntu..." },
    { "kind": "Snippet", "label": "compose up", "href": "/knowledge/snippets", "excerpt": "Sobe banco, backend e frontend em segundo plano." }
  ],
  "source": "rag",
  "query": null
}
```

## Exemplo de tarefa

Mesmo formato de `tbfernandes-frontend/src/features/tasks/types/task.ts`:

```json
{
  "id": "0192f1a2-...",
  "title": "Investigate telemetry ingestion alert",
  "projectId": "9cc39cfc-...",
  "sprintId": "0193a0b1-...",
  "status": "in_progress",
  "priority": "urgent",
  "tag": "Backend",
  "startDate": "2026-10-22",
  "dueDate": "2026-10-23",
  "checklist": { "done": 2, "total": 5 },
  "checklistItems": [],
  "goalId": null,
  "completedAt": null
}
```

## Ainda não existe na API

| Rota | Motivo | Item |
|---|---|---|
| exportar e importar JSON | fica no frontend, que já tem o formato `AppData` e lê e grava pela API | IDN-04, IDN-05 |
| Open Finance | feito | FIN-OF-* |


### Atualização da Prospecção em tempo real

`GET /api/v1/prospecting/events` usa SSE com a autenticação normal da tela e filtra os avisos pelo dono da sessão. Envia `changed` ao conectar e depois de cada escrita concluída nas rotas de leads, mensagens e pedidos, incluindo webhooks. `ping` a cada 25 segundos mantém a conexão aberta. A assinatura da tela não altera a presença do worker de WhatsApp. O canal fica na memória do processo, como o canal do worker; pressupõe uma instância do backend.

O cliente recarrega somente leads, mensagens e pedidos pelo store, preservando as demais coleções e aguardando escritas locais pendentes. Reconexão SSE dispara nova leitura; uma consulta a cada 30 segundos recupera avisos perdidos. No desktop, que exige cabeçalho de autenticação incompatível com EventSource, a consulta ocorre a cada 3 segundos.

## Notificações

Todos os endpoints usam o dono autenticado, em `/api/v1/notifications`.

| Método | Caminho | Resposta |
|---|---|---|
| GET | `/notifications?unread=true` | Até 50 avisos, mais recentes primeiro; sem filtro inclui lidos |
| GET | `/notifications/summary` | `{ unread: number }`, incluindo avisos fora dos 50 recentes |
| GET | `/notifications/events` | SSE `notification` com o aviso e `ping` a cada 25 segundos |
| PUT | `/notifications/:id/read` | Aviso atualizado; leitura idempotente |
| POST | `/notifications/read-all` | 204; marca todos os avisos do dono como lidos |

Aviso: `id`, `kind` em minúsculas, `title`, `body`, `href`, `createdAt`, `readAt`. `body`, `href` e `readAt` podem ser nulos. A listagem verifica lembretes de tarefas e contatos antes de consultar os avisos.

## Planejamento financeiro

Valores em reais no JSON; enums em minúsculas. Regras e detalhes em [etapa 12](implementacao/etapa-12-planejamento-financeiro.md).

| Método e rota | O que faz |
|---|---|
| `GET /finance/planning/projection?from=AAAA-MM&months=13` | Projeção mês a mês |
| `GET /finance/planning/overview?month=` | Visão geral do mês, metas e próximo vencimento |
| `GET /finance/planning/report?month=` | Relatório do mês (guarda o plano do mês na primeira vez que ele é aberto) |
| `POST /finance/planning/simulate` | `{from, months, operations[]}` → `{base, simulated}`; não grava |
| `POST /finance/planning/scenario/apply` | `{operations[]}` → 204; aplica e grava |
| `GET/PUT /finance/planning/settings` | Margem, saldo da conta e faixas de salário |
| `POST /finance/planning/months/close` e `/reopen` | `{month}` |
| `GET/POST /finance/commitments`, `GET/PUT/DELETE /finance/commitments/{id}` | Compromissos |
| `POST /finance/commitments/{id}/changes` | Alteração a partir de um mês |
| `PUT/DELETE /finance/commitments/{id}/months/{AAAA-MM}` | Valor de um mês só |
| `PUT/DELETE /finance/commitments/{id}/payments/{AAAA-MM}` | Pagamento ou recebimento |
| `GET/POST /finance/cards`, `GET/PUT/DELETE /finance/cards/{id}` | Cartões |
| `POST /finance/cards/{id}/imports` | `{dueDate, csv}` → importados, já existentes, total |
| `PUT/DELETE /finance/cards/{id}/statements/{AAAA-MM}` | Fatura à mão |
| `PUT/DELETE /finance/cards/{id}/statements/{AAAA-MM}/payment` | Pagamento da fatura |
| `POST /finance/cards/{id}/purchases`, `PUT/DELETE …/purchases/{purchaseId}` | Compras parceladas |
| `PUT /finance/cards/{id}/transactions/{transactionId}/classification` | `{commitmentId}`: marca como assinatura |
| `GET/POST /finance/reserves`, `GET/PUT/DELETE /finance/reserves/{id}` | Reservas e metas |
| `POST /finance/reserves/{id}/movements`, `PUT/DELETE …/movements/{movementId}` | Movimentações |

Operações do simulador (`type`): `set_month_amount`, `change_from`, `end_commitment`, `add_one_off`, `prepay_debt`, `add_purchase`, `change_purchase`, `reserve_deposit`, `set_contribution`.
