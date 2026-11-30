# Descoberta pedagógica e técnica

A Biblioteca de Aritmética pública apresenta seis unidades. Valor posicional precede adição e subtração, multiplicação e divisão, números negativos, frações e decimais. Em adição e subtração, a primeira lição reúne explicações em vídeo, prática curta e problemas. A unidade termina com avaliação. O caminho público expõe a relação curso/unidade/lição/recurso por slugs. O aplicativo agrupa lições relacionadas em tópicos locais. [Curso](https://pt.khanacademy.org/mission/arithmetic-home) · [Unidade](https://pt.khanacademy.org/math/arithmetic-home/addition-subtraction) · [Vídeo](https://pt.khanacademy.org/math/arithmetic-home/addition-subtraction/basic-add-subtract/v/relating-addition-and-subtraction) · [Prática](https://pt.khanacademy.org/math/arithmetic-home/addition-subtraction/add-sub-100-word-problems/e/adding-and-subtracting-on-the-number-line-word-problems)

Exemplo sanitizado da relação visível na página, transcrita em JSON local:

```json
{"curso":"Biblioteca de Aritmética","unidade":"Adição e subtração","lição":"Noções básicas de soma e subtração","atividade":"Adição até 5","perguntas":7}
```

O perfil pessoal não retornou conteúdo legível. O Chrome DevTools MCP não conseguiu abrir a janela gráfica. Formato de payload, identificadores internos, autenticação de endpoints, duração e paginação não foram verificados. Nenhum dado de conta ou captura de rede foi armazenado.

## Fontes e reutilização

O canal Khan Academy Brasil publica a aula Introdução à adição com o identificador público pSzlJX7DQl8. A incorporação depende da disponibilidade do vídeo, do consentimento do titular e das condições de uso. A orientação da Khan exige atribuição, uso não comercial e aviso antes do login quando houver incorporação. O curso autoral pode referenciar diretamente a unidade original. Nenhum exercício ou artigo da Khan foi copiado. [Vídeo original](https://www.youtube.com/watch?v=pSzlJX7DQl8) · [Reutilização](https://support.khanacademy.org/hc/en-us/articles/202262954-Can-I-use-Khan-Academy-s-videos-name-materials-links-in-my-project) · [Condutas](https://support.khanacademy.org/hc/en-us/articles/42929097425037-What-s-allowed-and-not-allowed-under-Khan-Academy-s-Terms-of-Service)

| Opção | Uso |
|---|---|
| Importar | Manifesto editorial versionado, material próprio e referências públicas escolhidas manualmente. Chaves estáveis preservam progresso. |
| Incorporar | Player oficial por identificador com link para reprodução na fonte. Vídeo e distribuição continuam no provedor. |
| Redirecionar | Preferível para exercícios interativos, materiais sem licença confirmada e itens com restrição de incorporação. |

## Alternativas

Perseus (MIT) é o editor e renderizador de itens da Khan, com widgets para seleção, números, expressões e gráficos. Sua integração exige testar o formato de item, estilos, dependências React e compatibilidade com a exportação estática. A licença do software não concede automaticamente direitos sobre bancos de questões. O MVP corrige itens próprios, armazena a tentativa e oferece explicação. Frações equivalentes, texto livre e gráficos exigem avaliadores específicos. [Perseus](https://github.com/Khan/perseus)

O legado khan-exercises distribui seu framework sob MIT e seus exercícios sob CC BY-NC-SA. Usa exercícios HTML e JavaScript e foi arquivado em 2021. Incorporar HTML executável de terceiros aumentaria a superfície de integração. [khan-exercises](https://github.com/Khan/khan-exercises)

Kolibri (MIT) oferece canais para uso offline e metadados de conteúdo. Um adaptador futuro pode ler um catálogo autorizado e preservar ID, idioma, atribuição e licença por item. A plataforma completa acrescentaria backend Python e armazenamento próprios. KA Lite é o antecessor voltado à distribuição offline do acervo Khan. Para uma integração nova, vale avaliar canais do Kolibri diretamente. [Kolibri](https://github.com/learningequality/kolibri) · [KA Lite](https://github.com/learningequality/ka-lite)
