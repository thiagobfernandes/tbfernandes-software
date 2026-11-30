# Documentação — TBFernandes Software

Toda a documentação do projeto fica nesta pasta, em português. O [CLAUDE.md](../CLAUDE.md) da raiz resume as regras e aponta para cá.

## Geral

| Documento | Conteúdo |
|---|---|
| [como-rodar.md](como-rodar.md) | Pré-requisitos (WSL, JDK, Node, Docker), subir backend e frontend, modos local e API, testes |
| [padroes-de-codigo.md](padroes-de-codigo.md) | Idioma, padrões de backend e frontend, testes, commits, Definition of Done |
| [decisoes-tecnicas.md](decisoes-tecnicas.md) | Stack, monólito modular e por que cada escolha |
| [estado-atual.md](estado-atual.md) | O que já existe, o que está em aberto e próximos passos |
| [deploy.md](deploy.md) | Produção: Vercel, EC2 com Docker Compose e Caddy, DNS na Hostinger, deploy automático, rollback, backup e operação |
| [desktop.md](desktop.md) | App desktop para Windows (Tauri + PostgreSQL embutido): arquitetura, etapas e contrato com o backend |

## Produto e backend

| Documento | Conteúdo |
|---|---|
| [backend/requisitos.md](backend/requisitos.md) | Requisitos funcionais (RF), não funcionais (RNF), regras de negócio (RN) e rastreabilidade com as telas |
| [backend/arquitetura.md](backend/arquitetura.md) | Módulos, camadas da clean architecture, comunicação entre módulos, integrações e ADRs |
| [backend/modelo-de-dados.md](backend/modelo-de-dados.md) | Diagrama ER, convenções do banco, mapeamento frontend → tabelas |
| [backend/api.md](backend/api.md) | Contrato REST |
| [backend/diagramas.md](backend/diagramas.md) | UML: casos de uso, componentes, classes, estados, sequências, implantação |
| [backend/backlog.md](backend/backlog.md) | Épicos, itens, Definition of Ready/Done, sequência de etapas |
| [backend/implementacao/](backend/implementacao/README.md) | Registro do que foi feito em cada etapa |

## Frontend e design

| Documento | Conteúdo |
|---|---|
| [frontend/arquitetura.md](frontend/arquitetura.md) | Rotas, organização por feature, store, modo API, componentes compartilhados |
| [design/referencias.md](design/referencias.md) | Referências visuais, linguagem aprovada, tokens e padrões de tela (com capturas em `design/img/`) |

## Estudos

[Arquitetura, importação e validação](studies/arquitetura.md) · [Fontes e descoberta pedagógica](studies/khan-academy-discovery.md)
