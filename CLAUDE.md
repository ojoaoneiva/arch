# CLAUDE.md

Software CAD/BIM para arquitetura (nome provisório: Arch). Desktop (Electron, Windows primeiro), local-first, pt-BR primeiro, preparado para i18n. Autônomos e escritórios pequenos; interiores e residencial primeiro. Desenvolvedor único (arquiteto, com base em React/TypeScript/Node, sem experiência prévia em código de geometria: explicar geometria com cuidado).

## Fase atual

Documentação aprovada (Fases 2 e 3 concluídas). **Fase 4 (design) concluída em 2026-12-21**: tela base A6 · opção F2 e sistema de design na prancha "Fundação do design v1.0" do canvas de design. **Próxima: Fase 5 (implementação), a partir de 2026-12-22.** Nome do produto ainda em definição (marca/INPI/domínio). **Não implementar código, instalar dependências ou criar `apps/`/`packages/` até o usuário aprovar a documentação e o design.** Exceção: spikes descartáveis em `spikes/`, só com autorização explícita, após a Fase 3. Fase 4 (design) usa Claude Design. Fase 5 segue [docs/12-implementation-plan.md](docs/12-implementation-plan.md) no **modo de execução acelerada** (ADR-031). Funciona assim:
- **um PR por bloco** (ADR-044), numa branch só, com CI verde; cada subentrega vira commits separados e organizados, explicados na descrição do PR;
- frentes paralelas quando as dependências permitem;
- verificação autônoma pelos testes;
- pontos em aberto reversíveis registrados no PR, sem parar;
- nunca fazer merge;
- marcar o que concluiu.

Prazo-limite: MVP em 2026-12-31, V1 em 2027-01-05 (ADR-041); metas mais curtas que Claude recalcula sozinho ao fim de cada marco (ADR-043). Cada mensagem do autor é um **bloco grande** (um marco ou o resto dele), executado num único PR contra a `main`, que o autor revisa e mergeia; Claude e GitHub Copilot em paralelo; pipeline, divisão de tarefas, plano de tokens e corpus em [docs/13-schedule.md](docs/13-schedule.md). Ao concluir uma subentrega, preencher a data real lá e escrever o relatório do bloco. Copilot nunca recebe arquivos reais, segredos, nem tarefas de segurança, formato de arquivo ou interop.

## Onde está cada coisa

Índice: [docs/README.md](docs/README.md). Decisões: [docs/decisions.md](docs/decisions.md) (consultar antes de propor mudança estrutural).

| Assunto | Documento |
|---|---|
| Termos PT/EN/código | docs/00-glossary.md |
| Produto, público, negócio | docs/01-product.md |
| Funcionalidades e roadmap | docs/02-features-roadmap.md |
| Camadas, pacotes, registro de definições, i18n | docs/03-architecture.md |
| Modelo BIM, comandos, arquivo SQLite | docs/04-bim-data-model.md |
| Geometria, bibliotecas, vistas derivadas | docs/05-geometry-and-rendering.md |
| DXF, SKP, PDF, DWG, IFC | docs/06-integrations.md |
| Normas, marcenaria, quantitativos, biblioteca | docs/07-domain.md |
| UX, inventário de botões, design system | docs/08-ux-ui.md |
| Qualidade de código, testes, CI, DoD | docs/09-quality-and-standards.md |
| Riscos e spikes | docs/10-risks-and-spikes.md |
| **Segurança e privacidade (SEC-xx)** | docs/11-security-and-privacy.md |
| Plano de implementação M0 a M6 | docs/12-implementation-plan.md |
| Cronograma por dia (previsto x real) | docs/13-schedule.md |
| Visualização 3D, navegação, ambiente, render (M7) | docs/14-visualization-3d.md |

Status usados nos docs: DECIDIDO, PROPOSTO, HIPÓTESE, ABERTO, VERIFICAR. Não tratar PROPOSTO/ABERTO como decidido.

## Regras permanentes de arquitetura

1. **O modelo BIM (`core`) é a fonte da verdade.** Nunca guardar geometria arquitetônica em Konva, Three.js, Zustand ou DOM. `core` não importa react, three, konva, electron.
2. **Toda alteração do modelo é um `Command` invertível.** Ferramentas da UI não mutam o modelo diretamente.
3. Vistas 2D e 3D são **derivadas**; a lista de primitivas 2D é independente do renderer.
4. Tipos de elemento e ferramentas são **registrados** (`ElementDefinition`, `Tool`); evitar `switch` central por tipo.
5. **Reusar bibliotecas**, sem kernel geométrico próprio. **Checar licença antes de adicionar dependência** e registrar (evitar GPL; OpenCascade só com justificativa).
6. **Zero texto fixo na interface**: tudo via i18n, chaves em inglês. Manter separados idioma, país/jurisdição, unidades, moeda e regras.
7. Unidades internas em **milímetros**, Z para cima, radianos, tolerância global explícita.
8. Projeto = **um arquivo SQLite** com `schemaVersion` e migrações testadas; nunca quebrar projetos existentes.
9. Normas: só valores, referências e resumos próprios; **nunca reproduzir texto de normas ABNT**. Conteúdo factual não confirmado fica marcado VERIFICAR.
10. Sem IA, sem colaboração em tempo real, sem contas/rede/telemetria até o M6.

## Segurança (inegociável; detalhes em docs/11-security-and-privacy.md)

- **Dados do usuário nunca saem da máquina** sem consentimento explícito e ADR. Sem telemetria, analytics, CDN ou SDK que envie dados. Logs e erros com redação; nunca conteúdo de projeto nem caminhos absolutos.
- Electron: `contextIsolation`, `sandbox`, sem `nodeIntegration`, CSP estrita, IPC mínimo com validação Zod de todo payload, navegação/janelas/permissões negadas, Fuses.
- **Todo arquivo externo (DXF, SKP, glTF, PDF, o próprio `.grafita`) é entrada hostil**: worker/processo isolado, limites, schema, sem rede.
- Nada de `eval`, `new Function`, `dangerouslyDisableSandbox` ou HTML não sanitizado. Sem segredos no repositório.
- Antes de qualquer mudança que toque arquivo, IPC, rede ou conteúdo externo: aplicar o checklist de PR da seção H do doc 11.

## Qualidade (detalhes em docs/09-quality-and-standards.md)

- TypeScript estrito, sem `any` injustificado, IDs com marca, uniões discriminadas, Zod nas bordas, `Result` para erros esperados, imutabilidade.
- Portas e adaptadores; organização por funcionalidade; sem pasta `utils` genérica; exportações nomeadas. **Limites verificados pelo lint** (doc 09 seção 3.1): arquivo ≤ 300 linhas, função ≤ 50, complexidade ≤ 10, aninhamento ≤ 3, parâmetros ≤ 4; outro pacote só pela API pública. Rodar `pnpm verify:pr` antes de dar qualquer PR como pronto.
- Sem regra de negócio em componentes React; apresentação (`packages/ui`) separada de contêineres; Storybook.
- **Testes junto com o código** (TDD em `core`, `geometry`, `views`, `interop`): property-based, golden files, corpus de arquivos reais, E2E. Portões do CI obrigatórios.
- Uma subentrega só é "pronta" pela **definição de pronto** do doc 09.

## Convenções

- Código, nomes de arquivo, commits e ADRs em **inglês**. Documentos e este arquivo em **português do Brasil**, termos técnicos em inglês entre parênteses.
- Conventional Commits. Não fazer commit nem push sem o usuário pedir.
- Mudou uma decisão: atualizar docs/decisions.md e o doc afetado no mesmo commit; marcar a antiga como Substituída.
- Não criar documentação fora da estrutura de docs/ sem combinar.
- Responder em português; explicar escolhas de geometria/3D de forma didática.

## Antes de implementar algo

Conferir: a subentrega no plano (doc 12), o doc relevante e o ADR, a licença das bibliotecas, a faixa no roadmap, se os spikes pendentes bloqueiam a decisão, e a checklist de segurança.
