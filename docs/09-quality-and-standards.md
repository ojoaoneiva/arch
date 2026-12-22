# 09 - Qualidade de código e padrões

Objetivo: um código que aguente anos de crescimento com um desenvolvedor só (e, no futuro, mais gente). Segurança tem documento próprio e é **obrigatória**: [11-security-and-privacy.md](11-security-and-privacy.md).

## 1. Princípios [DECIDIDO]

1. **Tipado de ponta a ponta**: se o compilador pode garantir, o compilador garante.
2. **Pequeno, puro e reutilizável**: funções puras e módulos pequenos no domínio e na geometria; efeitos colaterais só nas bordas.
3. **Dependências em uma direção** (ver [03](03-architecture.md)), verificadas por ferramenta, não por disciplina.
4. **Extensível por registro, não por `switch` gigante**: novo tipo de elemento/ferramenta = novo módulo registrado.
5. **Testar o que é caro de errar** (modelo, geometria, arquivos, importação) com rigor; testar interface pelo comportamento.
6. **Nada de atalhos "só pro protótipo"** no código de produto. Spikes ficam isolados e são descartados.

## 2. TypeScript e lint [PROPOSTO]

`tsconfig` base compartilhado com: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`.

ESLint com `typescript-eslint` em modo *strict-type-checked*, mais regras:
- `no-floating-promises`, `no-misused-promises`, `switch-exhaustiveness-check`, `no-explicit-any` (exceção só com comentário justificando).
- Sem ciclos de importação; fronteiras entre pacotes (dependency-cruiser ou `eslint-plugin-boundaries`).
- **Sem texto literal em componentes** (regra de i18n).
- Exportações nomeadas (sem `export default`), arquivos de barril só na API pública de cada pacote.
- Prettier para formatação (sem discussões de estilo).

Padrões de tipo:
- **IDs com marca (branded types)**: `WallId` não se confunde com `LevelId`.
- **Uniões discriminadas** para tipos de elemento, comando e primitiva de desenho, com verificação de exaustividade.
- **Schemas Zod como fonte única** para validar dados externos (arquivo, IPC, importações) e derivar tipos.
- **Valores imutáveis** no modelo (atualização estrutural), sem mutação escondida.
- Erros esperados como `Result<T, E>`; exceções só para bugs.
- Nenhum estado global mutável; dependências injetadas a partir de **uma raiz de composição** por app.

## 3. Arquitetura limpa na prática [PROPOSTO]

- **Portas e adaptadores**: `core` define interfaces (`ProjectStore`, `PlatformServices`, `Logger`, `LicenseService`); Electron/navegador/teste implementam. Nada do domínio conhece o mundo externo.
- **Registro de definições** (ver [03](03-architecture.md)): cada tipo de elemento é um módulo com schema, parâmetros, gerador de geometria 3D, representação 2D, campos de propriedades e de tabelas. Cada **ferramenta** é um módulo que implementa a interface `Tool` e produz comandos.
- **Organização por funcionalidade** dentro dos pacotes (`wall/`, `door/`, `room/`), não por tipo técnico (`services/`, `utils/`). Nada de pasta `utils` genérica.
- Arquivos curtos (referência: ~300 linhas), funções curtas, uma responsabilidade por módulo.

### 3.1 Limites verificados pelo CI [DECIDIDO]

Valem para todo o código, de Claude e do Copilot. O lint falha se algum for violado, então não dependem de disciplina.

| Regra | Limite | Por quê |
|---|---|---|
| Linhas por arquivo (`max-lines`) | 300 (testes: 500), sem contar linhas em branco e comentários | Arquivo que passa disso tem mais de uma responsabilidade: dividir por assunto. |
| Linhas por função (`max-lines-per-function`) | 50 (testes: livre) | Função que cabe numa tela se lê de uma vez. |
| Complexidade ciclomática (`complexity`) | 10 | Muitos caminhos viram funções menores ou uma tabela de casos. |
| Aninhamento (`max-depth`) | 3 | Prefira retorno antecipado (*early return*). |
| Parâmetros (`max-params`) | 4 | Mais que isso vira um objeto nomeado. |
| Callbacks aninhados (`max-nested-callbacks`) | 4 | |
| Ternário aninhado, `else` depois de `return`, `==`, reatribuir parâmetro | proibidos | Leitura linear e sem mutação escondida. |
| Tipos de retorno nas exportações (`explicit-module-boundary-types`) | obrigatórios | A API pública de cada módulo fica legível sem abrir a implementação. |
| `import type` para tipos (`consistent-type-imports`) | obrigatório | Separa o que é tipo do que é código. |
| Nomes (`naming-convention`) | tipos em PascalCase; variáveis e funções em camelCase (constantes em UPPER_CASE) | |
| Importar outro pacote | só pela API pública (`@grafita/<nome>`); nunca `../../outro/src/...` (dependency-cruiser) | Cada pacote pode reorganizar o interior sem quebrar os outros. |
| Pastas genéricas | `utils`, `helpers`, `misc`, `common`, `shared` proibidas (`tooling/structure.test.ts`) | Código mora na funcionalidade a que pertence. |

Exceção só com `// eslint-disable-next-line <regra> -- <motivo>` e o motivo registrado no PR. Comentários explicam o **porquê**, não o quê; nomes completos (sem abreviações obscuras); cada pacote tem um README curto com o propósito e a API pública.

## 4. Interface (React) [PROPOSTO]

- **Sem regra de negócio em componente.** Componentes exibem estado e disparam intenções; lógica fica em `core`/hooks finos.
- Separar **componentes de apresentação** (no `ui`, sem acesso ao modelo, 100% por props) de **contêineres** (ligam ao modelo/estado).
- Design system único em `packages/ui`: variantes por props, API consistente, acessibilidade (Radix), sem estilos soltos duplicados.
- **Storybook** para documentar e testar componentes isoladamente (estados, tema claro/escuro, i18n, a11y).
- Zustand só para estado de interface, em fatias pequenas; seletores para evitar re-render; nada de modelo dentro.
- Efeitos pesados (geometria, importação) fora da thread principal.
- Error boundaries por painel: um erro não derruba o app, e o trabalho é preservado.
- Funcionalidade inacabada atrás de **feature flag**, nunca em branch longa.

## 5. Testes [PROPOSTO]

Escrever teste **junto** com o código (TDD recomendado em `core`, `geometry`, `views`, `interop`).

| Camada | O que testar | Ferramentas candidatas |
|---|---|---|
| `core` | Comandos (aplicar + inverter = identidade), invariantes do modelo, migrações | Vitest, fast-check |
| `geometry` | Propriedades (ex.: offset nunca autointerseciona; área preservada em rotação), casos degenerados | Vitest, fast-check |
| `views` | **Golden files**: modelo fixo -> desenho 2D comparado a referência com tolerância | Vitest |
| `interop` | Corpus de arquivos reais (DXF do AutoCAD, SKP, glTF), ida e volta, arquivos maliciosos/corrompidos | Vitest + fixtures |
| `ProjectStore` | Migração por versão, crash durante salvamento, recuperação | Vitest |
| `ui` | Comportamento e acessibilidade | Testing Library, Storybook, axe |
| App | Fluxos ponta a ponta no Electron | Playwright |
| Desempenho | Orçamentos automáticos (abrir projeto, recomputo, FPS em cena padrão) | Benchmarks no CI |
| Segurança | Itens da lista automatizável em [11](11-security-and-privacy.md) | Testes, CodeQL/Semgrep, gitleaks |

Regras:
- Testes **determinísticos** (sementes fixas, sem relógio/rede real); falha intermitente é bug.
- Correção de bug começa por um teste que reproduz.
- Cobertura mínima exigida no CI: `core`, `geometry`, `views`, `interop` >= 85% [HIPÓTESE]; sem meta rígida em UI, mas componentes novos têm história no Storybook.
- Snapshot só com revisão (nunca aceitar em massa).
- Teste manual com arquivos reais de usuários antes de cada marco.

### 5.1 Verificação autônoma [DECIDIDO]

Necessária para o [modo acelerado](12-implementation-plan.md#modo-de-execução-acelerada-decidido) (ADR-031): Claude precisa conseguir provar sozinho que a rodada está certa, sem o autor abrir o app.

| Tipo | Como funciona | Onde vale |
|---|---|---|
| **Golden files de desenho** | Um modelo fixo gera a lista de primitivas 2D (independente do renderer) e um SVG. O resultado é comparado com a referência aprovada, com tolerância numérica. A referência muda só com aprovação no PR (antes e depois lado a lado) | `views`, `geometry`, plantas, cortes, elevações, marcenaria, pranchas |
| **E2E com captura de tela** | Playwright abre o Electron, executa o fluxo (ex.: desenhar parede, digitar 3,50, Tab, Enter) e compara a tela com a referência, com tolerância de pixels | Ferramentas, painéis, faixa, vistas |
| **Corpus de arquivos reais** | Arquivos DXF (e SKP na V1) do autor: abrir, contar entidades, ida e volta, sem erro | `interop` |
| **Referência visual do design** | O canvas da Fase 4 é a referência de aparência e comportamento; cada subentrega de interface aponta a prancha correspondente | `ui`, `app` |

Regras:
- **Privacidade do corpus:** arquivos reais de clientes **não entram no repositório**. Ficam numa pasta local fora do git, indicada por variável de ambiente, e só rodam na máquina do autor. O CI usa arquivos sintéticos ou próprios do autor sem dados de cliente ([11](11-security-and-privacy.md)).
- Referências de captura de tela são geradas numa resolução e tema fixos, para não falhar por diferença de máquina.
- O autor fornece **exemplos do resultado esperado** (imagem, prancha do canvas, desenho de referência) junto com a definição; o golden file inicial é gerado a partir deles e aprovado no primeiro PR.

## 6. Portões do CI [PROPOSTO]

Nada entra em `main` sem passar: typecheck, lint (inclui fronteiras e i18n), testes + cobertura, build, auditoria de dependências, verificação de licenças, varredura de segredos, análise estática de segurança, benchmarks (quando houver). Mesmo trabalhando sozinho, usar PR para o CI rodar.

## 7. Git e documentação

- Branches curtas a partir de `main`; **Conventional Commits** (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`...); changelog gerado.
- Versionamento: app em semver; **formato de arquivo com `schemaVersion` próprio** ([04](04-bim-data-model.md)).
- TSDoc na API pública de cada pacote; README curto por pacote (propósito, API, exemplo).
- Decisão estrutural mudou -> atualizar [decisions.md](decisions.md) e o doc afetado no mesmo commit.

## 8. Definição de pronto (DoD) [DECIDIDO]

Uma funcionalidade só está pronta quando:

1. Altera o modelo **só por comandos** (desfazer/refazer funcionam) e persiste/reabre corretamente.
2. Tem testes adequados à camada e todos os portões do CI passam.
3. Textos em i18n (pt-BR) e sem texto fixo.
4. Segue o checklist de segurança do PR ([11](11-security-and-privacy.md)), principalmente se toca arquivos, IPC ou rede.
5. Tipos, nomes e API revisados (sem `any`, sem duplicação evidente).
6. Sem regressão de desempenho nos benchmarks.
7. Testada manualmente em arquivo real; docs/ADR atualizados se algo estrutural mudou. No modo acelerado (ADR-031), o teste manual acontece na revisão em lote do autor e na rodada de polimento do marco. Na rodada, ele é substituído pela verificação autônoma (seção 5.1).
