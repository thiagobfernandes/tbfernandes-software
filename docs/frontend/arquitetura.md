# Arquitetura do frontend

Versão 0.1 · 2026-10-27 · Complementa [decisoes-tecnicas.md](../decisoes-tecnicas.md)

## 1. Resumo

- **Next.js 16 (App Router)**, React 19, TypeScript, Tailwind CSS 4, shadcn/ui, em `tbfernandes-frontend/`.
- **Organização por feature**: páginas finas em `src/app`, código em `src/features/<feature>`.
- **Um store no cliente** (`src/lib/sample-data/store.ts`) é a fonte de dados de todas as telas. Ele funciona em dois modos:
  - `local` (padrão): simula a API com dados de exemplo salvos no localStorage;
  - `api`: carrega as 25 coleções da API do backend e envia cada mudança para ela.
- **Interface em pt-BR**, código em inglês.

## 2. Pastas

```
tbfernandes-frontend/src
├── app/
│   ├── layout.tsx              raiz: fontes, ThemeProvider, Toaster
│   └── (dashboard)/            shell com sidebar e DataGate; uma pasta por rota
├── components/
│   ├── layout/                 app-sidebar, app-header, mobile-nav, nav-links, breadcrumbs, data-gate, theme-toggle
│   ├── shared/                 peças reutilizáveis entre features
│   └── ui/                     primitivos shadcn/ui
├── features/<feature>/
│   ├── components/             telas e componentes da feature (<feature>-page.tsx é a tela)
│   ├── schemas/                schemas Zod dos formulários
│   ├── types/                  tipos de domínio (espelham o JSON da API)
│   ├── lib/                    funções puras da feature (cálculos, agrupamentos)
│   └── hooks/                  hooks da feature
├── hooks/                      hooks genéricos
└── lib/
    ├── tbfernandes-backend/                    client.ts (apiFetch + Problem Details), remote-store.ts, transfer.ts, uuid.ts, schema.d.ts
    ├── constants/navigation.ts sidebar
    ├── sample-data/            store.ts e dados de exemplo por área
    ├── dates.ts, money.ts      formatação pt-BR
    ├── today.ts                "hoje" (real no modo API, SAMPLE_TODAY no local)
    └── env.ts                  variáveis NEXT_PUBLIC_*
```

## 3. Rotas e navegação

A sidebar é uma lista plana (`lib/constants/navigation.ts`): cada área ocupa **uma linha**, que abre a primeira página dela. As outras páginas da área aparecem como **abas logo abaixo do cabeçalho** (`components/layout/section-tabs.tsx`); com abas, `--header-h` passa de 3,5 rem para 6 rem, então telas que descontam o cabeçalho continuam certas.

| Linha | Rotas (abas) | Feature |
|---|---|---|
| Visão geral | `/` | dashboard |
| Tarefas | `/tasks` (projeto e sprint), `/routines` Rotinas, `/time-tracking` Apontamentos | tasks, routines, time-tracking |
| Calendário | `/calendar` | calendar |
| Projetos | `/projects`, `/projects/view?id=`, `/companies`, `/companies/view?id=` | projects, companies |
| Estudos | `/studies`, `/learning`, `/goals`, `/goals/view?id=`, `/certifications` | studies, learning, goals |
| Finanças | Planejamento, Próximos meses, Simulador, Compromissos, Cartões, Reservas e metas, `/finance` Fluxo de caixa, Gastos, `/finance/purchases` Compras planejadas, Contas conectadas | finance |
| Notas | `/knowledge`, `/knowledge/snippets`, `/knowledge/graph`, `/methods`, `/methods/view?id=`, `/documents` Edições, `/documents/edit?id=` | knowledge, methods, documents |
| Rede | `/contacts`, `/prospecting` Prospecção | contacts, prospecting |
| Assistente | `/assistant` | assistant |
| — | `/settings` Configurações (aparência, dados, exportar/importar) | settings |
| — | `/login` Entrar (fora do layout com sidebar; só no modo API com login) | auth |

Sem login, o `DataGate` manda para `/login?next=<página atual>`; depois de entrar, o usuário volta para `next` (só caminhos internos, `safeNextPath` em `lib/routes.ts`).

Páginas de detalhe recebem o id na query string (`/projects/view?id=…`), não no caminho, para o app poder ser exportado como arquivos estáticos no build desktop. Monte os links com `lib/routes.ts` (`projectHref`, `companyHref`, `goalHref`, `methodHref`) e leia o id com `useQueryId()` dentro de um `Suspense`.

A ordem, os itens ocultos, os favoritos e a largura ficam em `components/layout/sidebar-state.ts` (`localStorage`); uma ordem salva com linhas que não existem mais é ignorada. Atalhos: `Ctrl/⌘ B` recolhe ou expande a sidebar (vira uma faixa com um ícone por área). O logo leva à visão geral. Com a sidebar aberta, a busca fica nela, logo abaixo do logo; no cabeçalho, o campo de busca só aparece com a sidebar recolhida e no celular.

Busca global: `Ctrl/⌘ K` (`features/search`), cobrindo todos os módulos. Ao criar uma rota nova, adicione-a em `navigation.ts` e, se tiver registros, em `search-index.ts`.

## 4. Dados

```
tela ──useAppData()──▶ store ──(modo api)──▶ remote-store ──apiFetch──▶ /api/v1/<coleção>
     ◀──────────────── (modo local) localStorage "tbf-sample-data-v2"
```

- **Leitura**: `useAppData()` devolve `AppData` (todas as coleções) via `useSyncExternalStore`.
- **Escrita**: `dataActions.create/update/remove(coleção, …)` ou atalhos de domínio como `workActions.setTaskStatus`. A mudança aparece na hora (otimista).
- **Modo API**: cada mudança vai para a API uma de cada vez, em ordem; a resposta substitui o registro local. Se a API recusar (ex.: RN-07), aparece um toast com o motivo e o store recarrega tudo.
- **Ids**: gerados no navegador com `uuidv7()` e aceitos pela API com `X-Client-Id` (ADR-007).
- **DataGate** (`components/layout/data-gate.tsx`): carregamento, "API fora do ar" e login no modo `session`.
- **Tipos da API**: `npm run api:types` gera `lib/api/schema.d.ts` do OpenAPI.
- **Exportar/importar** (`lib/api/transfer.ts`): JSON no formato `AppData`, importação idempotente.

Telas nunca chamam `apiFetch` diretamente para coleções; o store é o único caminho. Exceção: o assistente faz `POST /assistant/questions` no modo API.

## 5. Componentes compartilhados

| Componente | Uso |
|---|---|
| `PageContainer`, `PageHeading` | Moldura e título de cada tela |
| `MetricCard`, `metric-visuals` | Cards de número grande no estilo Luma |
| `EntityFormDialog`, `FormField` | Formulários de criar/editar descritos por configuração + Zod |
| `ConfirmDelete` | Confirmação de exclusão |
| `EmptyState`, `MissingRecord`, `PageSkeleton`, `DetailSkeleton` | Estados vazio, não encontrado e carregando |
| `PriorityBadge`, `ProgressBar`, `TagInput`, `MultiSelectList` | Peças de formulário e listas |
| `RelationTree` | Árvore de vínculos estilo grafo |
| `GraphCanvas` (`features/knowledge`) | Grafo de rede estilo Obsidian: zoom na roda e na pinça, arrastar nós, destaque ao passar o mouse, duplo clique abre o registro |
| `Markdown`, `CodeBlock` | Notas e snippets |
| `SampleDataBadge` | Selo "dados de exemplo" (some no modo API) |

## 6. Grafo de conhecimento

- `features/knowledge/lib/graph.ts` monta nós e arestas a partir do store (metas, empresas, projetos, tarefas, notas, snippets, métodos, estudos, habilidades, contatos e tags) . O layout é uma simulação de forças ao vivo com `d3-force` (`lib/force-layout.ts`): arrastar um nó puxa os vizinhos, nós que continuam no grafo mantêm a posição quando os filtros mudam, e os rótulos que se sobrepõem são omitidos. O `GraphCanvas` move os nós escrevendo os atributos do SVG direto, sem render do React a cada quadro. Em repouso, cada nó flutua alguns pixels em fase e ritmo próprios (só no desenho; a simulação não vê esse deslocamento), para o grafo não parecer uma imagem parada. A flutuação para com `prefers-reduced-motion`, no nó que está sendo arrastado e com o grafo fora da tela.
- Arestas têm `relation`: `link` (vínculo salvo), `wiki` (`[[Título]]` numa nota, ver `lib/wiki-links.ts`) e `tag` (tracejada; tags ficam desligadas por padrão).
- `/knowledge/graph?focus=<tipo>:<id>` abre o grafo focado num nó. Com foco, o painel agrupa as conexões por tipo e o grafo local mostra 1 ou 2 saltos.
- A leitura de uma nota mostra o grafo local dela (`NoteConnections`) e as notas que a mencionam.
- Tela de notas (`/knowledge`): lista em painel fixo com rolagem própria (30 por vez, "Mostrar mais"), filtro de tags recolhido com as mais usadas primeiro (`TagFilter`, `uniqueTags`) e leitura com linhas de até 72 caracteres. Um `# Título` no início do corpo igual ao título da nota não é repetido (`lib/note-text.ts`). No celular a lista e a nota se alternam: a nota abre só com `?note=` e tem o botão "Todas as notas".

## 7. Padrões de tela

- Lista com filtros + alternância Por projeto/Lista/Quadro quando o recurso tem status (tarefas; "Por projeto" agrupa a lista em seções por projeto, sem projeto por último); datas no `/calendar` (mês; semana e dia com grade de horas, onde arrastar numa área vazia abre o agendamento preenchido, hook `features/calendar/hooks/use-drag-to-select-range.ts`; rotinas entram pela `features/calendar/lib/calendar-routines.ts`: cada dia programado vira um bloco do `startTime` até `startTime + targetMinutes` (30 min sem meta), sem horário vai para o topo do dia, no mês vira um resumo "feitas/total"; blocos sobrepostos dividem a largura); timeline nos projetos.
- Quadro kanban com arrastar e soltar, inclusive por toque (`features/tasks/hooks/use-touch-drag.ts`).
- Tarefas por projeto e sprint: `/tasks` abre no seletor de projetos (`project-picker.tsx`, com abertas, progresso e sprint atual de cada um) e só mostra o quadro depois da escolha. O escopo (`features/tasks/lib/task-scope.ts`, preferência `tasks:scope`, ou `/tasks?project=<id>`) guarda o projeto e a sprint; ao trocar de projeto, abre na sprint em andamento ou na próxima planejada. `task-scope-controls.tsx` tem os seletores de projeto e de sprint ("Todas as sprints", cada sprint, "Sem sprint (backlog)") e o menu para criar, editar e excluir a sprint; em larguras estreitas eles ficam numa linha própria abaixo da barra (container query `@container/tasks`). Com uma sprint escolhida, `sprint-summary.tsx` mostra fase, datas, prazo, objetivo e progresso. Dentro de um projeto, os agrupamentos e raias por projeto e empresa saem do menu e entra "Sprint". Nova tarefa herda projeto e sprint do escopo, e trocar o projeto de uma tarefa limpa a sprint (RN-40).
- No quadro agrupado por status, cada coluna tem um fundo suave da cor do status (`tintClass` em `features/tasks/lib/task-view.ts`), contador em etiqueta e "Adicionar tarefa" no fim. O cartão mostra a descrição em 1 linha, tags como etiquetas, prazo com ícone e, com checklist, uma barra de progresso com %.
- Visão geral (`features/dashboard`): grid de 12 colunas em que todo cartão com borda tem a mesma altura em telas grandes (`--widget-row`, widgets com `height: "auto"` crescem com o conteúdo), então as linhas ficam alinhadas sem espaços vazios. O perfil padrão tem indicadores com variação semanal e mini tendência, Próximo passo e Precisa de atenção, três gráficos (`chart-widgets.tsx`: concluídas por semana, situação das tarefas, horas apontadas) e Projetos ativos com Entregas. As preferências ficam em `overview:v3`.
- Detalhe em página própria (`/projects/view?id=`) ou em `Sheet` lateral (tarefa).
- Criar/editar em `Dialog`; excluir sempre com confirmação; feedback por toast (sonner).
- Visual: veja [design/referencias.md](../design/referencias.md).

## 8. Edições (documentos da empresa)

`/documents` guarda os modelos padronizados de PDF da TB Fernandes Softwares (`features/documents`).

- **Modelos** em `lib/templates.ts`: `proposal` (proposta comercial, 3 páginas A4: capa, escopo e etapas, investimento e assinatura) e `letter` (papel timbrado, texto livre com quebra de página). Cada modelo declara os valores padrão e os campos do formulário; para criar outro, acrescente um modelo ali, o tipo em `types/` e o componente das folhas.
- **Identidade** (nome, contato, cidade, logo, foto) em `lib/company.ts`, a mesma do portfólio.
- **Visual** em `lib/document-styles.ts`: CSS de impressão próprio, com escopo `.tbdoc`, paleta preto e dourado da plataforma, cobre do portfólio como acento e tipografia Fraunces + Manrope. É a única exceção à regra de cores por token, porque o CSS vai dentro dos arquivos exportados.
- **Exportar**: “Gerar PDF” imprime um HTML autocontido num iframe oculto (escolher *Salvar como PDF*, A4, sem margens, gráficos de fundo); “Baixar HTML” salva o mesmo arquivo, com imagens embutidas, que também pode virar PDF pelo `scripts/pdf/html-to-pdf.mjs` do portfólio.
- **Dados**: os documentos ficam no `localStorage` do navegador (`tbf-documents-v1`, `lib/document-store.ts`), fora do store principal, porque a API ainda não tem a coleção. O PDF/HTML exportado é a cópia definitiva.

## Notificações no cabeçalho

`features/notifications` integra o sino em todas as páginas do shell. O hook lê até 50 avisos e o contador total pela API, recebe SSE no navegador e reconcilia a cada minuto e ao recuperar foco. No desktop, consulta a cada 15 segundos para preservar a autenticação por header. É uma exceção ao store: os avisos só existem no servidor; o modo local mostra uma explicação, sem dados fictícios. Falhas de leitura e gravação têm feedback e permitem tentar novamente.

O painel permite abrir o destino do aviso, marcar um ou todos como lidos e pedir permissão para alertas do navegador por ação explícita. Com permissão, novos avisos também geram alertas quando a aba está oculta.

Na Prospecção, a partir de `xl`, lista, conversa e acompanhamento compartilham a altura do espaço de trabalho e rolam por dentro. O cabeçalho, paginação e compositor permanecem disponíveis. Em larguras menores, os painéis se reorganizam; a conversa conserva altura limitada e rolagem própria.
