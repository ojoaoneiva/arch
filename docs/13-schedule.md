# 13 - Cronograma, execução em blocos e acompanhamento de ritmo

Resumo do que entra no MVP e na V1, com o bloco previsto e a data real de cada entrega, e o processo de execução autônoma (pipeline, divisão com o Copilot, plano de tokens e corpus de arquivos reais). O detalhe de cada subentrega (aceite, testes) continua em [12-implementation-plan.md](12-implementation-plan.md); as decisões, em [decisions.md](decisions.md).

**Prazos [DECIDIDO, ADR-041]:** primeiro bloco na noite de 2026-12-21, **MVP em 2026-12-31**, **V1 em 2027-01-05** (meta otimista 2027-01-04). Nada cortado.

## Como usar

1. Cada bloco termina com um **relatório do bloco** (modelo abaixo) e **um PR aberto** com CI verde (ADR-044). O autor revisa, faz merge e responde "ok" (ou pede ajustes).
2. Ao fazer merge de uma subentrega, preencher **Real** com a data e marcar `[x]` no [12](12-implementation-plan.md).
3. **Desvio** = Real − Previsto, em blocos (2 blocos = 1 dia). Regra de ritmo:
   - desvio de até 2 blocos num marco: seguir;
   - desvio de 3 blocos ou mais num marco, ou qualquer desvio num ponto de controle: aplicar a [ordem de corte](#candidatos-a-corte-nada-cortado) em vez de baixar a qualidade, **só com decisão do autor**.
4. Pontos de controle: **2026-12-24** (fim do M0) e **2026-12-28** (fim do M2).

## Resumo dos marcos

**Meta** é a data que Claude persegue e recalcula sozinho (ADR-043); **Limite** é o prazo do autor, que só ele muda.

| Marco | O que é | Meta | Limite | Real | Desvio da meta |
|---|---|---|---|---|---|
| Fase 4 | Design concluído | 2026-12-21 | 2026-12-21 | 2026-12-21 | 0 |
| M0 | Fundação: repositório e CI, `core` com comandos e desfazer, arquivo SQLite, i18n, Electron seguro, layout, linha de ponta a ponta | 2026-12-22 | 2026-12-24 | 2026-12-22 | 0 |
| M1 | 2D e arquivos: desenho, snaps, modificar, camadas, cotas, DXF, PDF da vista | 2026-12-23 | 2026-12-27 | 2026-12-22 (falta a interface do M1.9 e o corpus DXF) | -1 dia |
| M2 | BIM e 3D: níveis, paredes, portas/janelas, lajes, ambientes, vista 3D, fases, biblioteca v0 | 2026-12-23 | 2026-12-28 | 2026-12-22 (M2.8 movido para a V1, ADR-048) | -1 dia |
| M3 | Documentação: cortes, elevações, estilos, anotações, pranchas, PDF vetorial | 2026-12-24 | 2026-12-29 | 2026-12-23 (cenas, materiais e foto do 3D pendentes; ver doc 12) | -1 dia |
| **M4 = MVP** | Marcenaria paramétrica e modular, detalhamento automático, templates, biblioteca v1, SketchUp, polimento | **2026-12-26** | **2026-12-31** | 2026-12-23 (M4.6 e M4.7 pendentes; beta e arquivos reais com o autor) | -3 dias |
| **M5 = V1** | Terreno, tabelas e quantitativos, ferramentas que faltam, escadas, humanizado, EN/ES, comentários, estrutura | **2026-12-29** | **2027-01-05** | 2026-12-23 (parcial: M5.6 PDF base e carimbo, M5.8 ES, M5.9, M5.12, M5.13 e M5.15 pendentes; ADR-054) | |
| M5B | Correções e testes: itens que o autor anota no uso, testes com arquivos e usuários reais (ver doc 12) | — | — | M5B.1 em 2026-12-23 (paridade com o design); M5B.6–22 em 2026-12-23; M5B.2–5 em 2026-12-24; M5B.8, M5B.16, M5B.17 e M5B.21 fechados em 2026-12-24 (segundo bloco; pontos em aberto no doc 12) | |
| M5C | Edifício, 3D e fidelidade: defeitos de seleção e atalhos, seleção e plano de corte no 3D, estilos de render e fotorrealista, pavimento tipo, elevador, edifício modelo com terreno, escala gráfica, penas por escala, planta, fachadas e corte iguais às referências (doc 12, ADR-055 a 058) | 2026-12-26 | 2027-01-05 | 2026-12-24 (parcial: M5C.12 a M5C.15 com pontos em aberto no doc 12) | -2 dias |
| M10 · bloco 1 | Uso e edição: defeitos da planta, seleção, edição e pintura no 3D, Padrão cinza refinado, pavimento isolado (doc 12, ADR-068, 069, 071 e 072); começa depois do merge do PR #43 | 2026-12-31 [HIPÓTESE] | — | 2026-12-29 (PR #45) | -2 dias |
| M10 · bloco 2 | Estilos: maquete de papel, Branco, Brutalista com corte em perspectiva, Jardim e entourage, Monocromático, Preto e branco, Suave, Sálvia e pavimentos de baixo na planta (doc 12, ADR-070, 071, 073 a 078) | 2027-01-02 [HIPÓTESE, recalculado no fim do bloco 1] | — | 2026-12-29 (PR aberto; falta o merge; M10.18 espera referências) | -4 dias |
| M11 | 3D e render: corte, ocultar por vista, luz artificial, fim de tarde, água, casa de validação (doc 12, ADR-079 a 083) | iniciado em 2026-12-31; código em 2027-01-02, com M11.14 e M11.17 parciais | — | | |
| M12 · bloco 1 | Executivo: filtros, anotação por vista, chamadas, apartamento base, E105 a E107 (doc 12, ADR-084 a 086) | a definir | — | | |
| M12 · bloco 2 | Executivo: vistas internas, detalhes, marcenaria, E108 e E110 | a definir | — | | |
| M13 | Vegetação em série no Blender: scripts no repositório, conferência automática, variantes e espécies novas (doc 12, ADR-087) | a definir | — | M13.0 em 2027-01-02 (método e 3 plantas-piloto) | |
| M6 | Comercialização (sem data; depende de CNPJ, pagamento, certificado) | — | — | | |
| V2 | IA com normas (depois do lançamento) | — | — | | |

**Recalibração no fim do M0 (2026-12-22):** o M0 fechou na meta (PRs abertos com CI verde; merge pelo autor). As metas seguintes ficam como estão. O M0 era configuração e lógica pura; o M1 traz as primeiras tarefas difíceis (snaps, DXF) e é o ponto de controle de verdade. Nenhuma meta passa do limite.

**Recalibração no fim do M1 (2026-12-22, ponto de controle de verdade):** o M1 inteiro coube num bloco de **4 h 30 min** e gastou **7% da cota semanal do Claude** (de 20% para 27%). O Copilot está em 2% do mês. Ficam pendentes só a interface do M1.9 (Copilot, issue #21) e a conferência com o corpus DXF, que depende dos arquivos do autor. As tarefas difíceis (snaps, aparar e estender, DXF) não estouraram.

Usando o M1 como unidade (1 M1 = 4 h 30 min e 7% de cota), as metas sobem um dia: **M2 em 2026-12-23, M3 em 2026-12-24, MVP em 2026-12-26 e V1 em 2026-12-29**. Todas ficam dentro do limite, com folga de 2 a 7 dias. Os limites não mudam. O risco continua no M2 (paredes com junção e vista 3D) e no M4 (marcenaria e SketchUp).

**Recalibração no fim do M2 (2026-12-22):** o M2 fechou num bloco só, no mesmo dia, um dia antes da meta, sem o M2.8 (push/pull). Ficou fora também o que o doc 12 já mandava para depois: M2.6 (V1), cenas salvas, materiais editáveis e a foto da vista (M3). O tamanho do bloco ficou dentro do previsto (1,5 a 2 M1): **o autor confirma o tempo e a cota gastos** ao revisar o PR; até lá vale a previsão de 10% a 14%.

**Recalibração no fim do M3 (2026-12-23):** o M3 fechou num bloco só, um dia antes da meta. Ficaram de fora a paginação de revestimentos, sanca e similares, cotas presas às paredes, arrastar vistas na prancha e o logo no carimbo, além das cenas, materiais e foto do 3D que vinham do M2.7 (lista no doc 12). Proposta: tudo isso entra no M4, que cresce cerca de meio M1. As metas do MVP (2026-12-26) e da V1 (2026-12-29) não mudam; **o autor confirma o tempo e a cota gastos** ao revisar o PR.

**Recalibração no fim do M4 (2026-12-23):** o núcleo do MVP (marcenaria, detalhamento, prancha de marcenaria, SketchUp, cópia limpa, auditorias e instalador) fechou num bloco só, três dias antes da meta do MVP (2026-12-26). Ficam pendentes o M4.6 (onboarding e templates de projeto), o M4.7 (medir desempenho) e o beta fechado do M4.10, além dos pontos em aberto do M3. Proposta: um bloco curto de fecho do M4 com esses itens (onboarding com o Copilot) antes do M5. **Nova meta do MVP: 2026-12-24**; a meta da V1 sobe para **2026-12-28**. Os limites não mudam; **o autor confirma o tempo e a cota gastos** ao revisar o PR.

**Recalibração no bloco do M5 (2026-12-23):** o grosso da V1 fechou num bloco (ADR-054): terreno, ferramentas, estrutura, escadas e rampa, tabelas com CSV/XLSX, verificação, comentários, plantas de demolir e construir, estilos básicos, revisões e seletor de idioma. Faltam M5.6 (PDF como base e carimbo avançado), o catálogo ES (PR #32), M5.9, M5.12, M5.13 e M5.15, que são os itens mais pesados. Proposta: um bloco para M5.12 e M5.15 (geometria), outro para M5.6 e M5.9, e o M5.13 por último, com a correção do M5B entre eles. **Nova meta da V1: 2026-12-27**; o limite (2027-01-05) não muda; **o autor confirma o tempo e a cota gastos** ao revisar o PR.

Nada muda nas metas do M3, do MVP e da V1: elas já assumiam o M2 em 2026-12-23 e ele chegou antes. Se a cota real do M2 tiver passado de 14%, Claude passa ao Copilot a UI e o catálogo do M3 e do M4 (regra abaixo). **Decidido pelo autor:** o M2.8 vai para a V1 (ADR-048), como M5.12; a V1 ganha cerca de meio M1.

**Previsão por marco [HIPÓTESE, recalcular ao fim de cada um]:**

| Marco | Tamanho (M1 = 1) | Tempo de Claude | Cota de Claude | Cota acumulada na semana | Por quê |
|---|---|---|---|---|---|
| M1 (real) | 1 | 4 h 30 min | 7% | 27% | — |
| M2 (real) | 1,5 a 2 (sem o M2.8, que foi para a V1) | a confirmar pelo autor | a confirmar (previsto 10% a 14%) | 37% a 41% (previsto) | — |
| M3 | 1,3 a 1,6 | 6 a 7 h | 9% a 11% | 46% a 52% | cortes e elevações derivados, estilos, pranchas; reaproveita o PDF do M1.8 |
| M4 (MVP) | 1,8 a 2,2 | 8 a 10 h | 12% a 15% | 58% a 67% | marcenaria paramétrica e detalhamento, SketchUp pelo OpenSKP, polimento |
| M5 (V1) | 1,8 a 2,2 | 8 a 10 h | 12% a 15% da semana nova | — | muitas frentes pequenas; a cota renova em 2026-12-27 |

O MVP fecha com 58% a 67% da semana, abaixo do aviso de 70%. Se o M2 passar de 14%, Claude passa ao Copilot as tarefas de UI e de catálogo do M3 e do M4 e avisa no relatório. O Copilot está subutilizado (2% do mês): no M2 ele recebe a interface do M1.9 (issue #21), o catálogo da biblioteca v0 sobre as famílias paramétricas que Claude criar (M2.10) e telas sem regra de formato de arquivo. O tempo de revisão do autor entre um bloco e outro não entra nessas horas.

### Modo de blocos grandes e recalibração [DECIDIDO, ADR-043 e ADR-044]

- **Uma mensagem do autor = um bloco grande:** um marco inteiro ou o que falta dele (ex.: "faça o resto do M0"). Claude executa as subentregas em sequência numa **única branch, com um único PR contra a `main`** (ADR-044). Cada subentrega ou assunto vira commits separados e organizados, e a descrição do PR explica cada commit e o que revisar nele. O autor revisa e faz o merge do PR do bloco.
- Claude para antes do fim do bloco só por: decisão do autor (formato de arquivo publicado, segurança, licença, dado saindo da máquina, corte de escopo), CI travado depois de três tentativas, ou cota (abaixo).
- **Recalibração automática:** ao fim de cada marco, Claude compara o tempo e a cota gastos com a meta e **recalcula as metas dos marcos seguintes** neste documento (no PR de documentação do bloco), dizendo o motivo no relatório. Se uma meta passar do limite, avisa e propõe opções, mas **não corta nada nem muda limite sozinho**.
- **Ponto de controle de verdade:** fim do M1 (primeiro marco com tarefas difíceis). Ali a meta do MVP e da V1 é confirmada ou ajustada.
- O cronograma por subentrega abaixo passa a valer como **limite** (pior caso); a ordem de execução continua a mesma.

## MVP: o que tem (até 2026-12-31)

**Nunca saem do MVP:** desenho, BIM básico, 3D, marcenaria, pranchas (ADR-033) e SketchUp (ADR-037, pelo OpenSKP, ADR-040).

- **M0, fundação:** spike de geometria (paredes, planta e corte), teste de SketchUp; render 2D já decidido (Three.js, ADR-039); repositório e CI, `core`, arquivo SQLite, i18n, UI base, Electron seguro, layout do design, linha de ponta a ponta, logging, benchmarks.
- **M1, 2D e arquivos:** ferramentas (polilinha, retângulo, círculo, arco, polígono), snaps e entrada numérica, modificar (mover, copiar, girar, espelhar, escalar, offset, aparar, estender, matriz), camadas, grupos e blocos, cotas, textos e hachuras, DXF, imagem como base, PDF da vista, versões nomeadas.
- **M2, BIM e 3D:** níveis, paredes com camadas e junções, portas e janelas paramétricas, lajes/pisos/forros, ambientes, vista 3D com estudo solar, fases, biblioteca v0 (push/pull foi para a V1, ADR-048).
- **M3, documentação:** vistas derivadas (planta, forro, corte, elevação), estilos gráficos, anotações associativas, pranchas com carimbo, plantas técnicas de interiores e símbolos (ADR-049), PDF vetorial. Plantas de demolição e construção foram para a V1 (ADR-049). Tabelas e quantitativos foram para a V1 (ADR-038).
- **M4, fecho do MVP:** marcenaria paramétrica, modular e com detalhamento automático; templates de vista e prancha; biblioteca v1; **SketchUp: importar e exportar**; polimento e onboarding; desempenho; cópia limpa; auditoria de i18n e acessibilidade; instalador de teste.

## V1: o que tem (até 2027-01-05)

- **M5:** terreno (lote, ficha, topografia), tabelas e quantitativos com CSV/XLSX, ferramentas que faltam (vão, eixo, rampa, escadas reta/L/U, cobertura simples, componente personalizado, região, cota de nível), estilos humanizado e apresentação, PDF como base, editor de carimbo avançado e revisões, verificação de inconsistências, EN e ES, pacotes de conteúdo, comentários no projeto, estrutura (fundação e coluna).

## Execução em blocos [DECIDIDO, ADR-041]

### Ciclo de um bloco

| Bloco | Executa | Revisão do autor |
|---|---|---|
| **Noite** (ex.: N22 = noite de 22/12) | à noite, sem o autor | manhã seguinte |
| **Dia** (ex.: D23 = dia 23/12) | de dia, com o autor disponível para dúvidas rápidas | fim da tarde |

Passos de Claude em cada bloco:
1. Ler o relatório e os comentários do bloco anterior; aplicar os ajustes pedidos primeiro.
2. Criar **uma branch para o bloco** a partir da `main` atualizada (ADR-044). Para cada subentrega: conferir a checklist "Antes de implementar" do CLAUDE.md.
3. Escrever o teste primeiro onde o doc 09 manda (TDD em `core`, `geometry`, `views`, `interop`), implementar, commitar a cada passo verde (commits intermediários, Conventional Commits).
4. Rodar `pnpm verify` (o mesmo que o CI) e, quando a subentrega tocar arquivos externos, `pnpm verify:corpus` (local).
5. Push, abrir **o PR do bloco** com o modelo (descrição explica cada commit), esperar o CI verde. CI vermelho: corrigir até três tentativas; se não resolver, o PR fica como rascunho com o diagnóstico no relatório.
6. Revisar os PRs abertos pelo Copilot (seção abaixo) e comentar ou corrigir.
7. Preencher o relatório do bloco e a coluna Real deste documento (num commit de documentação do mesmo PR).

**Para e espera o autor** (não decide sozinho): mudança de schema do arquivo já publicado, regra de segurança, licença duvidosa, dado saindo da máquina, corte de escopo, ADR nova estrutural. A frente afetada para; as outras seguem.

### Pipeline (portões do CI)

Criada no M0-B1. Todo PR passa por:

| Portão | Ferramenta | Falha quando |
|---|---|---|
| Tipos | `tsc --noEmit` estrito | qualquer erro |
| Lint | ESLint + regra de texto fixo na UI + dependency-cruiser (camadas) | erro, texto literal em componente, `core` importando react/three/electron |
| Testes | Vitest (unidade, propriedades com fast-check) | qualquer falha; cobertura de `core` < 90% |
| Golden files | primitivas 2D e SVG comparados com referência | diferença sem atualização explícita no PR |
| Build | Vite + electron-builder (sem assinar) | erro |
| E2E | Playwright em Electron, runner Windows, com capturas | falha ou captura divergente |
| Licenças | license-checker com lista permitida (sem GPL) | dependência fora da lista |
| Segredos | gitleaks | qualquer achado |
| Desempenho | benchmarks do M0-B10 (a partir dele) | regressão > 20% |

`pnpm verify` roda localmente os mesmos portões (E2E incluído). O corpus de arquivos reais **nunca** roda no CI: só localmente, por `pnpm verify:corpus`, que lê a pasta `corpus/` e imprime só contagens, tempos e erros, nunca conteúdo.

### Quando a subentrega está pronta

Pela definição de pronto do doc 09 §8, verificada assim:

| Camada | Teste que decide |
|---|---|
| `core` | unidade + propriedade "aplicar e inverter = identidade" em todo comando; cobertura ≥ 90% |
| `store` | ida e volta do arquivo, morte no meio do salvamento, migrações com arquivos de versões anteriores |
| `geometry` e `views` | golden files (primitivas e SVG) e casos degenerados |
| `ui` | história no Storybook, a11y (axe), captura comparada com a Fundação do design v1.0 |
| ferramentas | E2E do fluxo (desenhar, desfazer, salvar, reabrir) |
| `interop` | corpus local + ida e volta + entradas hostis (tamanho, profundidade, arquivo truncado) |
| segurança | teste da configuração do Electron e validação Zod de todo IPC; checklist H do doc 11 no PR |

Sem todos os testes da camada verdes, o PR fica como rascunho e o relatório diz o que falta.

### Modelo do PR e do relatório do bloco

**PR:** objetivo e subentrega (link ao doc 12), o que mudou, testes adicionados, como verificar, checklist de segurança (se tocar arquivo, IPC, rede ou conteúdo externo), pontos em aberto reversíveis, dependências novas com licença.

**Relatório do bloco** (comentário fixo numa issue "Blocos" no GitHub e linha no [registro](#registro-por-bloco)):
- Concluídas (PR, CI) · Não concluídas e por quê · Decisões que esperam o autor
- Tamanho real de cada tarefa (P/M/G) e onde foi feita (Claude/Copilot)
- Próximo bloco: o que entra, e se algo deve ir para o Copilot

### Divisão com o GitHub Copilot

O Copilot coding agent recebe uma **issue** com objetivo, arquivos envolvidos, critérios de aceite e testes esperados; trabalha em GitHub Actions e abre um PR. Claude revisa o PR antes do autor.

| Vai para o Copilot | Fica com Claude |
|---|---|
| componentes de UI a partir da Fundação do design (Storybook, tokens) | `core`, comandos, desfazer, registro de definições |
| catálogos de i18n e traduções EN/ES | geometria, vistas derivadas, golden files |
| conteúdo de biblioteca (M2.10, M4.5) e pacotes de conteúdo (M5.9) | formato de arquivo, SQLite, migrações |
| exportação CSV/XLSX, comentários no projeto (UI) | segurança do Electron, IPC, workers de entrada hostil |
| logging, fixtures sintéticas, benchmarks, instalador de teste | interop (DXF, PDF, OpenSKP), marcenaria paramétrica |
| auditoria de i18n e acessibilidade, docs de uso | integração entre frentes e revisão de todo PR |

Regras: o Copilot nunca recebe arquivos reais, segredos, nem tarefas de segurança, formato de arquivo ou interop; cada issue cabe num bloco; issue só depois que a base de que depende estiver na `main`.

### Plano de tokens e cotas

Claude não consegue ler a própria cota nem a do Copilot. Por isso:
- **Medido até agora (cota semanal do Claude, renova em 2026-12-27):** M0-B1 + M0-B2 ≈ 1%; M0-B3 + revisão do M0-B4 ≈ 1%; até o fim do M0 e da fidelidade ao design, 20% (inclui o planejamento da Fase 4). **M1 inteiro: 7% em 4 h 30 min** (≈ 1,5% por hora de trabalho), chegando a 27%. Copilot: 2% do mês. Tarefas de configuração e lógica pura custam ≈ 0,5% cada; uma subentrega de geometria ou interop do M1 custou ≈ 0,8%.
- **Estimativa recalibrada no fim do M1:** a previsão por marco está na tabela da recalibração do M1, acima. Orçamento até 2026-12-27: M0 a M4 em 58% a 67% da semana, com folga de ≈ 25%. A V1 cai na semana seguinte, com cota nova.
- **Economia:** ler só os trechos dos docs necessários à subentrega; não abrir subagentes salvo necessidade; não reler arquivos já lidos; preferir testes a inspeção manual; tarefas repetitivas e bem especificadas vão para o Copilot.
- **Aviso:** o autor confere `/usage` (Claude Code) e a página de uso do Copilot no GitHub no início de cada revisão e informa o percentual. Acima de 70% da cota semanal antes da renovação, Claude passa mais tarefas ao Copilot e avisa no relatório; acima de 90%, só o caminho crítico. Quando o Copilot passar de 80% das solicitações premium do mês, o trabalho volta para Claude.

### Corpus de arquivos reais

Pasta `corpus/` na raiz do repositório, **ignorada pelo git** (assim como `*.skp`); nada dela vai para o GitHub nem para o Copilot. A variável `GRAFITA_CORPUS` é opcional, só para usar outra pasta. Claude não abre esses arquivos (bloqueado nas permissões); só os testes locais os leem e imprimem métricas.

| Pasta | Quantos | O que | Até quando | Para quê |
|---|---|---|---|---|
| `skp/` | 1 já presente (SketchUp 2026); até 4 opcionais: 2020 ou anterior, 2021 a 2024, um grande (> 20 MB) | N28 | M4.11 |
| `dxf/` | 4 | uma planta simples do AutoCAD; uma com blocos, hachuras, cotas e textos; uma de versão antiga (R2000 a 2007) ou exportada de outro programa; uma grande (> 5 MB) | D27 | M1.6 |

PDF e imagens não precisam de corpus: os testes usam arquivos sintéticos.

## Pendências de definição

- **Corpus:** o autor coloca os DXF até o D27 e, se puder, mais .skp até o N28 (tabela acima).
- ~~**OpenSKP:**~~ confirmado em 2026-12-22: o arquivo regravado abre no SketchUp (malha triangulada, porque o teste regravou a malha de render; o import real do M4.11 usa o modelo completo).
- **SketchUp (ADR-040):** o autor pode pedir acesso ao SDK oficial como plano B (https://developer.trimble.com/docs/sketchup/tools/sdk); nada espera por ele.
- **GitHub:** `gh` instalado e logado; teste de acesso ao Copilot coding agent antes do primeiro bloco Dia.

## Cronograma por bloco

Frentes: **N** núcleo, **C** casca e interface, **D** desenho 2D, **A** arquivos, **V** vistas e documentação, **S** spikes. Dono: **Cl** Claude, **Co** Copilot (revisado por Claude). **Previsto = limite (pior caso)**; a meta de cada marco está no [resumo](#resumo-dos-marcos).

### MVP

| Bloco | Previsto | Frente | Dono | Subentrega | Real | Desvio |
|---|---|---|---|---|---|---|
| — | 2026-12-21 | S | Cl | M0-A4 Teste rápido do OpenSKP (1 arquivo real, SketchUp 2026) | 2026-12-21 | 0 |
| — | — | S | — | ~~M0-A1 Spike núcleo geométrico~~ eliminado (ADR-042); risco coberto por testes no M2.2 e M3.1 | | |
| N21 | 2026-12-22 | C | Cl | M0-B1 Repositório, ferramentas e CI | 2026-12-22 | 0 |
| N21 | 2026-12-22 | N | Cl | M0-B2 `core` mínimo (adiantado com o tempo dos spikes) | 2026-12-22 | 0 |
| D22 | 2026-12-22 | N | Cl | M0-B3 `ProjectStore` SQLite | 2026-12-22 | 0 |
| D22 | 2026-12-22 | C | Co | M0-B4 i18n | 2026-12-22 | 0 |
| N22 | 2026-12-23 | C | Cl | M0-B6 Casca Electron segura | 2026-12-22 | -1 dia |
| N22 | 2026-12-23 | C | Cl | M0-B7 Layout do design | 2026-12-22 | -1 dia |
| D23 | 2026-12-23 | C | Co | M0-B5 UI base | 2026-12-22 | -1 dia |
| D23 | 2026-12-23 | C | Cl | M0-B9 Logging e erros (feito por Claude: toca redação e IPC) | 2026-12-22 | -1 dia |
| D23 | 2026-12-23 | D | Cl | M0-B8 Esqueleto andante (E2E) | 2026-12-22 | -1 dia |
| N23 | 2026-12-24 | C | Cl | M0-B10 Benchmarks e fechamento — **fim do M0** | 2026-12-22 | -2 dias |
| N23 | 2026-12-24 | D | Cl | M1.1 Ferramentas de desenho | 2026-12-22 | -2 dias |
| D24 | 2026-12-24 | D | Cl | M1.2 Snaps, entrada numérica, atalhos — **ponto de controle 1** | 2026-12-22 | -2 dias |
| N24 | 2026-12-25 | N | Cl | M2.1 Níveis | 2026-12-22 | -3 dias |
| N24 | 2026-12-25 | N | Cl | M2.2 Paredes | 2026-12-22 | -3 dias |
| D25 | 2026-12-25 | — | Cl | Folga 1 (ganha com o corte dos spikes): o que atrasou no M0 e M1 | | |
| N25 | 2026-12-26 | D | Cl | M1.3 Modificar | 2026-12-22 | -4 dias |
| N25 | 2026-12-26 | N | Cl | M2.3 Componentes, portas e janelas | 2026-12-22 | -4 dias |
| D26 | 2026-12-26 | D | Cl | M1.4 Camadas, grupos, blocos | 2026-12-22 | -4 dias |
| D26 | 2026-12-26 | V | Cl | M2.7 Vista 3D e estudo solar | 2026-12-22 (cenas, materiais e foto no M3) | -4 dias |
| D26 | 2026-12-26 | A | Co | M1.7 Imagem como base | 2026-12-22 (feito por Claude: entrada hostil) | -4 dias |
| N26 | 2026-12-27 | D | Cl | M1.5 Cotas, textos, hachuras | 2026-12-22 | -5 dias |
| N26 | 2026-12-27 | N | Cl | M2.4 Lajes, pisos, forros | 2026-12-22 | -5 dias |
| D27 | 2026-12-27 | A | Cl | M1.6 DXF importar/exportar | 2026-12-22 (corpus pendente) | -5 dias |
| D27 | 2026-12-27 | A | Cl | M1.8 PDF da vista | 2026-12-22 | -5 dias |
| D27 | 2026-12-27 | A | Co | M1.9 Versões nomeadas (interface) — **fim do M1** | porta e main 2026-12-22 (Cl); interface na issue #21 |  |
| D27 | 2026-12-27 | N | Cl | M2.5 Ambientes | 2026-12-22 | -5 dias |
| N27 | 2026-12-28 | N | Cl | M2.9 Fases | 2026-12-22 | -6 dias |
| N27 | 2026-12-28 | N | Cl | ~~M2.8 Push/pull~~ | movido para a V1 (M5.12, ADR-048) | |
| N27 | 2026-12-28 | A | Co | M2.10 Biblioteca v0 — **fim do M2** | 2026-12-22 (14 famílias por Claude; catálogo maior com o Copilot) | -6 dias |
| D28 | 2026-12-28 | V | Cl | M3.1 Vistas derivadas — **ponto de controle 2** | 2026-12-23 | -5 dias |
| D28 | 2026-12-28 | V | Cl | M3.2 Estilos gráficos | 2026-12-23 (estilo executivo sem pesos próprios) | -5 dias |
| N28 | 2026-12-29 | V | Cl | ~~M3.3 Plantas de demolição e construção~~ | movido para a V1 (M5.14, ADR-049) | |
| N28 | 2026-12-29 | V | Cl | M3.8 Plantas técnicas de interiores | 2026-12-23 (paginação, sanca e outros ficam para depois) | -6 dias |
| N28 | 2026-12-29 | A | Cl | M3.9 Biblioteca de símbolos técnicos | 2026-12-23 (feita por Claude; refinamento com o Copilot) | -6 dias |
| N28 | 2026-12-29 | V | Cl | M3.4 Anotações associativas | 2026-12-23 (cotas presas às paredes no M4) | -6 dias |
| N28 | 2026-12-29 | A | Cl | M4.11 SketchUp importar | 2026-12-23 (corpus real com o autor) | -6 dias |
| D29 | 2026-12-29 | V | Cl | M3.5 Pranchas e carimbo | 2026-12-23 | -6 dias |
| D29 | 2026-12-29 | V | Cl | M3.6 PDF vetorial de pranchas — **fim do M3** | 2026-12-23 | -6 dias |
| D29 | 2026-12-29 | N | Cl | M4.1 Marcenaria paramétrica base | 2026-12-23 | -6 dias |
| N29 | 2026-12-30 | N | Cl | M4.2 Marcenaria modular | 2026-12-23 | -7 dias |
| N29 | 2026-12-30 | A | Cl | M4.11 SketchUp exportar | 2026-12-23 (abrir no SketchUp com o autor) | -7 dias |
| D30 | 2026-12-30 | V | Cl | M4.3 Detalhamento automático de marcenaria | 2026-12-23 (sem chamadas e bolhas) | -7 dias |
| D30 | 2026-12-30 | V | Cl | M4.4 Templates de vista e prancha | 2026-12-23 (prancha de marcenaria) | -7 dias |
| D30 | 2026-12-30 | A | Co | M4.5 Biblioteca v1 | 2026-12-23 (feita por Claude; ampliação com o Copilot) | -7 dias |
| N30 | 2026-12-31 | N | Cl | M4.7 Desempenho e estabilidade | pendente | |
| N30 | 2026-12-31 | A | Cl | M4.8 Cópia limpa e metadados | 2026-12-23 | -8 dias |
| N30 | 2026-12-31 | C | Co | M4.9 Auditoria de i18n e acessibilidade | 2026-12-23 (feita por Claude, automática) | -8 dias |
| D31 | 2026-12-31 | C | Cl | M4.6 Polimento, onboarding, templates de projeto | pendente | |
| D31 | 2026-12-31 | C | Co | M4.10 Instalador de teste — **MVP** | 2026-12-23 (instalador; beta com o autor) | -8 dias |

### V1

| Bloco | Previsto | Frente | Dono | Subentrega | Real | Desvio |
|---|---|---|---|---|---|---|
| N31 | 2027-01-01 | N | Cl | M5.1 Terreno | 2026-12-23 | -9 dias |
| N31 | 2027-01-01 | C | Co | M5.8 Idiomas EN e ES | seletor e EN em 2026-12-23; ES no PR #32 | |
| D01 | 2027-01-01 | A | Cl+Co | M5.3 Tabelas e quantitativos (Claude) + CSV/XLSX (Copilot) | 2026-12-23 (CSV/XLSX por Claude: formato de arquivo) | -9 dias |
| D01 | 2027-01-01 | N | Cl | M5.2 Ferramentas que faltam, parte 1 (escadas, rampa, cobertura) | 2026-12-23 (cobertura pendente) | -9 dias |
| D01 | 2027-01-01 | C | Co | M5.10 Comentários no projeto | 2026-12-23 (feito por Claude) | -9 dias |
| N01 | 2027-01-02 | D | Cl | M5.2 Ferramentas que faltam, parte 2 (vão, eixo, região, cota de nível, componente personalizado) | 2026-12-23 (componente personalizado pendente) | -10 dias |
| N01 | 2027-01-02 | V | Co | M5.5 Estilos humanizado e apresentação | 2026-12-23 (básico, por Claude) | -10 dias |
| D02 | 2027-01-02 | A | Cl | M5.6 PDF como base, carimbo avançado, revisões | revisões em 2026-12-23; o resto pendente | |
| D02 | 2027-01-02 | A | Co | M5.9 Pacotes de conteúdo atualizáveis | | |
| N02 | 2027-01-03 | N | Cl | M5.7 Verificação de inconsistências e relatórios | 2026-12-23 | -11 dias |
| N02 | 2027-01-03 | N | Cl | M5.11 Estrutura: fundação e coluna | 2026-12-23 | -11 dias |
| D03 | 2027-01-03 | — | Cl | Folga: o que atrasou | | |
| N03 | 2027-01-04 | — | Cl+Co | Polimento, desempenho e regressão da V1 (meta otimista: V1 aqui) | | |
| D04 | 2027-01-04 | — | Cl | Correções da regressão | | |
| — | 2027-01-05 | — | — | **V1 candidata a lançamento** | | |

## Candidatos a corte (nada cortado)

Se o ritmo atrasar, o autor decide adiar nesta ordem (do menos ao mais doloroso), sem tocar no que "nunca sai do MVP":

1. M5.8 idiomas EN/ES e M5.5 estilo apresentação → V2.
2. M5.7 verificação de inconsistências → V2.
3. ~~M2.8 push/pull → V1.~~ Aplicado (ADR-048).
4. M1.7 imagem como base e M1.8 PDF da vista (redundante com o M3.6) → V1.
5. M2.9 fases e ~~M3.3 demolição/construção~~ → V1 (M3.3 aplicado, ADR-049).
6. Estudo solar do M2.7 → V1.
7. M1.9 interface de versões nomeadas → V1 (a recuperação após falha do M0 continua).

## Registro por bloco

Uma linha por bloco (ADR-027 e ADR-041).

| Bloco | Concluídas | Não concluídas | Tamanho real (P/M/G) e dono | Cota Claude / Copilot (%) | Desvio acumulado (blocos) | O que atrasou e por quê |
|---|---|---|---|---|---|---|
| N21 (2026-12-21) | M0-A4, M0-B1, M0-B2 | — | B1 P, B2 M (Cl) | ≈ 1 / 0 | 0 | — |
| D22 (2026-12-22) | M0-B3, M0-B4, portões de qualidade (doc 09 §3.1) | — | B3 M (Cl), B4 P (Co) | ≈ 1 / ? | 0 | commitlint recusou o commit "Initial plan" do Copilot; corrigido e `verify:pr` criado |
| N22 (2026-12-22) | M0-B5 a M0-B10: **fim do M0** (PRs #12 a #19) | — | B5 M (Co), B6 M, B7 M, B8 M, B9 P, B10 P (Cl) | ? / ? (autor informa) | 0 | Copilot parou 2 vezes por dúvida de licença MPL (orientação errada no pedido); CI Linux não captura tela no xvfb |
| D22b (2026-12-22) | Fidelidade ao design F2: biblioteca de ícones (140 SVG), layout, Inter; regra de um PR por bloco (ADR-044) | — | M (Cl) | ? / 0 | 0 | B7 usava ícones provisórios e um layout aproximado; o Tooltip apagava o estilo dos botões de Modificar |
| D22c (2026-12-22) | M1.1 a M1.8; M1.9 porta e main: **M1 no PR único** | M1.9 interface (issue #21, Co); corpus DXF (autor) | G (Cl), 4 h 30 min | 20 → 27 / 2 | 0 | Nada atrasou. M1.7 passou de Co para Cl (entrada hostil); o corpus `dxf/` ainda estava vazio |
| D24b (2026-12-24) | Resto do M5B: arrastar alças e nome do ambiente, Arquivo › Exportar com PNG, camadas da parede com preenchimento e composição própria, configurador de janela, materiais no 3D e quantitativos, bloco Revestimento, corte e fachadas conforme as referências, pranchas do projeto modelo | Laje de cobertura e plano de corte no 3D; cotas verticais e eixos no corte; vidro e sombra das esquadrias na fachada; tipos de janela e configurador de porta (doc 12, M5B.8 e M5B.17) | G (Cl); seis etiquetas de revestimento na issue #37 (Co) | ? / ? (autor informa) | 0 | Nada atrasou; os pontos em aberto dependem de visibilidade de faces e de filtro de pavimento no 3D |
| D24c (2026-12-24) | M5C.1 a M5C.11: clique e atalhos, seleção, arestas, estilos e plano de corte no 3D, render fotorrealista, pavimento tipo, elevador e platibanda, projeto modelo como edifício com terreno, escala gráfica como elemento; M5C.13 a M5C.15 parciais (faces das fachadas por material, cotas verticais no corte, penas por escala no PDF) | M5C.12 (comparação da planta); sombra e V das esquadrias; eixos no corte; penas na tela; quantitativos por série (doc 12) | G (Cl) | ? / 0 (autor informa) | 0 | O corte do edifício levava 32 s (oclusão sem índice) e o path tracing saía em branco até compilar os kernels; os dois foram corrigidos |
| D24d (2026-12-24) | M5C.12 e M5C.14 (fidelidade da planta tipo e do corte às pranchas "Planta baixa · desenho vetorial no padrão", "Planta baixa · padrão de desenho" e "Corte · referência principal") | Ver notas de M5C.12 e M5C.14 no doc 12 | G (Cl) | ? / 0 (autor informa) | 0 | O mobiliário era transparente na tela: o piso era desenhado por cima pelo teste de profundidade; resolvido com uma camada de chão abaixo dos preenchimentos |
| D24e (2026-12-24) | M5C.16 a M5C.19: render realista rápido (céu físico, sol com sombra, GTAO, PBR procedural), vegetação (elemento, ferramenta, árvores ez-tree, grama), política de ativos e licenças (ADR-059) | M5C.20 espera a imagem de referência do autor | G (Cl) | ? / 0 (autor informa) | 0 | A imagem de exemplo não veio na mensagem; a meta tag de CSP bloqueava imagens `data:` (alinhada ao cabeçalho) |
| D24f (2026-12-24) | M7.1 a M7.6, M7.10, M7.11; M7.7 parcial (doc 14): caminhada com colisão, transições, viewport realista ao vivo (WebGPU), qualidade e resolução dinâmica, dia, noite e hora azul, clima e vento, acabamentos com juntas, predefinições de render | M7.8 biblioteca de ativos (palmeira, `site-asset`, pedras, mobiliário); M7.9 glTF CC0 e importação GLB; textura por qualidade | G (Cl) | ? / 0 (autor informa) | 0 | Numa GPU integrada (Iris Xe) a troca para Realista travava a janela por mais de 30 s: compilação síncrona de shaders, árvores crescidas duas vezes e qualidade alta automática. Resolvido com `compileAsync`, cache de formas e texturas, nível de detalhe ao vivo e GPU integrada no automático. O crepúsculo saía mais escuro que a noite (céu físico apaga antes da lua); resolvido com o brilho da hora azul |
| D25b (2026-12-25) | M9.1 a M9.6 (POC), M9.12 e M9.13: luz das folhas, HDRI, plantio por área, coqueiro por cartões com imagens do autor, remoção da vegetação antiga (ADR-065), ferramenta Figuras | M9.7, M9.9 a M9.11 | G (Cl) | ? / 0 | 0 | Recorte do fundo branco das frondes precisou de chave por croma (sombras cinzas ficavam opacas) |
| D26a (2026-12-26) | M9.14: método A (6 plantas CC0 em cartões) e forrações do terreno (ADR-066) | M9.7, M9.9 a M9.11 | G (Cl) | ? / 0 | 0 | O glTF do Poly Haven vem sem alfa (as folhas saíam cheias); folhas grandes planas dobravam o antúrio (grade curva); hastes de semente deixavam a bermuda amarela de cima |
| D27a (2026-12-27) | M9.15: biblioteca de vegetação própria, 13 espécies novas e recorte novo; saem os modelos do Poly Haven e o método A (ADR-067) | M9.7, M9.9 a M9.11 | G (Cl) | ? / 0 | 0 | O recorte antigo deixava pontos brancos (furos preenchidos com a cor do papel) e frestas cinzas opacas entre folíolos; o teto do piso da sombra (0,7) e a sangria a partir dos opacos resolveram. O núcleo do buxinho aparecia oco no app (triângulos virados para dentro) |
| D29a (2026-12-29) | M10 bloco 1: M10.1 a M10.14, M10.20 e M10.21 (uso da planta, seleção, edição, blocos e pintura no 3D, Padrão cinza, pavimento isolado, saída do Aramado) | M10 bloco 2 (estilos), em outro PR | G (Cl) | ? / 0 (autor informa) | 0 | Nada atrasou. A seleção no Padrão não aparecia porque o clareamento da vista cortada apagava o tom; a faixa "Editando" ficava atrás das vistas salvas e foi para baixo |
| D29b (2026-12-29) | M10 bloco 2: M10.15 a M10.17, M10.19 e M10.22 a M10.33 (maquete de papel, Branco, Brutalista com corte em perspectiva, Jardim, Monocromático, Preto e branco, Suave, Sálvia, pavimentos de baixo, figuras de plantas e pessoas) | M10.18, à espera de referências do autor | G (Cl) | ? / 0 (autor informa) | 0 | Nada atrasou. A busca de linhas ocultas ficou lenta com a perspectiva e passou a usar duas grades de faces. A maquete de demonstração roda a 54 fps na órbita e o Jardim, com 468 elementos, a 60 fps. A prancha A02 do projeto modelo já saía com vistas sobrepostas: ficou como tarefa à parte |
| D02b (2027-01-02) | M11: M11.1 a M11.13, M11.15, M11.16 e M11.18 (plano de corte nas propriedades, ocultar por vista, luz artificial, fim de tarde, vidro e espelhos, piscina com água, material por grupo nos blocos, casa ao entardecer) | M11.14 parcial (22 fps no interior, meta 30); M11.17 parcial (Alto conferido em uma câmera; Fotorrealista não conferido) | G (Cl) | ? / 0 (autor informa) | 0 | Cada espelho redesenhava a cena inteira e derrubava a órbita para 10 fps: agora se revezam. No render Alto, 10 luminárias com sombra passavam do limite de texturas por material, e paredes e piso sumiam. O notebook às vezes reduz a CPU a cerca de 30 %, e as medições desses momentos foram descartadas |
| D02a (2027-01-02) | M13.0: coqueiro alto, árvore tropical e bananeira alta feitos no Blender, com três níveis, e o pipeline documentado (ADR-087) | M13.1 a M13.8 | G (Cl) | ? / 0 (autor informa) | 0 | A visão ao vivo ignora o relevo das folhas: a sombra da dobra teve de ir para a cor. Com a folha mais nítida, os vãos fechavam de longe, e o alfa foi limitado a 0,82 |
