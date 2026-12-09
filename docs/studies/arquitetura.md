# Estudos no TB Fernandes Software

## Acesso e primeira importação

No software conectado à API, abra **Estudos → Importar curso de Matemática**. A mesma tela oferece **Atualizar catálogo** após a importação. A migração V23 cria as tabelas quando o backend inicia. A carga é explícita e usa o manifesto editorial distribuído com a API. O modo demonstrativo informa que o banco é necessário.

O catálogo possui 16 unidades, 17 aulas, 17 leituras e 17 atividades de prática ou avaliação. A primeira unidade trabalha adição e subtração com dois exemplos resolvidos, prática numérica, verificação por múltipla escolha, vídeo público em português e prática complementar. As unidades seguintes são introdutórias. A sequência autoral segue até limites, derivadas e integrais. A duração fica ausente quando a fonte não a informa.

## Integração

A rota estática `/studies` pertence ao grupo de crescimento, usa a sidebar, a busca global e o layout compartilhados. `?course=<uuid>&lesson=<uuid>` preserva os links no desktop Tauri. A tela usa PageContainer, PageHeading, MetricCard, ProgressBar e os controles de formulário do projeto. Os tokens de cor, tipografia Geist, raio, foco, espaçamento e temas vêm do frontend existente. A aula ocupa a largura do workspace e a altura abaixo do cabeçalho global. A sidebar global inicia compacta e recupera a preferência anterior ao sair. A árvore do curso abre com 260 px em telas largas, permite busca e pode ser redimensionada pela divisória com o ponteiro ou com as setas do teclado. O caderno abre ao lado da aula quando o workspace tem pelo menos 960 px. Seu editor Markdown e o Tutor IA usam abas próprias. A grade da aula limita o scroll à árvore, ao recurso selecionado e ao caderno. O cabeçalho da aula e os comandos de navegação ocupam linhas separadas. Em telas estreitas, o aluno alterna entre conteúdo, árvore e caderno. As abas seguem a ordem dos recursos no catálogo, e o modo de foco recolhe os painéis laterais.

O catálogo e a atividade vivem no módulo NestJS `learning`, no mesmo PostgreSQL dos planos de estudo. As rotas antigas de planos e materiais continuam disponíveis. O cliente usa apiFetch, a sessão e a proteção CSRF existentes. O catálogo editorial é comum aos usuários. Leituras e gravações de progresso, sessões, vídeo, tentativas, revisões e logs de importação utilizam o dono da requisição.

| Entidade | Representação |
|---|---|
| Curso, unidade, tópico, aula e recurso | Nó em learning.course_content, com UUID, tipo, chave estável por provedor, pai, ordem e metadados. |
| Exercício e avaliação | Recursos com enunciado, gabarito, dica e explicação. O catálogo enviado ao cliente omite gabarito e explicação. A correção é feita no servidor. |
| Progresso e sessão | lesson_progress guarda a conclusão manual e o último acesso. study_session guarda segundos visíveis acumulados por sessão. |
| Reprodução | video_progress guarda posição e tempo reproduzido por sessão e recurso. A sequência do checkpoint impede regressão por reenvio dentro de uma sessão. |
| Tentativa e revisão | exercise_attempt persiste resposta, acerto, data e segundos de resolução. A última tentativa incorreta de cada recurso entra em revisões até o próximo acerto. |
| Anotação e histórico de dúvidas | Notas nativas da base de conhecimento, vinculadas ao contexto da aula. Anotações de vídeo incluem minuto e link temporal, e dúvidas podem incluir a resposta do assistente existente. |
| Importação | content_import_job registra dono, fonte, quantidade processada, falhas e data. Logs estruturados registram o curso que falhou. |

A árvore usa a mesma tabela para permitir novos catálogos sem criar tabelas por fornecedor. O importador valida a ordem dos pais e os pré-requisitos. A interface apresenta os pré-requisitos como orientação. As questões usam resposta numérica decimal ou seleção única. O leitor de fórmulas converte o subconjunto LaTeX do catálogo (aritmética, expoentes, frações e raízes) em MathML nativo.

## Pipeline e fontes

ContentProvider fornece coleções normalizadas e verifica a origem de cada item. MathProvider lê o JSON editorial versionado. O manifesto contém os textos e questões próprios, os títulos editoriais e as referências externas verificadas. A importação valida antes de gravar. Cada curso é uma transação, com UPSERT por provedor e chave. Uma repetição conserva UUID, data da primeira importação e atividade. A data de atualização só muda quando o conteúdo muda. Um curso inválido é revertido e a execução continua com a coleção seguinte. Para editar um item já publicado, preserve sua chave. A retirada de um item do manifesto preserva a linha e seu histórico.

Para um catálogo Kolibri autorizado ou outra fonte aberta, implemente discover e validateSource, normalize para CatalogItem e registre o provider no módulo. O renderizador de YouTube utiliza o mecanismo oficial de embed para recursos de vídeo com identificação editorial aprovada. O player fornece reprodução, pausa e velocidades disponíveis. O navegador envia a posição e tempo reproduzido ao backend. A aula termina por ação explícita do usuário. [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference)

| Método e rota sob /api/v1/course-library | Função |
|---|---|
| GET / | Conteúdo, progresso pessoal, métricas e revisões |
| POST /imports | Validar e aplicar o manifesto |
| PUT /lessons/:id | Registrar acesso, tempo acumulado de sessão e conclusão |
| PUT /videos/:id | Salvar checkpoint por sessão e posição de retomada |
| POST /exercises/:id/attempts | Corrigir e registrar tentativa identificada pelo cliente |

Notas usam o store de conhecimento. A pergunta ao tutor usa o endpoint existente de perguntas do assistente e a configuração vigente do modelo. Tarefas, calendário e rotinas continuam nos módulos próprios. Uma futura programação de revisões pode usar o recurso e a data da tentativa para emitir um lembrete. Os IDs de aula e recurso também podem referenciar flashcards futuros.

## Validação inicial do catálogo editorial

Os testes do catálogo verificam a hierarquia, a sequência leitura/prática, a origem revisada e a correção numérica e de alternativas. O teste HTTP usa o PostgreSQL real da suíte e verifica idempotência, conclusão, retomada e reenvio de tentativa.

A inspeção pública confirmou a estrutura pedagógica e uma videoaula. O perfil, o painel de rede e a sessão autenticada não puderam ser observados. O navegador MCP ficou sem servidor gráfico, e os navegadores locais headless não iniciaram nesta sessão. As capturas de referência estão em docs/design/img. Capturas finais, reprodução real, responsividade e persistência após recarregar ainda precisam de validação integrada. A suíte e2e requer Docker ou PostgreSQL de teste. A revisão atual não contém sincronização com a conta Khan Academy, avaliador simbólico geral, gráficos interativos ou repetição espaçada automática.

Na validação inicial do catálogo, lint e TypeScript passaram no frontend. A árvore de trabalho continha alterações prévias em assistant e goals, incluindo um erro de sintaxe em knowledge-document.ts. Uma cópia isolada da revisão Git com o módulo aplicado compilou o backend. Na suíte geral dessa cópia, a verificação de backup desktop falhou ao iniciar unzip (EPERM). O build normal do frontend esbarrou no acesso às fontes externas. A tentativa isolada com as fontes Geist já presentes no projeto encontrou o bloqueio de abertura de porta do Turbopack. A captura de referência da visão geral mostra uma paleta antiga; o CSS e os componentes atuais fornecem a paleta preta e dourada usada na implementação.

### Materiais de estudo

A biblioteca em `/studies?tab=materials` usa a API autenticada `/api/v1/study-materials`. A migration V24 guarda o original e as prévias no PostgreSQL, incluídos no backup por `pg_dump`. Cada material pertence ao usuário e pode ter disciplina, assunto, tags e curso. O leitor abre a última página salva. Um link com `material` e `page` abre diretamente a página indicada.

As referências usam a chave de `knowledge.note` e o par material/página. Página nula representa o material inteiro. Desvincular remove somente a referência. A base de conhecimento consulta os mesmos vínculos para mostrar o caminho de volta.

A imagem da API inclui LibreOffice Impress para converter PPTX e Poppler para renderizar páginas. Ao executar a API fora do contêiner, os executáveis `soffice`, `pdfinfo` e `pdftoppm` precisam estar no PATH para importar esses formatos. A importação aceita arquivos de até 9 MiB e documentos de até 200 páginas. O leitor usa prévias estáticas, e o download conserva o original com seu conteúdo e recursos de apresentação. A biblioteca mostra cartões com a miniatura da primeira página; a aba Apresentações lista só PPTX e slides. O modo apresentação abre em tela cheia: clique, espaço ou setas avançam, e a barra de controle aparece ao passar o mouse.

Os estilos do leitor e do workspace de aula ficam em CSS Modules. A regra do Tailwind em `next.config.ts` exclui os arquivos `*.module.css`; sem essa exclusão as classes perdem o escopo, os componentes recebem `className` vazio e o leitor perde o layout em colunas.

## Workspace pessoal

Em **Estudos → Cursos**, o usuário cria um curso, abre seu título e usa **Organizar conteúdo do curso** para montar a sequência. A listagem permite buscar, arquivar, restaurar e retomar aulas. O catálogo editorial continua compartilhado. A autoria pessoal, as associações, o arquivamento e as atividades são filtrados pelo usuário da sessão. A importação editorial continua usando as chaves estáveis do provedor.

A migração V25 amplia a árvore da V23 com o proprietário e a referência opcional a um material da V24. Preserva os IDs dos nós existentes. Curso, unidade, tópico e aula compartilham a árvore. A ordem é explícita entre irmãos. O arquivamento tem uma linha por usuário e curso. As tabelas de atividade continuam sendo a fonte para conclusão, histórico e posição de vídeo.

O leitor de apresentações e o workspace de aula usam a navegação global compacta, divisórias operáveis com teclado e ponteiro e larguras guardadas no navegador. Aulas usam renderizadores de leitura Markdown, vídeo, exercício e material complementar. PDFs e apresentações vinculados abrem no mesmo leitor usado para documentos independentes. A seção **Histórico e progresso** permite voltar à aula pela última atividade.

### Contratos da API

Os caminhos a seguir usam o prefixo autenticado `/api/v1`.

| Operação | Contrato |
|---|---|
| Criar ou editar um nó pessoal | `PUT /course-library/content/:id` recebe tipo, pai, título, descrição e ordem. Um exercício numérico recebe o gabarito. Um vídeo aceita uma URL. Um material complementar aceita uma URL ou o UUID do arquivo. O tipo e o pai de um nó existente são preservados. |
| Arquivar ou restaurar | `PUT /course-library/courses/:id/archive` recebe `archived` booleano. |
| Ler e alterar vínculos do curso | `GET /course-library/content/:id/links` lista referências. `PUT` e `DELETE` em `/course-library/content/:id/links/:note` vinculam e desvinculam uma nota existente. |
| Recuperar referências de uma nota | `GET /study-materials/notes/:id` inclui materiais, páginas e nós do curso acessíveis ao usuário. |
| Editar um material | `PUT /study-materials/:id` recebe título, descrição, disciplina, assunto, tags e curso (UUID ou `null`). Substitui a antiga `PUT /study-materials/:id/organization`. |
| Excluir um material | `DELETE /study-materials/:id` apaga o original, as prévias, as miniaturas e os vínculos com notas. As notas continuam em Conhecimento. |
| Carregar uma miniatura | `GET /study-materials/:id/pages/:page?thumbnail=1` serve a miniatura ou a prévia existente para documentos antigos. A página selecionada usa o mesmo endpoint sem o parâmetro. |

O texto, o título, as tags, os vínculos com projetos e tarefas e os links wiki pertencem a Conhecimento. Estudos reutiliza seu formulário e o campo Markdown. O editor contextual envia alterações pelo store da aplicação após 650 ms de pausa e também ao sair do campo ou do painel. O texto pendente acompanha o UUID da nota. Uma falha mantém o rascunho em memória para nova tentativa durante a sessão. A V25 estende o vínculo já usado para materiais com uma FK para a árvore de cursos e uma restrição de exclusividade entre os alvos. As tags de aula reconhecidas nas notas antigas geram vínculos durante a migração.

### Validação e limites operacionais

A API processa PDF com Poppler e converte PPTX com LibreOffice. O formulário conserva o mesmo X-Client-Id ao repetir o envio. O backend recupera o material do proprietário quando esse identificador já foi gravado. A renderização ocorre antes da transação que grava original, páginas e miniaturas. Os limites atuais são 9 MiB e 200 páginas. Novas importações de documentos geram JPEGs de até 1600 px e miniaturas de até 224 px, proporcionais. O navegador busca as miniaturas próximas da região visível. A conversão preserva as páginas estáticas e o original disponível para download.

A verificação desta revisão incluiu typecheck do frontend e backend, lint do frontend e de Learning, build NestJS, testes de domínio e arquitetura e conversão de PDF local. O roteiro em `tbfernandes-frontend/scripts/check-study-workspace.mjs` inspeciona a aula em 1366×768, 1920×1080 e celular. A variável opcional `STUDY_TEST_PDF` indica um PDF de pelo menos duas páginas para exercitar a importação e o leitor em uma instância local descartável.

O ambiente desta revisão impediu iniciar o navegador e o PostgreSQL de testes. A inspeção visual, a execução das migrations em banco real, a prova e2e de isolamento e a conversão local de PPTX continuam pendentes. O build padrão do Next depende das fontes Geist do Google. Para bibliotecas maiores, medir o tempo de carregamento do catálogo completo e o custo da conversão antes de decidir sobre paginação por curso ou processamento em segundo plano.

Na rodada de testes, as cinco suítes selecionadas de Learning e arquitetura passaram nos 21 testes. A suíte geral teve 210 testes aprovados, um pulado e uma falha no teste de backup desktop ao iniciar `unzip` com erro de permissão. O lint global do backend apontou nove ocorrências em alterações preexistentes de Assistant e Goals. O conversor processou um PDF real de duas páginas, produziu dois pares de prévias/miniaturas e rejeitou um arquivo inválido. O cenário e2e de cursos cobre dois proprietários e o de materiais inclui reenvio com o mesmo identificador.
