# 12 - Plano de implementação

Como usar: seguir a ordem de dependências, com frentes paralelas conforme o [modo de execução acelerada](#modo-de-execução-acelerada-decidido) (ADR-031). Cada subentrega tem ID (ex.: `M0-B3`), entregáveis, **critério de aceite verificável** e testes mínimos. Uma subentrega só é concluída quando o aceite e a [definição de pronto](09-quality-and-standards.md) estiverem cumpridos. Marcar `[x]` ao concluir.

Tamanho: P (poucos dias), M (1 a 2 semanas), G (mais de 2 semanas), medidos no ritmo humano antigo; no modo acelerado servem só para comparar o peso relativo das subentregas. **Prazo-alvo do autor: MVP em 2026-12-31 e V1 em 2027-01-05** (ADR-037, ADR-041; dois blocos de execução por dia), com pontos de controle que decidem cortes de escopo. Cronograma por dia, com data prevista e real: [13-schedule.md](13-schedule.md).

## Modo de execução acelerada [DECIDIDO]

Decisão do autor (ADR-031): implementar o mais rápido possível, com Claude fazendo a maior parte do trabalho em rodadas contínuas (dia e noite) e o autor definindo antes e revisando depois.

### Como funciona uma rodada

1. Cada rodada é **uma subentrega**, numa branch própria (`feat/m0-b2-core`), com worktree isolado quando houver frentes paralelas.
2. Escrever os testes primeiro, implementar, rodar todos os portões do CI localmente e abrir um **PR** com:
   - o que foi feito e como verificar;
   - capturas de tela ou SVG gerados (quando houver interface ou desenho);
   - **Decisões provisórias** tomadas (ver abaixo);
   - dúvidas para o autor.
3. O PR só é aberto com o CI verde e a definição de pronto cumprida. Claude **não faz merge**; o autor faz na revisão.
4. Terminada a rodada, começa a próxima subentrega cuja dependência já está pronta. A próxima rodada pode partir da branch anterior ainda sem merge, quando depende dela; isso fica escrito no PR.

### Revisão em lote

- **Manhã:** o autor revisa os PRs da noite, faz merge, testa a build e anota problemas numa lista única (uma linha por problema, com captura de tela quando for visual).
- **Dia:** Claude corrige a lista enquanto outra frente avança.
- Revisão cuidadosa em `core`, `geometry`, `views`, `interop` e segurança; em interface, revisar pelo resultado visual.

### Verificação autônoma

Cada rodada se verifica sozinha, sem depender do autor, pelos testes do [09](09-quality-and-standards.md) seção 5.1: golden files de desenho, E2E com captura de tela do Electron e corpus de arquivos reais. Sem esse tipo de teste, a subentrega não está pronta.

### Primeiro funcionar, depois refinar

- A primeira passada entrega o comportamento completo e testado, com visual fiel ao canvas, mas sem perseguir todos os detalhes finos.
- Ao fim de cada marco há **uma rodada de polimento** com a lista do autor.
- Isso não vale para `core`, geometria, formato de arquivo e segurança: ali a qualidade não cai para ganhar velocidade.

### Pontos em aberto durante a rodada

Para não parar a noite inteira:
- Se o item é [PROPOSTO], seguir a proposta.
- Se é [ABERTO] e reversível, escolher a opção mais simples de desfazer.
- Nos dois casos, registrar em "Decisões provisórias" no PR e seguir.
- **Parar a frente** (e passar para outra) só quando a decisão for difícil de reverter: esquema do arquivo `.grafita` e migrações, segurança, licença de dependência, qualquer dado saindo da máquina.

### Frentes paralelas [PROPOSTO]

| Frente | Sequência |
|---|---|
| Núcleo | M0-B2 -> M0-B3 -> M2.1 -> M2.2 -> M2.3 -> M2.4/M2.5 -> M4.1 -> M4.2 |
| Casca e interface | M0-B1 -> M0-B4 -> M0-B6 -> M0-B5 -> M0-B7 -> M0-B9 |
| Desenho 2D | M0-B8 -> M1.1 -> M1.2 -> M1.3 -> M1.4 -> M1.5 |
| Arquivos | M1.6 (DXF) -> M1.7 -> M1.8 -> M1.9 |
| Vistas e documentação | M2.7 -> M3.1 -> M3.2 -> M3.4 -> M3.5 -> M3.8 -> M3.9 -> M3.6 -> M4.3 -> M4.4 |

M0-B1 vem antes de tudo. No M0 rodam no máximo 2 frentes; as demais abrem depois do esqueleto andante (M0-B8). A tabela é revista em cada ponto de controle.

### Fora do caminho crítico

- O import completo de DWG fica para depois da V1. **SKP (M4.11) está no MVP**, pelo OpenSKP (ADR-037/040).
- **DXF (M1.6)** começa com linhas, polilinhas, arcos, textos, camadas e blocos simples; o resto entra no polimento.

### Calendário e pontos de controle

| Data | Marco |
|---|---|
| 2026-12-21 | Autor conclui o design (Fase 4) e fecha as definições do MVP e da V1 |
| 2026-12-21 (noite) | Primeiro bloco de execução: M0-B1 e M0-B2 (spikes resolvidos pela ADR-042) |
| 2026-12-22 | Ritmo total, dois blocos por dia ([13](13-schedule.md)) |
| 2026-12-24 | Ponto de controle 1: ritmo real do M0, cortes se necessário |
| 2026-12-28 | Ponto de controle 2: M1 e M2; cortes finais do MVP |
| 2026-12-31 | MVP (M4) |
| 2027-01-05 | V1 (M5) (meta otimista 2027-01-04) |

**Escopo e cortes [DECIDIDO]:**
- **Nunca saem do MVP:** desenho, BIM básico, 3D, marcenaria e pranchas.
- **Escadas e cobertura (M2.6)** vão para a V1.
- **Push/pull básico (M2.8)** foi para a V1 (ADR-048), como M5.12.
- O autor ainda vai detalhar o MVP e a V1. Até lá, valem estas regras.

O beta fechado com usuários externos (M4.10) acontece depois de 2026-12-31. A comercialização (M6: pagamento, licença, site, termos/LGPD, instalador assinado) depende de coisas externas (empresa ou CNPJ, contrato com o meio de pagamento, revisão jurídica, certificado de assinatura de código) e fica **desacoplada do prazo da V1** [DECIDIDO]. Em 2027-01-05 o produto fica completo; a venda começa quando o externo estiver pronto, e o autor já pode iniciá-lo.

## Pré-requisitos e portões

| Portão | Libera |
|---|---|
| Fase 3 (revisão da documentação) aprovada | Spikes `M0-A` (código descartável em `spikes/`, só com autorização) |
| Fase 4 (design) aprovada | Interface real: `M0-B5`, `M0-B7` em diante |
| `M0-A` concluído com ADRs | Decisões de render 2D e núcleo geométrico congeladas |

`M0-B1` a `M0-B4` e `M0-B6` não dependem do design visual e começam em paralelo com os spikes (ADR-038).

---

## M0 - Descoberta e fundação

### M0-A - Spikes (descartáveis, em `spikes/`)

| ID | Tam. | Entrega | Aceite |
|---|---|---|---|
| ~~M0-A1~~ | — | **Eliminado (ADR-042).** Era: núcleo geométrico (S2 reduzido, ADR-038): paredes com junções L e T + uma porta -> planta e um corte derivados (Clipper2, Manifold) | **Até meio dia.** Planta e corte coerentes a partir do modelo paramétrico; ADR curta com a abordagem. Junção X, elevação e linhas ocultas exatas ficam para o M2.2 e o M3.1 |
| [x] **M0-A4** | P | **SKP** (S6, ADR-040/042), feito em 2026-12-21: OpenSKP 1.11.0 leu um .skp real do SketchUp 2026 (9,5 MB: 0,15 s para ler, 0,12 s para montar a cena, ~170 MB de memória) e gravou um .skp 2021+ íntegro. Falta o autor abrir o gravado no SketchUp. Mais versões e arquivos grandes são testados no M4.11 | **Até 2 horas.** Malha, materiais e unidade corretos; .skp gravado abre no SketchUp; tempo e memória medidos para definir o limite de tamanho; versão do Node exigida compatível com o Electron. Falhou: glTF/OBJ no MVP e o autor decide |

Ordem: A1 e A4 em paralelo, no primeiro dia. O M0-A2 (render 2D) foi eliminado: Three.js decidido sem spike (ADR-039), com benchmarks no M0-B10. O antigo M0-A3 (fechamento) foi eliminado (ADR-038): cada spike escreve a própria ADR curta e a lista de bibliotecas é atualizada no M0-B10.

**Decisão do autor:** só dois spikes. Os testes de push/pull (S3) e de DXF (S4) viram **mini-spikes dentro do produto**, como primeira tarefa de `M2.8` e `M1.6`: mesma pergunta, mas o resultado já entra no código real. Se algum falhar, o plano é revisto naquele marco.

### M0-B - Fundação (esqueleto andante)

| ID | Tam. | Entrega | Aceite / testes |
|---|---|---|---|
| [x] **M0-B1** | P | **Repositório e ferramentas**: pnpm workspaces, `tsconfig` base estrito, ESLint, Prettier, Vitest, dependency-cruiser, Husky + lint-staged + commitlint, varredura de segredos, verificação de licenças, CI com todos os portões ([09](09-quality-and-standards.md)) | CI verde em pacotes vazios; violar regra de dependência quebra o CI; commit fora do padrão é recusado; segredo de teste é detectado |
| [x] **M0-B2** | M | **`core` mínimo**: IDs com marca, unidades (mm) e vetores, tolerância, `Project`, `Level`, `Command`/transação/histórico/eventos de mudança, registro de definições (com um elemento de teste), schemas Zod | Testes: aplicar+inverter = identidade (property-based); transação agrupa; eventos corretos; cobertura >= 90% |
| [x] **M0-B3** | M | **`ProjectStore` SQLite**: esquema, migrações, cópia de trabalho, salvar atômico, cópias de segurança rotativas, recuperação após falha, versões nomeadas ([04](04-bim-data-model.md)) | Ida e volta idêntica do modelo; matar o processo durante salvar não corrompe; migração testada; recuperação oferecida |
| [x] **M0-B4** | P | **`i18n`**: i18next, catálogo pt-BR, formatação de números/unidades, regra de lint "sem texto literal" | Lint falha com texto fixo; catálogo `en` de teste carrega sem mudar código |
| [x] **M0-B5** | M | **`ui` base**: Tailwind, tokens, componentes shadcn iniciais, Storybook, tema claro/escuro (conforme Fase 4) | Storybook roda; testes de acessibilidade básicos passam |
| [x] **M0-B6** | M | **Casca desktop**: Electron (main/preload/renderer), `PlatformServices` (Electron + navegador), IPC tipado e validado, **todas as regras SEC-11 a SEC-20 aplicadas**, abrir/salvar `.grafita` por diálogo | Teste automatizado de configuração de segurança passa; app abre e salva projeto vazio |
| [x] **M0-B7** | M | **Layout do design** (Fase 4): barra superior com abas, painéis, abas de vistas, barra de status, registro de comandos/atalhos (vazios) | Navegação funciona; sem lógica de domínio; fiel ao protótipo aprovado |
| [x] **M0-B8** | M | **Esqueleto andante**: ferramenta Linha (render 2D escolhido) cria `DetailLine` por comando; selecionar, mover; desfazer/refazer; salvar e reabrir; tudo em pt-BR | **E2E Playwright**: desenhar -> salvar -> fechar -> abrir -> linha presente -> desfazer |
| [x] **M0-B9** | P | **Logging, erros e diagnóstico**: logger com redação, error boundaries por painel, relatório local de erro (sem envio) | Testes de redação (caminho de usuário, e-mail); erro em um painel não derruba o app |
| [x] **M0-B10** | P | **Benchmarks e fechamento**: orçamentos de desempenho no CI, ADRs e docs atualizados, demo do esqueleto | Benchmarks rodando; checklist de release de segurança (parte aplicável) ok |

Ordem: B1 -> B2 -> B3 -> B4 -> B6 -> (design aprovado) B5 -> B7 -> B8 -> B9 -> B10.

**Fim do M0**: abrir o app, desenhar uma linha, desfazer, salvar, reabrir, com CI completo e regras de segurança do Electron em teste automático.

---

## Marcos seguintes (detalhar quando chegar; subentregas ordenadas)

### M1 - Núcleo 2D e arquivos
- [x] M1.1 Ferramentas: polilinha, retângulo, círculo, arco, polígono
- [x] M1.2 Motor de snaps/inferências + entrada numérica direta + barra de comandos e atalhos (tabela do [08](08-ux-ui.md) 2.2)
- [x] M1.3 Modificar: mover, copiar, girar, espelhar, escalar, deslocar (offset), aparar, estender, matriz
- [x] M1.4 Camadas, grupos, blocos, seleção avançada
  - Camadas ficam numa aba do Navegador, não na faixa ([08](08-ux-ui.md) 2.2)
- [x] M1.5 Cotas (em cadeia, automática, identificação de extremos, propriedades do [08](08-ux-ui.md) 2.2), textos e hachuras básicos
  - Um botão por família (Linha, Formas, Hachura, Cota, Chamada), com opções ao expandir
- [x] M1.6 Importar e exportar DXF (**começa por mini-spike**: escolher biblioteca, ler os 4 arquivos DXF reais do corpus (doc 13), gravar arquivo que abre sem aviso; resultado em ADR)
  - ADR-045. **Pendente do autor:** colocar os 4 DXF em `corpus/dxf/` e rodar `pnpm verify:corpus`; abrir no AutoCAD um DXF exportado
- [x] M1.7 Imagem como base com calibração de escala
- [x] M1.8 Exportar PDF da vista (ainda sem pranchas)
- [ ] M1.9 Versões nomeadas e interface de recuperação
  - Porta `ProjectHistory`, IPC e main prontos (Claude); interface na issue #21 (Copilot)
- **Aceite do marco**: desenhar uma planta 2D completa e exportar DXF e PDF.

### M2 - BIM básico e 3D
- [x] M2.1 Níveis
- [x] M2.2 Paredes (tipos com camadas, junções automáticas)
  - Junções L, T e X; tipos padrão por migração (schema 4); ADR-047
- [x] M2.3 Motor de componentes paramétricos; portas e janelas hospedadas
  - Portas (giro, duas folhas, correr, pivotante, vão) e janelas (fixa, abrir, correr, maxim-ar, pivotante); apagar a parede apaga o que ela hospeda
- [x] M2.4 Lajes, pisos, forros
- [x] M2.5 Ambientes (detecção, área, nome)
- [ ] M2.6 Escadas, rampas e cobertura simples (**vai para a V1**, ADR-033)
- [x] M2.7 Vista 3D (orbitar, estilos visuais, materiais, cenas)
  - Barra mínima, cubo de vistas, projeção e estilo, sol editável na cena, foto que duplica a vista ([08](08-ux-ui.md) 2.2). Estudo solar no MVP: o usuário define o norte; latitude vem da cidade do projeto (ADR-032)
  - Feito: orbitar, perspectiva e axonométrica, porcelana/sombreado/arame, vistas padrão, sol por mês e hora com sombras, seleção no 3D. Latitude digitada no painel Local (cidade fica para depois). **Ficam para o M3:** cenas salvas, materiais editáveis e a foto da vista
- ~~M2.8~~ **movido para a V1 como M5.12 (ADR-048).** Era: (cortável se não der tempo, ADR-033) Push/pull básico, grupos e componentes livres (**começa por mini-spike**: malha half-edge, extrudar face, mesclar coplanares, 20 casos estáveis; resultado em ADR)
- [x] M2.9 Fases (existente/demolir/novo)
  - Filtro de fases na área de trabalho (todas, demolição, proposta); demolir em tracejado de cor própria, sem preenchimento de corte
- [x] M2.10 Biblioteca base v0 (esquadrias, louças, mobília mínima)
  - 14 famílias paramétricas (planta e 3D) em 6 grupos; catálogo maior na issue do Copilot
- **Aceite**: modelar uma casa simples e ver planta e 3D sincronizados. **Atendido** (E2E `building.e2e.ts`).

### M3 - Documentação
- [x] M3.1 Vistas derivadas: planta, forro, corte, elevação
  - Vistas salvas no modelo (schema 5, ADR-050). Corte e elevação por dois cliques: fatia dos sólidos 3D (preenchimento de corte) mais arestas além do plano com linhas ocultas por amostragem; marcadores na planta e cotas de nível no corte
- [x] M3.2 Estilos gráficos (técnico, executivo) e visibilidade por categoria
  - Estilo, visibilidade, fase, modelo de vista, escala e nível de detalhe são editados nas propriedades da vista
  - Feito: modelo de vista (geral, base, revestimentos, elétrica, luminotécnica), estilo, escala, profundidade e as 9 categorias. O estilo executivo ainda desenha igual ao técnico (pesos de pena por estilo ficam para o M4)
- ~~M3.3 Plantas de demolição e construção~~ movido para a V1 como M5.14 (ADR-049); o filtro de fases do M2.9 continua
- [x] M3.4 Anotações associativas: cotas, etiquetas, símbolos, marcadores de corte/elevação
  - Feito: tags de porta e janela numeradas por tamanho, níveis de piso, códigos de revestimento, chamadas de luminária, marcadores de corte e elevação e cotas de nível, todos gerados do modelo. **Fica de fora:** cotas presas às paredes (as cotas do M1 continuam livres); proposta: M4
- [x] M3.5 Pranchas, carimbo com variáveis, viewports com escala
  - Carimbo pré-configurado; editar clicando na prancha ou no carimbo. Sem grade de prancha. Carimbo padrão e logo (PNG/JPEG) aqui; desenhar divisões no M5.6 (ADR-032)
  - Campos e origem de cada um conforme o board "Carimbo padrão da prancha" do canvas de design (etapa, projeto, desenho, responsável técnico e registro, projetista, cliente, data e revisão, endereço, logo, prancha, escala); os automáticos não se digitam
  - Feito: pranchas A0 a A4, carimbo com os dados do projeto (painel Carimbo), vistas colocadas e movidas pelas propriedades, legendas geradas. **Fica de fora:** arrastar a vista na prancha e imprimir o logo (sai o nome do escritório)
- [x] M3.6 PDF vetorial de pranchas
  - Uma página por prancha, no tamanho do papel, com tintas azul e vermelha; Helvetica WinAnsi cobre o português (ADR-050)
- ~~M3.7 Tabelas e quantitativos~~ movido para o M5.3, na V1 (ADR-038)
- [x] M3.8 **Plantas técnicas de interiores** (ADR-049; boards E01, E02 e E03 da linha "9 · Pranchas técnicas" do canvas de design). Cada uma é um modelo de vista sobre o mesmo modelo, com sua legenda gerada:
  - Revestimentos: revestimento por ambiente (piso, parede, forro, rodapé), paginação com início e sentido, código do ambiente, níveis, soleiras, linhas de rodapé e legenda com a área de cada revestimento (só soma de áreas; tabelas completas no M5.3)
  - Planta baixa pós-reforma: tags de porta (código e dimensões) e janela (dimensões e peitoril), níveis, shafts, projeção de viga, cotas encadeadas e chamadas
  - Forro: tipo de forro por ambiente (gesso, MDF, rebaixo), sanca, cortineiro, rodateto, exaustores, projeção de viga e pé-direito
  - Elétrica: pontos (tomadas por altura e tensão, interruptores, quadro, ar-condicionado, dados, TV, campainha) com circuito e altura vindos das propriedades. Tomadas (triângulo) e interruptores (círculo) têm uma haste curta cuja ponta fica na face da parede; o símbolo gira pela normal da parede, com a base sempre voltada para ela
  - Luminotécnica: layout e cotas de locação numa planta só (spots, pendentes, trilhos, painéis, perfis, fitas de LED, arandelas, pontos de alimentação), com chamadas de especificação
  - Exige elementos novos no `core` (revestimento de ambiente, ponto elétrico, luminária), registrados como `ElementDefinition`
  - Feito: os cinco modelos de vista, o elemento `device` (pontos elétricos e luminárias, ferramentas TM e LU, encaixe na face da parede), revestimentos, nível e forro do ambiente e a lista de revestimentos do projeto. **Fica de fora:** paginação, soleiras, shafts, projeção de viga, sanca, cortineiro, rodateto, exaustores e cotas de locação das luminárias; proposta: M4 (polimento) ou V1
- [x] M3.9 **Biblioteca de símbolos técnicos** como blocos com atributos (board "Símbolos técnicos"): o texto do símbolo (código, circuito, altura) vem do elemento; azul para 127 V e luz, vermelho para 220 V e anotações. Pode ser dividida com o Copilot (desenho dos símbolos), sem tarefas de formato de arquivo
  - Feito: 25 símbolos (16 elétricos, 9 de luminotécnica), desenhados por código; o tamanho é fixo, pensado para 1:50 (não acompanha a escala da vista)
- **Aceite**: gerar um conjunto de pranchas PDF de um projeto real, incluindo as plantas técnicas do M3.8. **Atendido com projeto fictício** (E2E `documentation.e2e.ts`); o teste com um projeto real fica com o autor.
- **Pendentes do M2.7 que vieram para o M3 e não entraram:** cenas salvas, materiais editáveis e a foto da vista 3D. Proposta: M4.

### M4 - MVP completo (reescopo ADR-029: marcenaria e templates são o núcleo)
- [x] M4.1 **Marcenaria paramétrica, base**: definição de módulo (caixa, divisórias, prateleiras, portas, gavetas) com parâmetros; o usuário edita valores e o 3D e a vista 2D regeneram (usa o motor de componentes do M2.3). **Começa por mini-spike**: 1 módulo com 5 parâmetros gerando 3D + planta + elevação coerentes; resultado em ADR
  - Feito (ADR-051): elemento `joinery` com módulos; chapas geradas no pacote de vistas alimentam planta, 3D e plano de corte
- [x] M4.2 **Marcenaria modular**: composição de módulos (armário = módulos lado a lado/empilhados), regras de encaixe e ajuste de largura, materiais e espessuras
  - Feito: até 30 módulos lado a lado, largura total redistribuída na proporção, aéreos pela altura do piso. Empilhar módulos dentro do mesmo elemento fica para depois
- [x] M4.3 **Detalhamento automático de marcenaria**: vistas internas cotadas em cadeia, chamadas, bolhas de detalhe, isométrica, a partir do módulo
  - Feito: vista frontal e interna cotadas em cadeia, planta, corte lateral, isométrica, nota de material e plano de corte. Chamadas e bolhas de detalhe ficam para depois
- [x] M4.4 **Templates de vista e de prancha**: filtros de visibilidade, estilo, escala, carimbo com variáveis; template de prancha de marcenaria (ver [07](07-domain.md))
  - Feito: "Detalhar marcenaria" cria a vista e a prancha (A3 a A1, 1:20 ou 1:25, centrada acima do carimbo). Os modelos de vista do M3 cobrem filtros, estilo e escala; modelos de prancha editáveis pelo usuário ficam para depois
- [x] M4.5 Biblioteca base v1 (mobiliário e materiais; módulos de marcenaria prontos)
  - Feito: seis módulos de marcenaria e cinco materiais na biblioteca. Mais módulos e um catálogo maior de materiais vão para o Copilot
- [ ] M4.6 Polimento de UX, atalhos, onboarding, templates iniciais de projeto
  - Não feito neste bloco: onboarding e templates iniciais de projeto (proposta: onboarding com o Copilot, templates com Claude)
- [ ] M4.7 Desempenho (metas do [05](05-geometry-and-rendering.md)) e estabilidade
  - Não feito neste bloco: falta medir com projeto grande e com marcenaria e objetos importados
- [x] M4.8 "Salvar cópia limpa", metadados de exportação (SEC-05/06)
  - Feito (ADR-052): cópia sem versões e sem anexos sem uso; PDF, DXF e SKP já saem sem autor, máquina ou caminho
- [x] M4.9 Auditoria de i18n (nenhum texto fixo) e de acessibilidade
  - Feito: teste que confere toda chave literal e de catálogo nos dois idiomas; E2E que confere nome acessível em todos os botões. Leitor de tela e contraste ficam para a revisão do autor
- [ ] M4.10 Instalador de teste (não assinado) e **beta fechado** com arquitetos e marceneiros reais
  - Instalador feito (`pnpm --filter @grafita/desktop package`, NSIS, Fuses aplicadas); o beta fechado é com o autor
- [x] M4.11 **SketchUp: importar e exportar** (ADR-037/040; OpenSKP em worker isolado, atrás de adaptador, versão fixada, limite de tamanho, corpus de arquivos reais)
  - Feito (ADR-052); o teste com o corpus real e a abertura no SketchUp ficam com o autor. **Fica de fora:** contorno côncavo em planta (hoje é o fecho convexo), cor por grupo no 3D (hoje usa o material "mobiliário") e decimação de modelos pesados
- **Aceite**: um testador externo conclui um projeto sem ajuda, incluindo um móvel parametrizado que gera 3D e prancha de marcenaria. **Coberto em E2E** (`joinery.e2e.ts`: biblioteca, edição, prancha, PDF); o teste com um testador externo é o beta fechado.

**Pontos em aberto que continuam abertos** (decisão do autor, 2026-12-23): os "fica de fora" do M3 (cotas presas às paredes; paginação, soleiras, shafts, projeção de viga, sanca, cortineiro, rodateto, exaustores e cotas de locação das luminárias; símbolos que não acompanham a escala), os pendentes do M2.7 (cenas salvas, materiais editáveis, foto da vista 3D) e os do M4 acima. Nenhum entrou no M4; cada um é retomado no M5 ou no M5B quando o autor decidir.

Fora do M4 (movido pela ADR-029): fichas de normas, "o que pesquisar" e ficha do terreno (V2/V1).

### M5 - V1 (completar os ícones que faltam)
- [x] M5.1 Terreno: limite do lote, ficha do terreno e superfície topográfica por curvas de nível (ADR-028; escolher biblioteca de triangulação e checar licença)
  - Feito (ADR-054): lote, recuo e pontos cotados; TIN com delaunator (ISC), curvas e superfície 3D; ficha do terreno no menu Tabelas. **Fica de fora:** curvas importadas de DXF e corte/aterro
- [x] M5.2 Ferramentas que ficaram fora do MVP: Vão, Eixo, Rampa, Escadas L/U, Componente personalizado, Fase/demolição, Região, Cota de nível
  - Feito: vão, eixo, rampa, escadas reta/L/U, região e cota de nível em planta; fase/demolição segue nas Propriedades (M2.9). **Fica de fora:** componente personalizado e cobertura; escada e rampa em corte com guarda-corpo
- [x] M5.3 Tabelas e quantitativos + exportação CSV/XLSX (ADR-038)
  - Feito (ADR-054): quadro de áreas, esquadrias, acabamentos, quantitativos e ficha do terreno, num diálogo com CSV e XLSX
- ~~M5.4 Exportar e importar SketchUp~~ movido para o M4.11 (ADR-037)
- [x] M5.5 Estilos humanizado e apresentação
  - Feito (básico): o estilo da vista escolhe os preenchimentos da planta. **Fica de fora:** estilos no PDF, texturas e sombras
- [ ] M5.6 PDF como base; editor de carimbo avançado; revisões de prancha
  - Feito: revisões de prancha (lista, emissão pelas Propriedades, tabela sobre o carimbo). **Falta:** PDF como base e editor de carimbo avançado
- [x] M5.7 Verificação de inconsistências; relatórios de projeto
  - Feito: Verificação do projeto no menu Tabelas, exportável como as tabelas (os relatórios são as próprias tabelas)
- [ ] M5.8 Idiomas adicionais (EN, ES)
  - Feito: seletor de idioma e catálogo EN completo. **Falta:** mergear o catálogo ES (PR #32 do Copilot) e completar as chaves novas do M5
- [ ] M5.9 Pacotes de conteúdo atualizáveis (com manifesto assinado)
- [x] M5.10 Comentários no projeto: marcador na vista, lista, ocultar; não saem em PDF nem na cópia limpa ([08](08-ux-ui.md) 2.2)
- [x] M5.11 Estrutura: fundação e coluna (treliça e contraventamento na V2)
  - Feito: pilar, coluna e sapata em planta, 3D e quantitativos. **Fica de fora:** viga
- [ ] M5.12 Push/pull básico, grupos e componentes livres (era o M2.8, ADR-048); começa pelo mini-spike de malha half-edge
- [ ] M5.13 Render fotorrealista (path tracing): luz física, reflexos e materiais PBR a partir de uma vista 3D, em segundo plano e cancelável (ADR-049; biblioteca a escolher, checar licença e CSP). **Passou para o M5C como M5C.7 (2026-12-24).**
- [x] M5.14 Plantas de demolição e construção (era o M3.3, ADR-049), sobre as fases do M2.9
- [ ] M5.15 Paredes em arco e aberturas de forma livre (arco, ogiva), em planta, corte e 3D (ADR-049; booleanas 3D só com ADR própria, ver ADR-047)
- **Aceite**: versão candidata a lançamento.

### M5B - Correções e testes [DECIDIDO pelo autor, 2026-12-23]
Marco depois da V1 para corrigir o que ficou errado ou diferente do esperado e testar com uso real. Vem antes do M6 e não renumera os marcos seguintes. **O autor preenche os itens ao longo do uso**; cada item diz onde está o problema (tela, ferramenta ou vista), o que acontece e o que era esperado. Claude classifica cada item (defeito, diferença de comportamento ou pedido novo), escreve primeiro um teste que reproduz o problema e só então corrige. Pedido novo vira item do roadmap, não deste marco.

**Correções** (o autor acrescenta)
- [x] M5B.1 Paridade com o design (ADR-053, 2026-12-23): Esc e inserção terminada voltam ao Selecionar; cursor e contorno de hover no Selecionar; Esc fecha uma janela de seleção recém-aberta; a ferramenta abre Propriedades com os padrões editáveis e o cartão de tipo com busca; Propriedades em seções; parede com comprimento e início/fim; Navegador em árvore (Projeto | Camadas, busca, pastas com contagem, Nova vista e Prancha); controles da vista 2D (Enquadrar funcionando, 3D) e da vista 3D (fechar/expandir, projeção e estilo, sol e sombras, cubo com bússola)
- [x] M5B.2 Parede selecionada: alças nas pontas e cotas temporárias (prancha "Ferramenta Parede") (feito 2026-12-24: alça em cada ponta, cota do comprimento e cotas livres de cada face e de cada ponta até a parede seguinte, em vermelho; clicar numa alça pega a ponta e o clique seguinte a solta, esticando a parede num comando. Desde 2026-12-24 (segundo bloco) também se arrasta: soltar longe do ponto de partida vale como o segundo clique, para a alça, o nome do ambiente e a janela de seleção)
- [x] M5B.3 Vistas 3D salvas no Navegador, câmera e foto da vista 3D (com as cenas do M2.7) (feito 2026-12-24: tipo de vista "3d" com câmera, projeção, estilo e sol; pasta Vistas 3D no Navegador; o botão Câmera cria "Vista 3D · NN" duplicando a vista atual, com aviso e chave para voltar à vista 3D livre. A exportação PNG saiu da barra e, desde o segundo bloco de 2026-12-24, fica em Arquivo › Exportar, junto com DXF, PDF, pranchas e SketchUp)
- [x] M5B.4 Sol arrastável no arco e norte pelo anel da vista 3D (feito 2026-12-24: mostrador do sol com o sol arrastável no arco das 6 às 18 h e o norte girado pelo anel, gravado no projeto)
- [x] M5B.5 Renomear e menu "…" nas linhas do Navegador (feito 2026-12-24: dois cliques ou Renomear no menu "…", que também duplica e exclui vistas, pranchas e pavimentos, cada ação num comando)
- [x] M5B.6 Vista 3D: as faces da parede tremem (dois planos no mesmo lugar); a parede deve ficar lisa (feito 2026-12-23: viés da sombra, profundidade ajustada às câmeras e polygonOffset nas faces)
- [x] M5B.7 Cursor do Selecionar: sempre a seta, como no ícone (sem a mão sobre o elemento) (feito 2026-12-23)
- [x] M5B.8 Projeto modelo no menu Arquivo: abre o projeto base do design (pranchas "Planta baixa · desenho vetorial no padrão", "Planta baixa · padrão de desenho (default)", "Corte · referência principal", "Fachadas · referência principal", "3D padrão e 3D com plano de corte · referência" e "3D com plano de corte móvel · protótipo"). O que não sair igual é defeito do programa e é corrigido: cores e hachuras, esquadrias com espessura, batente, moldura e painéis na planta, nomes e áreas dos ambientes (parcial 2026-12-23: Arquivo › Projeto modelo abre a planta do pavimento tipo com dois apartamentos espelhados, eixos, ambientes, mobiliário e guarda-corpo; esquadrias com batente, folha, peitoril, vidro e montantes; cor do corte #494949. Feito 2026-12-24: corte da parede num poché único, cores e penas do design (cor linear no WebGL), esquadria e objeto em cinza, nomes dos ambientes em negrito e maiúsculas, paginação de piso (espinha de peixe, placas), cotas em cadeia parciais e totais, letras dos eixos maiores, título, escala gráfica e norte, e as vistas do modelo: Corte A e B, fachadas frontal, posterior e lateral e Vista 3D · 01. Feito 2026-12-24 (segundo bloco): corte e fachadas conforme as tabelas "O que seguir" das pranchas de referência: só parede, laje, estrutura e terreno são preenchidos no corte; móvel, porta e janela cortados ou vistos ficam em contorno cinza fino; níveis à esquerda com triângulo, cota, nome e ligação tracejada; faixa de terreno (fina no corte, larga e cinza na fachada); laje de piso no modelo; vista de planta salva e duas pranchas A1 (A01 Planta baixa; A02 Cortes e fachadas) com carimbo e tabela de revisões preenchidos pelo projeto. Pontos em aberto: laje de cobertura e plano de corte no 3D (a laje de cima taparia o interior da Vista 3D · 01, e o 3D ainda não filtra pavimentos), cotas verticais e letras de eixo no corte, vidro #ebeff0 e faixa de sombra das esquadrias na fachada, que dependem de saber quais faces estão visíveis)
- [x] M5B.9 Ambientes: dividir um ambiente com uma linha oculta (com botão para mostrar essas linhas); arrastar o texto do ambiente dentro dele; dois cliques no texto editam o nome (feito 2026-12-23: ferramenta Separador de ambiente, botão Linhas ocultas; mover o nome é clique para pegar e clique para soltar, não arrastar)
- [x] M5B.10 Parede: aparece com a espessura desde o primeiro clique (hoje só o eixo aparece até o segundo clique) (feito 2026-12-23)
- [x] M5B.11 Girar: o clique no elemento já põe o centro no centro dele; mover o cursor gira até o segundo clique, ou digitar o ângulo (feito 2026-12-23)
- [x] M5B.12 Esquadria: a barra de espaço alterna os quatro lados (dobradiça e sentido) (feito 2026-12-23)
- [x] M5B.13 Cotas de referência ao inserir paredes, esquadrias e mobiliário e ao mover, como na seção "7 · Ferramentas: como desenhar, inserir e modificar"; revisar a seção inteira (parede, parede selecionada, porta, mobiliário, mover, girar, cota) (feito 2026-12-23 para parede, esquadria e mobiliário; revisar com o autor o resto da seção 7)
- [x] M5B.14 Guias e ímã: o fim da parede alinhado (ou quase) com o início de outra mostra a guia e puxa o ponto até ela, e solta quando o cursor se afasta; o mesmo nos nós das paredes; a esquadria é puxada para a parede a 10 cm dela (feito 2026-12-23; o puxão da esquadria até a parede usa 100 mm, VERIFICAR o padrão)
- [x] M5B.15 Cotas gerais do desenho em metros (em inglês, na unidade equivalente: pés e polegadas) (feito 2026-12-23)
- [x] M5B.16 Símbolos: ícone do design; ao clicar, as Propriedades mostram a lista de símbolos em blocos (elétrica, revestimento...), como no mobiliário (feito 2026-12-23: ferramenta única com os blocos Elétrica e Iluminação; norte, escala e legenda foram para Texto. Feito 2026-12-24: bloco Revestimento com etiquetas de piso, parede, forro e rodapé, o código dentro; mais seis etiquetas na issue #37 para o Copilot)
- [x] M5B.17 Propriedades de todos os elementos conforme "Propriedades · principais elementos do MVP" e "Parede com camadas e configurador de esquadrias"; dropdown de tipo (mobiliário, esquadria) conforme "Seletor expansível · estados e variações" (parcial 2026-12-24: cartão de tipo conforme o seletor, com "Biblioteca do projeto", linha de detalhe (espessura e camadas da parede), menu de categoria com contagem, busca, marca do tipo atual, rodapé "N de M tipos" e "+ Novo tipo", que copia o tipo e o aplica num só passo; seção "Composição · N camadas" da parede, com o material e a espessura de cada camada editando o tipo. Feito 2026-12-24: camadas com nome, função (núcleo, acabamento, isolamento) e preenchimento em corte (sólido, hachura, pontos, nenhum) desenhados na planta; adicionar, apagar e reordenar camadas; composição própria da parede ("Personalizada nesta parede", Salvar como tipo, Voltar ao tipo); miniatura do tipo com as camadas nas cores do material; configurador de janela: folhas uma a uma (abertura e largura, vazia = automática), até oito, bandeira com altura e abertura, "Folhas iguais", prévia frontal, e planta e 3D desenhando cada folha, montantes e travessa. Ponto em aberto: tipos de janela ("Salvar como tipo" da esquadria) e o configurador de porta)
- [x] M5B.18 Câmera e mouse: zoom e arrastar na vista 2D e na 3D (feito 2026-12-23: botão do meio arrasta, dois cliques no meio enquadram, zoom no cursor, órbita com o esquerdo no 3D)
- [x] M5B.19 Controles das vistas 2D e 3D numa barra só, como em "3 · Navegador, templates e vista 3D"; o cubo com norte, sul... gira junto com o modelo 3D (feito 2026-12-23; o botão Câmera cria a vista duplicada com câmera e sol desde 2026-12-24, ver M5B.3)
- [x] M5B.20 Abas de vistas e pranchas lado a lado conforme abre, que fecham e mudam de ordem ("6 · Janelas e vistas") (feito 2026-12-23)
- [x] M5B.21 Escada, rampa e guarda-corpo como ferramentas; materiais (parcial 2026-12-23: guarda-corpo novo, escada e rampa já existiam. Feito 2026-12-24: ferramenta Materiais com biblioteca de acabamentos de piso e parede; um clique no ambiente aplica o piso, que a planta desenha com sua paginação; piso e parede também nas Propriedades do ambiente. Feito 2026-12-24: piso e parede do ambiente no 3D (película fina na cor do acabamento, com vãos nas aberturas), nos quantitativos (piso por área, parede por perímetro × pé-direito; camadas da parede em m³) e o bloco Revestimento dos Símbolos (M5B.16))
- [x] M5B.22 Idioma espanhol na interface (feito 2026-12-23)

**Testes com o autor** (o que os testes automáticos não cobrem)
- [ ] Abrir no SketchUp um .skp exportado; rodar o corpus SKP e DXF real (`pnpm verify:corpus`)
- [ ] Gerar o conjunto de pranchas PDF de um projeto real (aceite do M3)
- [ ] Beta fechado com arquitetos e marceneiros (aceite do M4, M4.10)
- [ ] Leitor de tela e contraste (resto do M4.9)

- **Aceite**: lista de correções zerada ou com cada item restante adiado pelo autor; os testes com o autor feitos; nenhum teste automático novo falhando.

### M5C - Edifício, 3D e fidelidade às referências [DECIDIDO pelo autor, 2026-12-24]
Pedido do autor em 2026-12-24, depois do PR #38. Entra antes do M6, como o M5B, e não renumera os marcos. Referências: pranchas do canvas de design "Planta baixa · desenho vetorial no padrão", "Fachadas · referência principal", "3D padrão e 3D com plano de corte · referência", "3D com plano de corte móvel · protótipo", "3D artístico · dois estilos de maquete", "Render interno · referência", "A3 · Tela dividida com vista humanizada copy 2" e as imagens de referência do canvas (perspectiva do prédio de pavimentos tipo e axonometria explodida). Decisões nas ADR-055 a ADR-058. Ordem proposta: primeiro os defeitos de uso (M5C.1 a M5C.3), depois o 3D (M5C.4 a M5C.7), o edifício (M5C.8 a M5C.11) e a fidelidade dos desenhos (M5C.12 a M5C.15). O render fotorrealista é o M5.13, que passa a fazer parte deste marco (M5C.7).

**Defeitos de uso**
- [x] M5C.1 **Clique que não seleciona.** Com a seta do Selecionar ativa, o clique às vezes não seleciona nada e aparecem linhas e retângulos vermelhos (marcas de hover e de snap). O autor suspeita que estava ativa a aba de um corte enquanto a tela mostrava a planta. Esperado: a aba ativa e a vista desenhada são sempre a mesma; o clique seleciona o que está sob o cursor na vista mostrada. Fazer: reproduzir num e2e (abrir corte, voltar à planta, clicar), achar a dessincronia entre a aba e a vista da sessão, corrigir e deixar o teste. (Feito 2026-12-24.)
- [x] M5C.2 **Atalhos genéricos sempre ativos** (tabela do [08](08-ux-ui.md) seção de atalhos). Ctrl+Z e Ctrl+Y (e Ctrl+Shift+Z) desfazem e refazem também depois de editar um campo das Propriedades: hoje o foco fica no campo e o atalho vai para o campo. Completar Ctrl+C, Ctrl+X, Ctrl+V, Ctrl+D (duplicar), Ctrl+A, Delete e Esc no desenho, nas vistas 2D, no 3D e nas pranchas. Teste e2e por atalho. (Feito 2026-12-24.)
- [x] M5C.3 **Selecionar no 3D.** Clique escolhe o elemento sob o cursor (raio na cena até o primeiro sólido, que devolve o `source`); destaque no 3D; Propriedades do elemento; a seleção é a mesma da planta (selecionar num lado mostra no outro). Shift soma, Esc limpa, Delete apaga. (Feito 2026-12-24.)

**3D**
- [x] M5C.4 **Arestas só onde a forma dobra** (Ref3D: "arestas preto fino; silhueta mais grossa"). Paredes do mesmo material que se encontram parecem uma peça só: nenhuma linha no encontro, só nas arestas do conjunto. Fazer: unir as malhas por material e nível antes de calcular as arestas de feição (as que separam faces não coplanares), soldando vértices na tolerância; silhueta com traço mais grosso. (Feito 2026-12-24.)
- [x] M5C.5 **Estilos de render da vista 3D** (ADR-056), escolhidos na barra da vista e guardados na vista 3D: (Feito 2026-12-24. Pendente: terreno em camadas por curva de nível nas maquetes.)
  1. **Padrão, escala de cinza** (Ref3D): um cinza por direção da face (cobertura clara, fachada média, lateral escura), arestas finas pretas e silhueta mais grossa, vidro translúcido que deixa ver o piso, uma sombra chapada cinza clara no chão, fundo branco, cubo de vistas no canto.
  2. **Maquete A, papel e isopor** (RefMaquete): papel branco nas peças, balsa nas esquadrias, acrílico translúcido no vidro; terreno em camadas de isopor com degraus visíveis por curva de nível; um foco de estúdio, sombra marcada, leve brilho quente por dentro; fundo preto liso; perspectiva suave vista de cima, base inteira no quadro.
  3. **Maquete B, madeira** (RefMaquete): madeira escura nas peças verticais e clara em lajes e base; ripas e montantes como peças separadas; vãos vazados, sem vidro; terreno na madeira clara em platôs e degraus; luz difusa e quente, sombra longa e macia; fundo cinza quente em degradê; câmera quase axonométrica.
  4. **Realista** (A3 · Tela dividida com vista humanizada copy 2; Render interno · referência): rasterizado em tempo real com materiais PBR da biblioteca (madeira, concreto, linho, piso claro), sol do M5B.4 com sombras suaves e oclusão de ambiente, céu. É a prévia do render fotorrealista (M5C.7).
- [x] M5C.6 **Plano de corte no 3D** (Ref3D e Corte3DMovel; ADR-057): botão na barra da vista 3D; direção longitudinal, transversal ou horizontal; arrastar a alça do plano ou digitar a distância; o modelo é cortado conforme o plano avança e volta inteiro quando ele recua. O que o plano corta (lajes, paredes, escada, terreno) aparece em #505050 sólido; o prédio clareia para branco para o corte ler primeiro; móveis e portas do interior em linha fina cinza clara. A posição atual pode virar uma vista de corte (botão "Salvar como corte"). (Feito 2026-12-24. A alça de arrastar é, por ora, um controle deslizante no painel do corte; o campo mostra a distância a partir do mínimo do modelo.)
- [x] M5C.7 **Render fotorrealista** (era o M5.13; ADR-049 e ADR-056): path tracing a partir de uma vista 3D, em segundo plano e cancelável, com luz física, reflexos e materiais PBR; segue "Render interno · referência" (altura do olho, verticais retas, proporção 4:3, sol baixo e quente pela varanda, sombras suaves com contato marcado, tons quentes, sem pessoas). Biblioteca: three-gpu-pathtracer (MIT, sem rede; licença conferida na instalação). O resultado sai em PNG pelo Arquivo › Exportar. (Feito 2026-12-24. Biblioteca: three-gpu-pathtracer 0.0.31 com three-mesh-bvh 0.10.1 (MIT, versões fixas); essa versão exige WebGPU e, sem adaptador, o botão avisa e não renderiza. Imagem 1200×900 a 96 amostras (~1 min), salva pelo diálogo da foto. O corte da vista entra por elemento (aproximado).)

**Edifício**
- [x] M5C.8 **Pavimento tipo** (ADR-055): um pavimento pode ser declarado tipo e repetido em vários níveis; os elementos ficam guardados uma vez só, e editar em qualquer pavimento da série muda todos. O Navegador mostra "Pavimento tipo (×N)" com os níveis; um nível pode se desligar da série (vira cópia própria). Plantas, cortes, fachadas, 3D e quantitativos contam todas as repetições. (Feito 2026-12-24. Pendente: quantitativos ainda não multiplicam pela série.)
- [x] M5C.9 **Elementos que faltam no edifício:** elevador (novo elemento: poço que atravessa níveis, em planta com o X do poço e a porta de cabine, no 3D com cabine e portas), laje de cobertura (laje no último nível com platibanda), escada e rampa no projeto modelo (as ferramentas já existem desde o M5). (Feito 2026-12-24. Pendente: a laje cobre o vão da escada no núcleo.)
- [x] M5C.10 **Projeto modelo como edifício** (perspectiva do prédio e axonometria explodida das referências): térreo, a planta atual como pavimento tipo repetida (7 pavimentos, como na referência), cobertura com laje e platibanda, núcleo com escada e elevador, rampa de acesso e **terreno modelado** (pontos cotados e limite do lote, M5.1). Vistas: "Visão geral do edifício" (3D igual à perspectiva da referência: axonometria vista de cima, estilo padrão, sombra no chão, cubo de vistas) e "Pavimentos explodidos" (3D com os pavimentos afastados na vertical, como a axonometria explodida). Cortes e fachadas mostram todos os pavimentos com os níveis. (Feito 2026-12-24.)
- [x] M5C.11 **Escala gráfica como elemento** (ADR-058): hoje a escala do projeto modelo é um desenho explodido (linhas e textos soltos). Passa a ser um elemento `scale-bar` que se seleciona inteiro; nas Propriedades: forma (gráfica ou numérica, "1:50") e escala, com a lista das escalas usuais. O tamanho dos textos e dos traços da vista segue a escala da vista (ADR-058: altura no papel × escala). (Feito 2026-12-24.)

**Fidelidade dos desenhos**
- [ ] M5C.12 **Planta baixa igual a "Planta baixa · desenho vetorial no padrão"**: comparar lado a lado (captura do app × prancha) e corrigir cada diferença de layout e posição (cotas, eixos, títulos, nomes e áreas dos ambientes, mobiliário, esquadrias, norte e escala). O que faltar no programa é implementado. A lista das diferenças encontradas vai no PR. (Parcial 2026-12-24, PR feat/plan-fidelity: comparada lado a lado com a prancha e com "Planta baixa · padrão de desenho". Feito: paredes e esquadrias medidas na prancha; vidro duplo com montante em todas as janelas; portas com folha e arco contínuo; mobiliário branco que cobre a paginação do piso (o piso é desenhado numa camada abaixo dos preenchimentos); roupeiro com cabides; box que deixa ver o piso; cadeiras com encosto curvo sob a mesa; armário, TV, planta e shaft tracejado; símbolo do elevador sem diagonais; escada com o corte da planta (ponto no pé, seta até o corte e linha de quebra, sem "SOBE"); nomes em duas linhas quando não cabem; textos no tamanho da prancha; eixos só por fora; norte girado. Áreas saem da geometria e diferem até 3 % das da prancha (ex.: SUÍTE 9,66 × 9,72 m²). Pendente: dobra do lençol na cama, banquetas redondas, contorno duplo da escada e o mobiliário que a prancha não espelha entre os apartamentos.)
- [ ] M5C.13 **Fachadas iguais a "Fachadas · referência principal"**: contorno do volume principal com traço médio escuro e do volume recuado com traço fino claro; cada vão com moldura escura e esquadria interna cinza médio; vidro #ebeff0 liso; faixa de sombra no topo e na lateral do vão (sem sombra projetada longa); folhas móveis com tracejado em V para a dobradiça; paredes brancas; elevações empilhadas e alinhadas com o título sob cada uma; níveis vindos do modelo. Exige saber quais faces se veem: a elevação passa a projetar as faces voltadas para o observador, ordenadas pela profundidade, e a preenchê-las pelo material (vidro, esquadria, parede). (Parcial 2026-12-24: faces vistas preenchidas pelo material (parede branca, vidro #ebeff0, esquadria cinza), da mais distante para a mais próxima. Pendente: faixa de sombra do vão e tracejado em V das folhas.)
- [ ] M5C.14 **Corte completo** (resto do M5B.8): cotas verticais dos dois lados (parciais por pavimento e total por fora), letras dos eixos em cima e embaixo, nomes dos ambientes principais em maiúsculas, título e escala gráfica embaixo à esquerda; com o edifício (M5C.10), todos os pavimentos e a cobertura. (Parcial 2026-12-24, PR feat/plan-fidelity: cotas verticais dos dois lados; letras dos eixos em cima e embaixo, onde os eixos da planta cruzam a linha do corte; níveis com nome em maiúsculas, triângulo vazado e cota; título (nome da vista em maiúsculas) e escala gráfica embaixo à esquerda; casa de máquinas na cobertura e poço do elevador abaixo do térreo; Corte A passa pela escada e Corte B pelo lance, que aparece cortado e cheio. Pendente: nomes dos ambientes principais no corte, linha grossa do terreno no lugar do terreno modelado, fundações sob os eixos e portas em vista com o sentido de abertura tracejado.)
- [ ] M5C.15 **Espessuras e textos por escala** (ADR-058): pena por categoria e por escala, aplicada nas vistas 2D, nas pranchas e no PDF; textos com altura fixa no papel. (Parcial 2026-12-24: pena por categoria e por escala no PDF (vistas e pranchas), textos pela escala da vista. Pendente: espessura por escala na tela (hoje 1 px); tabela de penas HIPÓTESE (ADR-058).)


**Render realista e vegetação** (pedido do autor em 2026-12-24, depois do PR #40: "quero um render realista estilo do lumion [...] quero com vegetação realista tambem, mas talvez importando de uma biblioteca que permita isso. luz do sol realista. materiais realistas [...] uma renderização que não seja tão pesada e demorada [...] pesquise e já implemente tudo e documente". A imagem de exemplo citada não veio na mensagem; o ajuste fino espera por ela. ADR-059.)
- [x] M5C.16 **Render realista rápido** no botão da vista 3D, ao lado do fotorrealista:
  - céu físico com nuvens, que também ilumina a cena (PMREM);
  - sol com sombra suave e oclusão de ambiente (GTAO);
  - gramado até o horizonte com névoa leve;
  - supersampling 2×; PNG 1200×900 em segundos;
  - roda em WebGPU ou WebGL 2. (Feito 2026-12-24: 2 a 5 s no notebook do autor com o projeto modelo.)
- [x] M5C.17 **Vegetação**: novo elemento `vegetation` (ferramenta Terreno › Vegetação; espécie, altura, copa, semente e deslocamento nas Propriedades).
  - Planta: símbolo de copa.
  - 3D de trabalho: volume simples.
  - Render realista: árvores geradas pelo ez-tree (MIT) e tufos de grama no terreno.
  - O projeto modelo ganhou jardim: carvalhos, freixo e pinheiro no fundo, álamos a leste, arbustos na entrada.
  - (Feito 2026-12-24. O fotorrealista ainda usa o volume simples.)
- [x] M5C.18 **Materiais PBR** do render realista: reboco, concreto, tábuas, metal, tecido e gramado, com mapas de cor, rugosidade e normal procedurais. O acabamento da biblioteca dá a cor. (Feito 2026-12-24.)
- [x] M5C.19 **Política de ativos e licenças**: pesquisa de Poly Haven, TextureCan, Fab/Megascans, BlenderKit, Sketchfab, Unreal/Twinmotion e Blender (ADR-059, doc 07). Só CC0/MIT embutidos, nada baixado em uso. (Feito 2026-12-24.)
- [ ] M5C.20 **Ajuste pela imagem de referência** do autor (pendente: a imagem não chegou):
  - fundo de cidade ou HDRI CC0;
  - pessoas e carros, água;
  - reflexos em tela (SSR);
  - árvores glTF importadas;
  - vegetação no fotorrealista.
- **Aceite**: cada item com teste automático (unitário e, onde há interação, e2e) e captura do app comparada à prancha de referência no PR; o autor revisa as capturas.

### M7 - Visualização 3D avançada e render arquitetônico [DECIDIDO pelo autor, 2026-12-24]
Pedido do autor em 2026-12-24, depois do PR #41: "ainda está faltando muita qualidade no 3d. quero não só o render realista mas a navegação importante" e a especificação "M7 — Sistema Avançado de Visualização Arquitetônica 3D e Renderização Fotorrealista". Entra antes do M6, como o M5B e o M5C, e não renumera os marcos. Diagnóstico, arquitetura, critérios e limites no [14](14-visualization-3d.md); decisões nas ADR-060 e ADR-061. Prioridade do autor: arquitetura, qualidade do viewport, navegação e integração com o modelo.

**Navegação**
- [x] M7.1 **Mundo de colisão e caminhada** (puros, testados): piso e obstáculos em grade de 1 m, raios em três alturas, deslizamento, degraus de até 35 cm; WASD e setas, Shift, Q e E, arrastar para olhar, roda para a velocidade, altura do olho, voo livre, Esc. Concluído em 2026-12-24.
- [x] M7.2 **Controles no viewport**: alternar Orbitar e Caminhar na barra da vista 3D, teclado na órbita, transições suaves no cubo de vistas, enquadrar e vistas salvas; ajuda dos controles na tela. Concluído em 2026-12-24 (F para enquadrar ficou de fora; o duplo clique do meio enquadra).

**Viewport ao vivo (A)**
- [x] M7.3 **Viewport realista em tempo real** (`render3d/src/live/`): `WebGPURenderer` com WebGL 2 de reserva, céu, PMREM, sombras, texturas, árvores e grama do render; seleção; laço sob demanda; sólidos unidos por material; carregamento progressivo. Concluído em 2026-12-24: o estilo Realista troca o canvas (a câmera passa de um motor ao outro); shaders compilados antes de desenhar.
- [x] M7.4 **Qualidade e desempenho**: níveis baixo, médio, alto e automático; resolução dinâmica; perda de contexto; queda para o viewport de trabalho sem WebGPU nem WebGL 2. Concluído em 2026-12-24: o automático detecta GPU integrada pelo nome do adaptador.

**Ambiente**
- [x] M7.5 **Dia e noite**: hora de 0 a 24 h, crepúsculo, noite com as luminárias como luzes e janelas acesas; exposição. Concluído em 2026-12-24, com brilho do céu na hora azul e à noite.
- [x] M7.6 **Clima e vento**: limpo, parcialmente nublado, nublado, neblina e chuva (nuvens, sombra, névoa, gotas, superfícies molhadas); vento na vegetação; transições suaves; guardados na vista 3D. Concluído em 2026-12-24.

**Materiais e ativos**
- [ ] M7.7 **Biblioteca de materiais**: acabamento do ambiente no sólido e no material (porcelanato e cerâmica com juntas, espinha de peixe, cimento queimado, pinturas, pedra, metal, tecido, vidro); escala, orientação, resolução por qualidade. Parcial em 2026-12-24: acabamentos do ambiente (peças com junta, espinha de peixe em réguas, brilho e relevo); pendentes a resolução por qualidade e as receitas novas de concreto, pedra e metal. Em 2026-12-25 o M8.3 trouxe concreto, pedra e metal com texturas reais (CC0); fica pendente só a resolução por qualidade.
- [x] M7.8 **Biblioteca de ativos**: registro com categoria, licença e níveis de detalhe; palmeira; elemento `site-asset` (flores, ornamentais, pedras, banco, poste, balizador, floreira) com ferramenta, propriedades, planta e 3D; instâncias. Absorvido pelo M8 em 2026-12-25 (M8.2 a M8.6): o elemento passou a ser `library-object` (ADR-062).
- [x] M7.9 **glTF CC0 embutido e importação GLB do usuário** (parser próprio em worker, entrada hostil). Absorvido pelo M8 em 2026-12-25 (M8.4 e M8.8, ADR-063).

**Render arquitetônico (B)**
- [x] M7.10 **Predefinições Rascunho, Padrão, Alto e Ultra** com acumulação de quadros (antisserrilhado e sombra macia), mais o fotorrealista; menu na barra da vista. Concluído em 2026-12-24 (tempos no doc 14, seção 7).

**Fechamento**
- [x] M7.11 Testes, capturas comparadas, medições de tempo, documentação do que ficou pronto e limites. Concluído em 2026-12-24 (capturas e tempos no relatório do bloco, doc 13).
- **Aceite**: [14](14-visualization-3d.md) seção 9.

### M8 - Biblioteca de conteúdo e realismo visual [DECIDIDO pelo autor, 2026-12-25]
Pedido do autor em 2026-12-25, depois do M7: "Após concluir e validar a M7, quero iniciar a M8 — Biblioteca de Conteúdo e Realismo Visual", uma biblioteca no nível de Lumion e Twinmotion, com ativos "reais, utilizáveis, [com] licenças verificadas e efetivamente integrados ao software", sem placeholders, e árvores com "geometria, folhas, materiais e, quando possível, animação de vento". Entra antes do M6, como o M7, e absorve o M7.8 e o M7.9. Arquitetura, números e limites no [14](14-visualization-3d.md) seção 6; decisões nas ADR-062 e ADR-063.

**Conteúdo**
- [x] M8.1 **Pipeline de conteúdo** (`tooling/content/`, `pnpm content`): fontes com lock de MD5, download por curl, mapas em WebP, modelos pelo glTF Transform com variantes, três níveis de detalhe (meshoptimizer), quantização e texturas WebP; geradores próprios de palmeiras, folhagens, cerca viva e buxinho. Concluído em 2026-12-25 (refazer tudo do cache leva cerca de 5 min e sai igual byte a byte).
- [x] M8.2 **Catálogo** (`@grafita/content`): 275 entradas validadas por Zod (tipo, categoria, etiquetas, nomes em três idiomas, fonte, autores, licença, miniatura, bytes, variantes, contorno, triângulos, vento, variação, luz, montagem); pesquisa por prefixo de palavra sem acento. Concluído em 2026-12-25.
- [x] M8.3 **Materiais PBR**: 147 em 14 categorias (madeira, piso de madeira, concreto, cimento queimado, pedra, mármore, granito, porcelanato, cerâmica, metal, vidro, pintura, tecido, outros acabamentos); 140 com mapas de cor, normal, ORM (oclusão, rugosidade, metal) e altura, de ambientCG e Poly Haven (CC0); vidros, espelho e pinturas próprios. No viewport ao vivo e no render; o forro ganha material. Concluído em 2026-12-25.
- [x] M8.4 **Modelos 3D**: 121 modelos com 263 variantes (113 do Poly Haven, CC0; 8 gerados) e 7 espécies do ez-tree (MIT). Vegetação: 39 modelos (9 árvores, 3 palmeiras com coqueiro, 10 plantas ornamentais, 5 arbustos, 7 flores, 5 gramados) mais as 7 espécies, com ipê-amarelo e ipê-roxo floridos. Mobiliário 32, iluminação 12 (acendem à noite), decoração 16, paisagismo 13, urbanos 9. Concluído em 2026-12-25.

**No modelo e na tela**
- [x] M8.5 **Elemento `library-object`** e ferramenta **Biblioteca**: planta com um clique (ou várias espalhadas num clique), objetos com dois cliques para orientar, altura pela montagem (mesa, parede, teto); propriedades (modelo, variante, escala, elevação, semente); planta pelo contorno real e 3D de trabalho com volume simples. Concluído em 2026-12-25.
- [x] M8.6 **Desenho em tempo real**: instâncias por modelo, variante, nível e material; nível de detalhe pela fração da tela; carregamento do mais perto ao mais longe; cache de modelos; vento na GPU; variação da vegetação em escala, giro, tom e posição (espalhar). No viewport ao vivo e no render realista. Concluído em 2026-12-25.
- [x] M8.7 **Painel Biblioteca** na barra lateral: seções, categorias, pesquisa, favoritos, miniaturas, ficha (fonte, autores, licença, medidas, triângulos, mapas) e prévia 3D que gira. Concluído em 2026-12-25.
- [x] M8.8 **Importar** modelo GLB (leitor próprio em worker, entrada hostil) e material (imagem como mapa de cor), sem mudar o motor de render. Concluído em 2026-12-25 (mapas normal e de rugosidade e tamanho do material importado: a interface fica para depois; o modelo já os aceita).
- [x] M8.9 **Cenas de demonstração** interior e exterior (Arquivo › Abrir demonstração), cada uma com duas vistas 3D realistas salvas. Concluído em 2026-12-25.

**Fechamento**
- [x] M8.10 Testes, validação visual, medições de desempenho e documentação. Concluído em 2026-12-25 (relatório no doc 13).
- **Aceite**: abrir as duas demonstrações, inserir pela biblioteca uma árvore, uma palmeira e um sofá, aplicar um porcelanato no piso, importar um GLB e uma imagem como material, e ver tudo no viewport realista e no render.

### M9 - Vegetação tropical e iluminação natural [PROPOSTO pelo autor, 2026-12-25; POC em andamento]
Objetivo: vegetação que pareça natural, com volume e integrada à luz da cena, no nível de Lumion e Twinmotion, sem novo motor (mesmo three.js r188, mesmos motores ao vivo e de render do M7). Referência: residência tropical com palmeiras, copas densas, arbustos, forrações, gramado, sol e profundidade atmosférica. Ponto de partida: auditoria de iluminação e vegetação (2026-12-25) e experimento V1 (E1 e E2). Decisões em ADR-064.

**POC (primeira entrega)**
- [x] M9.1 **Folhas**: translucidez, luz por trás e wrap lighting em TSL, iguais para todas as folhas GLB (o ez-tree saiu na ADR-065) (`realistic/gpu/foliage-light.ts`). Não é transparência: o alphaTest e as texturas continuam. Concluído em 2026-12-25.
- [x] M9.2 **Volume das copas**: normais dobradas para fora de um elipsoide da copa, gravadas na geometria (instancing as gira com cada árvore). Concluído em 2026-12-25.
- [x] M9.3 **Luz do dia por HDRI**: dois céus fotografados CC0 em EXR (nascer do sol e meio-dia, Poly Haven) iluminam a cena de dia com tempo limpo, com o sol recortado, porque a luz direcional continua sendo o sol e as sombras. Céu físico, noite e nublado não mudam (`realistic/gpu/daylight.ts`, `@grafita/content` DAYLIGHT_SKIES). Concluído em 2026-12-25.
- [x] M9.4 **Plantio por área** (`editor/library/plant-scatter.ts`): espécies misturadas por peso, espaçamento, densidade, variação de escala, rotação e variante, com semente. Base para pintar vegetação, zonas e jardins por parâmetros. Concluído em 2026-12-25.
- [x] M9.5 **Biblioteca de teste**: mais uma árvore de copa densa (island_tree_03), urtiga e musgo (Poly Haven, CC0), além das palmeiras, árvores, arbustos, gramas e pedras do M8. Concluído em 2026-12-25.
- [x] M9.6 **Cena de validação** "jardim tropical" (Arquivo › Cena de demonstração), com a mesma câmera salva às 8 h e ao meio-dia. Concluído em 2026-12-25.

**Próximas etapas**
- [ ] M9.7 **Desempenho da vegetação densa**, o bloqueio principal: na cena de validação, com cerca de 400 plantas, a primeira imagem leva de 37 a 51 s e a órbita roda a cerca de 3 fps. Itens: compartilhar o grafo de vento entre modelos (hoje é um shader por modelo); impostor como último nível; corte por distância; densidade por nível de qualidade; texturas da vista ao vivo limitadas a 512 px.
- [ ] M9.8 **Palmeiras de qualidade**: o Poly Haven não tem palmeiras, e o Stuffin3D (CC0) não tem palmeira confirmada. **Teste do coqueiro em 2026-12-25 (ADR-064):** frondes em cartões com imagens próprias (fronde verde, seca, tronco), em três variantes (jovem, alta e touceira), com 3,8 a 9 mil triângulos. Falta: mapa combinado de normal e espessura da folha, só se a medição aprovar (critérios no doc 05, "Vegetação por cartões"; atlas de 4096 px descartado); calibrar a cor e a luz, aplicar o mesmo método à palmeira-imperial e à areca, e fazer a fronde ondular no vento. *Desde 2027-01-02, palmeiras novas seguem o M13 (ADR-087).*
- [ ] M9.9 **Calibrar a luz**: tom azulado no render com HDRI, nível e cor do céu fotografado contra o sol, exposição. Variação de tom por instância nas folhas.
- [ ] M9.10 **Sombra e atmosfera**: sombra que acompanha a câmera ou em cascata no exterior; neblina de distância mais azulada (perspectiva aérea); GTAO no nível médio.
- [x] M9.12 **Vegetação por curadoria do autor, de qualquer clima (ADR-065)**: plantas criadas por ele ou modelos CC0 prontos escolhidos por ele. saíram o elemento `vegetation`, o ez-tree, as 7 espécies, os geradores antigos e os 40 modelos de vegetação do Poly Haven (o M9.5 deixa de valer). O coqueiro por cartões é a única planta. Recorte do fundo das frondes refeito por croma (as sombras cinzas da nervura e da borda ficavam opacas) com erosão de 1 px; luz das folhas mais forte (transmissão 0,6, luz por trás 1,5). Concluído em 2026-12-25.
- [x] M9.13 **Ferramenta Figuras**: grade de miniaturas no painel Propriedades, uma por variante; cada clique insere a variante escolhida. Miniaturas desenhadas pelo pipeline. Concluído em 2026-12-25.
- [x] M9.14 **Método A e forrações (ADR-066)**: jacarandá, abeto, *Didelta*, antúrio, samambaia e urtiga do Poly Haven convertidos em cartões (folhas curvas ou cachos fotografados); grama-bermuda, grama alta e musgo como materiais do terreno, escolhidos em "Cobertura do terreno". Pontos em aberto: abeto mais claro e macio que o original e cartões escuros no abeto seco; repetição do quadrado da grama vista de longe; os tufos 3D são mais escuros que a forração e não mudam de cor com ela. Concluído em 2026-12-26. **Método A e as 6 plantas saíram no M9.15 (ADR-067)**; as forrações ficam.
- [x] M9.15 **Biblioteca de vegetação própria (ADR-067)**: saem os 90 modelos do Poly Haven (objetos do M8 e as 6 plantas do M9.14) e o método A. Entram 13 espécies pelo método do coqueiro, com imagens do autor: *Beccariophoenix*, areca-bambu, licuala, fícus, tipuana, oliveira, carvalho, pândano, dracena-vermelha, buxinho, bananeira, bromélia guzmânia e orelha-de-cordeiro. Recorte novo do fundo branco (sombra separada da folha, ilhas e furos limpos, borda com a cor da folha), também no coqueiro. Geradores de galhos, rosetas, leques e superfície podada. Cenas de demonstração refeitas (interior com mobiliário paramétrico). Pontos em aberto: tamanhos das espécies VERIFICAR com fonte botânica; o buxinho de perto ainda mostra a superfície podada; bananeira e plantas sem vento (categoria "planta"). Concluído em 2026-12-27.
- [ ] M9.11 Testes de aceite, relatório no doc 13 e PR do bloco.
- **Aceite**: na cena "jardim tropical", ao vivo e no render, as copas têm volume e brilho contra o sol, a luz do dia vem de céu fotografado, e a órbita fica acima de 30 fps no nível automático.

### M10 - Refinamento de uso, edição no 3D e maquete de papel [DECIDIDO pelo autor, 2026-12-29]
Pedido do autor em 2026-12-29, depois do M9: "crie um novo m de refinamento para ser feito agora". Entra antes do M6, como os anteriores, e não renumera os marcos. As pendências do M9 (M9.7 a M9.11) continuam abertas e esperam este marco. Comportamento de tela no [08](08-ux-ui.md) seção 2.3; maquete de papel, estilo Branco e pavimento isolado no [14](14-visualization-3d.md) seções 13 a 22; decisões nas ADR-068 a ADR-078. O diagnóstico abaixo vem da leitura do código e de um teste no app com o projeto modelo em 2026-12-29. Ordem: planta (M10.1 a M10.4), 3D (M10.5 a M10.9), pintura (M10.10 a M10.13), estilos e pavimento isolado (M10.14 a M10.21), estilo Brutalista (M10.22 a M10.24), estilo Jardim (M10.25 a M10.27), estilo Monocromático (M10.28), estilo Preto e branco (M10.29), estilo Suave (M10.30), estilo Sálvia e pavimentos de baixo (M10.31 e M10.32).

**Dois blocos [DECIDIDO pelo autor, 2026-12-29]**, cada um com o seu PR; o primeiro começa depois do merge do PR #43:

| Bloco | O que entra | Subentregas |
|---|---|---|
| **1 · Uso e edição** | defeitos da planta; selecionar, mover, modificar e pintar no 3D; Padrão cinza; pavimento isolado; saída do Aramado | M10.1 a M10.14, M10.20, M10.21 |
| **2 · Estilos** | maquete de papel, Branco, Brutalista, Jardim, Monocromático, Preto e branco, Suave, Sálvia com os pavimentos de baixo | M10.15 a M10.19, M10.22 a M10.32 |

O M10.33 (fechamento) vale para cada bloco. O passe de linhas do M10.21 fica no bloco 1 porque quase todos os estilos do bloco 2 dependem dele. No bloco 2, o tema completo do M10.24 vem antes dos estilos 2D.

**Planta: defeitos de uso**
- [x] M10.1 **Linhas vermelhas com o Selecionar.** Causa: o motor de snap (`snapper`, `session-working.ts`) roda para toda ferramenta. Com o Selecionar parado, ele procura pontos alinhados ao cursor em x e em y e desenha as duas guias (`snap-align.ts`), que só servem para desenhar. Ele também desloca o ponto do clique para o snap, o que pode selecionar o vizinho. Fazer: cada ferramenta declara se usa snap; o Selecionar só o liga enquanto arrasta uma alça ou um nome. Teste: mover o cursor com o Selecionar não gera guia nem marcador, e o clique usa o ponto real; ao arrastar uma alça, as guias aparecem. **Feito:** cada ferramenta declara se usa snap (`Tool.snaps`).
- [x] M10.2 **Piso da porta com a cor do piso.** Causa: a planta pinta o vão da porta de branco (`gapFill`, tom `paper`), e o ambiente usa o tom `room`. Fazer: o vão recebe o tom do ambiente em todos os estilos de planta; folha e batentes continuam brancos com contorno. Entre dois ambientes não há linha nova no vão. As janelas não mudam. Teste: nenhum preenchimento `paper` cobre o vão da porta; captura comparada nos três estilos.
- [x] M10.3 **Hachura de piso só em área molhada.** O ambiente ganha "Área molhada" nas Propriedades (campo opcional, `RoomProps`): automático, sim ou não. Os ambientes que não são molhados perdem a paginação na planta, nas pranchas, no PDF e no DXF; o material continua no 3D e nos quantitativos. Automático [PROPOSTO]: pelo nome do ambiente (banho, banheiro, lavabo, cozinha, área de serviço, lavanderia), com a lista por idioma nos dados. Teste: suíte sem linhas `floor`, banho com; arquivo antigo abre sem migração.
- [x] M10.4 **Piso: destaque, clique e dois cliques.** Passar o mouse sobre um piso não destaca nada, nem hachura nem contorno; os outros elementos continuam com destaque. Um clique seleciona o piso inteiro (contorno e tom leve, sem acender as linhas da hachura). Dois cliques entram no elemento. Vale para ambiente e para piso (`floor`). Renomear por duplo clique continua só sobre o nome do ambiente (M5B.9). Teste: hover vazio sobre o piso, um clique seleciona, dois entram, Esc sai.

**3D: selecionar e editar**
- [x] M10.5 **Destaque da seleção no estilo Padrão.** Diagnóstico: o clique no 3D já seleciona (as Propriedades mudam), mas no estilo Padrão (cinza), o inicial, nada muda na vista. No Realista o destaque aparece. Por isso o botão parece não funcionar. Achar por que o tom de `applySelection` não chega à tela e corrigir em todos os estilos: tom e contorno na cor de seleção. Teste: comparação de pixels antes e depois do clique, em cada estilo. **Feito:** a seleção tinge o sólido e ganha contorno azul no passe de linhas, em todos os estilos.
- [x] M10.6 **Hover e cursor no 3D.** O elemento sob o cursor ganha contorno (exceto pisos, como no M10.4); o cursor acompanha a ferramenta. O raio roda no máximo uma vez por quadro e para durante a órbita. Meta: abaixo de 4 ms no projeto modelo (1.644 sólidos), com BVH se for preciso (three-mesh-bvh já está no projeto). **Feito:** 0,9 ms por quadro no meio e 2,2 ms no p95 no projeto modelo. Um pavimento tipo fechado contorna inteiro.
- [x] M10.7 **Ferramentas no 3D.** Hoje a sessão só recebe pontos da planta: com Mover ativo, o clique no 3D apenas seleciona. O 3D passa a entregar à ferramenta o elemento, a face, o ponto e o pavimento atingidos (ADR-068). Ferramentas que só fazem sentido na planta avisam na linha de dica. **Feito:** `editor/space/`: o raio vira ponto da planta na altura do ponto de base. No 3D funcionam mover, copiar, rotacionar, escala, espelhar, matriz e materiais.
- [x] M10.8 **Mover no 3D.** Dois cliques (base e destino) ou arrastar. Horizontal por padrão, com os snaps da planta; setas travam o eixo (direita X, esquerda Y, para cima Z), como no SketchUp; valor digitado; prévia durante o movimento; um único passo de desfazer. Porta e janela deslizam na parede hospedeira; móveis e objetos andam no piso. Na vertical muda a cota do elemento (`baseOffset`, elevação), quando ele tem uma. Copiar e Rotacionar usam o mesmo caminho. **Feito:** comando novo `liftElements` para a altura (de 10 em 10 mm; digitado, exato). Arrastar um elemento já selecionado também move com o Selecionar.
- [x] M10.9 **Modificar no 3D.** Alças no elemento selecionado: pontas e topo da parede (comprimento e altura), largura e altura de portas e janelas, espessura da laje. Cada alça é um comando já existente. Empurrar e puxar faces livres fica fora (M5.12). **Feito:** parede (duas pontas e topo), porta e janela (dois lados e altura), laje, piso e forro (espessura), pilar (altura). Arrasta de 10 em 10 mm; digitado, exato.

**Bloco e pintura no 3D**
- [x] M10.10 **Entrar no bloco.** No 3D, um clique num pavimento tipo ou num grupo seleciona o bloco inteiro; dois cliques entram nele; Esc ou clique fora sai. Dentro, só o bloco em edição fica opaco: o resto, inclusive as outras repetições, fica esmaecido e não recebe clique. Uma faixa diz "Editando: Pavimento tipo (×N)". O `Solid` passa a dizer de que pavimento é cada repetição (hoje só leva o id do elemento). Teste: entrar, editar uma parede, ver a mudança em todas as repetições, sair. **Feito:** o resto fica com 12% de opacidade (com 25% o miolo do prédio atrapalhava); a faixa fica embaixo, porque o alto da vista já tem a barra e as vistas salvas.
- [x] M10.11 **Balde de tinta.** Escolhido o material em Materiais, o cursor no 3D vira um balde de tinta com a amostra do material. Clique pinta a face sob o cursor, com prévia no hover. Shift pinta todas as paredes do ambiente; Alt captura o material da face; Esc encerra. A ferramenta continua ativa entre cliques. Atalho B. **Feito:** nos estilos sem acabamento a vista passa ao sombreado enquanto o balde está ativo, e o tom da seleção some para não alterar a cor.
- [x] M10.12 **Material por face.** Hoje só o ambiente guarda material (piso, forro e todas as paredes juntas), então não há como pintar uma parede só nem a fachada. Modelo novo na ADR-069, com comando invertível, validação e teste com arquivo antigo. Quantitativos somam as faces pintadas. **Feito:** `wallMaterials` no ambiente, `leftMaterial` e `rightMaterial` na parede, `finish` nos demais ([04](04-bim-data-model.md)).
- [x] M10.13 **Pintar dentro do bloco.** Num pavimento tipo é preciso entrar com dois cliques antes de pintar; a dica avisa. Pintar uma parede pinta a mesma parede em todas as repetições (o elemento é guardado uma vez só, ADR-055). Teste: pintar no 3º pavimento e conferir a cor em todos.

**Estilos do 3D**
- [x] M10.14 **Sai o estilo Aramado** do menu, dos textos e do renderizador. Vistas salvas com `wireframe` continuam abrindo e passam a aparecer no Padrão: o valor fica aceito na leitura (regra 8). Teste com uma vista antiga.
- [x] M10.15 **Terreno da maquete em curvas de nível**: placas de isopor empilhadas, uma por curva, com borda reta e contorno suave, base espessa e recorte sob o edifício ([14](14-visualization-3d.md) seção 13.2). Resolve a pendência do M5C.5 para as duas maquetes. **Feito:** `terrainPlates` em `geometry`, com até 40 placas; a base do edifício apoia numa placa de papel-cartão. A Maquete de madeira usa o mesmo terreno.
- [x] M10.16 **Materiais e luz da maquete de papel**: papel-cartão, balsa, acrílico e isopor com textura e relevo, luz de estúdio, fundo preto ([14](14-visualization-3d.md) seções 13.3 e 13.4, ADR-070). **Feito:** no motor ao vivo; botão "Câmera de maquete" (lente longa, guardada na vista). As plantas viram árvores de bolinhas de papel. Com plano de corte ou em axonométrica, o motor de trabalho assume com a paleta simples.
- [x] M10.17 **Cena de validação da maquete**: edifício de oito níveis com fachada em grelha, escada visível, caixa de cobertura e terreno inclinado, com a câmera da referência salva. Comparação lado a lado com a imagem no PR. O projeto modelo também ganha relevo no terreno (hoje é quase plano). **Feito:** Arquivo › Cena de demonstração · maquete. 54 fps na órbita. O terreno do projeto modelo já tem desnível, que as placas mostram.
- [ ] M10.18 **Outros estilos de 3D**: o autor vai enviar outras imagens de referência. Nada a implementar até elas chegarem; cada uma vira um item aqui e uma ficha no [14](14-visualization-3d.md). As duas primeiras chegaram em 2026-12-29 e viraram o M10.19.
- [x] M10.19 **Estilo Branco** ([14](14-visualization-3d.md) seção 14, ADR-071), novo item no menu de estilos, guardado na vista 3D como `white`: **Feito,** menos o creme só nos muros externos: o modelo não diz qual parede é externa.
  - tons quase brancos por tipo de elemento, sem as cores dos acabamentos; vidro claro e translúcido; vegetação em silhueta oliva acinzentada;
  - aparência de ilustração, igual à referência isométrica: um tom por direção de face, linha fina cinza-clara, sombra chapada, fundo branco. Vale na axonométrica e na perspectiva, sempre no viewport de trabalho;
  - tampa do plano de corte clara neste estilo (hoje é sempre `#505050`).
  - Testes: paleta completa para todo `SolidMaterial`; mesma aparência nas duas projeções; vista salva abre no mesmo estilo; captura ao lado da referência isométrica.
- [x] M10.20 **Pavimento isolado em isométrica** ([14](14-visualization-3d.md) seção 15, ADR-071): ver um pavimento tipo sozinho, sem os outros. **Feito:** `Scene3d.level`; escada, rampa e elevador cortados no topo do pavimento.
  - No menu da vista 3D, "Pavimentos" ganha **Isolado**, com a lista de níveis; no Navegador, o menu do pavimento ganha **Isolar no 3D**, que já abre em axonométrica, no ângulo isométrico e enquadrado.
  - `deriveSolids`, os objetos da biblioteca e as luminárias já aceitam o filtro `levels`; falta a vista passá-lo e a `Scene3d` guardá-lo.
  - Sem forro nem laje de cima, para ver o interior; paredes na altura inteira (decidido pelo autor em 2026-12-29). Escada e elevador só no trecho do pavimento.
  - Vale para qualquer pavimento e qualquer estilo. Editar ali muda toda a série (ADR-055).
  - Testes: só os sólidos do nível escolhido, uma vez cada; sem forro; isolar uma repetição dá o mesmo desenho da origem; nível apagado volta a mostrar todos; vista salva reabre isolada.
- [x] M10.21 **Padrão cinza refinado** ([14](14-visualization-3d.md) seção 16, ADR-072), igual às duas referências do autor: **Feito:** 34,9 ms por quadro no projeto modelo contra 33,6 ms antes (+4%).
  - contorno externo forte (cerca de 2 px, quase preto) e linhas internas finas, cinzas e suaves; hoje todas saem com o mesmo preto;
  - linhas sem serrilhado, que enfraquecem quando o edifício está longe;
  - tons da cobertura, das fachadas, do vidro, da sombra e do fundo conforme a tabela medida nas imagens;
  - fazer antes do M10.19, que usa o mesmo passe de linhas, e junto do M10.5 (destaque da seleção).
  - Testes: classes de linha, tons médios dentro da tolerância, tempo de quadro; captura ao lado das referências.

**Estilo Brutalista** ([14](14-visualization-3d.md) seção 17, ADR-073), para 3D, corte e planta: papel creme, corte preto contínuo, tons feitos de linhas
- [x] M10.22 **Brutalista no 3D**: papel com grão, contorno e linhas pretas, hachura presa às superfícies em três densidades, sombra no chão em traços, coberturas claras com pontilhado, grade de piso, tampa do corte preta. Depende do passe de linhas do M10.21. Testes: densidade constante com a distância, tons médios, vista salva. **Feito.** As pessoas do M10.27 aparecem em silhueta.
- [x] M10.23 **Corte com perspectiva**: o plano cortado fica em escala e o que está atrás foge para um ponto; projeção nas Propriedades do corte, ponto de fuga arrastável, linhas vetoriais sobre imagem de tons, linha de solo e horizonte. Testes de geometria na seção 17.5. A projeção vem primeiro (testável sozinha), depois o estilo. **Feito:** a imagem de tons tem 2.560 px na tela e 4.096 px no PDF. O chão atrás sai com a grade de piso em perspectiva, no lugar das linhas até o horizonte; os tracinhos sob a linha de solo ficaram fora.
- [x] M10.24 **Brutalista na planta e na elevação**, com tema completo por estilo (fundo, linhas, textos, espessuras) e **PDF e pranchas lendo o tema**; hoje eles ignoram o estilo da vista. Testes: mesma cor na tela e no PDF; os outros estilos não mudam na tela. No PDF, eles passam a sair com as cores do próprio estilo. **Feito:** a opção "Fundo na impressão" tira o papel do PDF.

**Estilo Jardim** ([14](14-visualization-3d.md) seção 18, ADR-074; nome provisório), para planta, corte e 3D: arquitetura branca, vegetação ilustrada em verdes
- [x] M10.25 **Jardim no 3D e nas vistas 2D**: arquitetura branca com linha fina, quase sem sombra, terreno em manchas de verde, duas famílias de verde por espécie. Depende do passe de linhas (M10.21) e do tema completo (M10.24). Testes: paleta, vista salva, mesmo tema na tela e no PDF. **Feito.**
- [x] M10.26 **Figuras ilustradas das plantas**: três desenhos por variante (de cima, de lado, a 35°), em polígonos com 3 ou 4 tons, gerados pelo pipeline a partir dos modelos do autor. São as mesmas plantas do Realista. Substituem o símbolo genérico e a caixa do corte neste estilo. Testes: 126 desenhos presentes, limite de vértices, resultado igual ao refazer, orçamento de tamanho do pacote. **Feito:** 126 desenhos em 594 KiB, gerados por `pnpm content`.
- [x] M10.27 **Entourage**: por enquanto **só pessoas** (decidido pelo autor em 2026-12-29), em versões simples desenhadas por Claude com base nas referências; de lado e de cima; elemento próprio, na ferramenta Figuras; aparece nos estilos ilustrados, fora de quantitativos e dos estilos técnicos; opção "Só nesta vista". Testes: comandos e desfazer, visibilidade por estilo e por vista, arquivo antigo. **Feito:** 8 figuras, no grupo Pessoas da ferramenta Figuras.

**Estilo Monocromático** ([14](14-visualization-3d.md) seção 19, ADR-075; nome provisório), para 3D, corte e planta: tudo em tons de uma cor
- [x] M10.28 **Monocromático**: linhas, faces, cortes e textos derivados de uma cor base; padrão azul `#173289`; controles de cor e de força do preenchimento; cor no projeto, com opção por vista; linhas de ligação entre pavimentos explodidos. Depende do M10.21 e do M10.24; usa as figuras do M10.26 e do M10.27. Testes na seção 19.5. **Feito.** As linhas de ligação são opção da vista nos outros estilos.

**Estilo Preto e branco** ([14](14-visualization-3d.md) seção 20, ADR-076; nome provisório), só para planta, corte e elevação
- [x] M10.29 **Preto e branco**: fundo branco, linhas pretas finas, cortado em preto cheio, móveis em cinza-claro, sem cor nem sombra. É o estilo Apresentação refeito, com o mesmo valor salvo. O Técnico continua o padrão. Depende do M10.24; é o primeiro estilo a fazer depois dele, por ser o mais simples. Testes na seção 20.5. **Feito.**

**Estilo Suave** ([14](14-visualization-3d.md) seção 21, ADR-077; nome provisório), só para planta, corte e elevação
- [x] M10.30 **Suave**: fundo cinza bem claro, cortado em branco com contorno cinza, móveis quase brancos com linha fina, textos em cinza, sem hachura nem sombra. Valor novo `soft` no estilo da vista. O contorno do cortado é um só: paredes que se encontram não mostram linha na junção. Depende do M10.24; vem logo depois do Preto e branco. Testes na seção 21.4. **Feito.**

**Estilo Sálvia** ([14](14-visualization-3d.md) seção 22, ADR-078; nome provisório), só para planta, corte e elevação
- [x] M10.31 **Sálvia**: terreno em cinza-esverdeado, área construída quase branca, cortado claro com contorno quase preto, móveis em cinza médio, vegetação em linha cinza fina. Valor novo `sage` no estilo da vista. Usa o contorno unido do M10.30, o tema completo do M10.24 e as figuras do M10.26. Testes na seção 22.5. **Feito:** parede cortada em branco.
- [x] M10.32 **Pavimentos de baixo apagados na planta**: hoje `derivePlan` desenha um pavimento só. A planta passa a poder mostrar, em tom apagado, o que se vê olhando para baixo: coberturas, varandas, terreno e vegetação. Opção da vista, ligada por padrão só no Sálvia; não recebe clique nem snap. Regras na seção 22.3. **Feito.**

**Fechamento**
- [x] M10.33 Testes, medições de desempenho, textos nos três idiomas, capturas, relatório no doc 13 e PR do bloco. Bloco 1 fechado em 2026-12-29 (PR #45); bloco 2 em 2026-12-29. Só o M10.18 continua aberto, à espera de novas referências.
- **Aceite**: no projeto modelo, o mouse passeia pela planta sem linhas vermelhas; só as áreas molhadas têm hachura; no 3D, clicar destaca, mover move, dois cliques entram no pavimento tipo e pintar uma parede ali muda todos os pavimentos; a cena de validação na Maquete de papel é aprovada pelo autor ao lado da referência; o pavimento tipo isolado, no estilo Branco, o Padrão cinza, o Brutalista (3D, corte e planta), o Jardim, o Monocromático, o Preto e branco, o Suave e o Sálvia, também. Cada bloco responde só pelos seus itens.

**Pontos a confirmar (sigo com o padrão indicado se o autor não disser outra coisa)**
1. Varanda conta como área molhada? Padrão: não.
2. Dois cliques no piso "entram no elemento": padrão, liberam o contorno (piso) ou o material e a paginação (ambiente) para edição.
3. Uma parede que passa por dois ambientes: padrão, pintar só o trecho do ambiente clicado.
4. Vegetação e entourage: padrão, as plantas são as mesmas do modelo, com desenho por estilo; pessoas e objetos são entourage, um elemento à parte ([14](14-visualization-3d.md) seção 18.2).
5. Nomes dos estilos Jardim, Monocromático, Preto e branco, Suave e Sálvia. Padrão: estes.
6. O estilo Apresentação vira o Preto e branco? Padrão: sim.
7. Legenda de ambientes numerados, como numa das referências. Padrão: fica fora do M10.
8. Parede cortada no Sálvia: branca (duas das três referências) ou cinza (a outra)? Padrão: branca.
9. Piscina: o modelo não tem elemento de água, que aparece em duas referências. Padrão: fica fora do M10.

Decidido pelo autor em 2026-12-29: o estilo Branco é um só, baseado na referência isométrica (M10.19); no pavimento isolado as paredes ficam na altura inteira (M10.20); as figuras são só vegetação e pessoas, em versões simples (M10.26 e M10.27).

### M11 - Cena de fim de tarde, água, luz artificial, corte e ocultação [DECIDIDO pelo autor, 2026-12-31; em andamento desde 2026-12-31]
Pedido do autor em 2026-12-31, depois do M10. Entra antes do M6 e não renumera os marcos. Referências do autor, só na máquina dele: `arq/externo fim de tarde` (6 imagens), `arq/plano de corte` (2 imagens) e `arq/blocos sketchups` (14 arquivos). Análise das imagens, luz, água, reflexos e aceite no [14](14-visualization-3d.md) seções 23 a 27; tela no [08](08-ux-ui.md) seção 2.4; decisões nas ADR-079 a ADR-083. Um bloco, um PR. Ordem: corte e ocultação primeiro (independentes e úteis para montar a cena), depois os sistemas, por fim a cena.

**Plano de corte no 3D**
- [x] M11.1 **Plano como na referência**: retângulo com contorno azul fino e preenchimento azul translúcido, maior que o modelo, com um botão redondo na borda que se arrasta. O lado removido some por completo: faces, arestas, vegetação, figuras, objetos importados e a sombra deles. Tampa do corte preta no estilo Padrão (hoje `#505050`). Testes: nenhum pixel do lado removido, nos dois motores; arrastar move o plano; captura ao lado das duas imagens.
- [x] M11.2 **Selecionar e ocultar o plano**: o plano recebe clique, como um elemento. "Ocultar plano" esconde retângulo e botão, e o corte continua. Volta pelas propriedades da vista. Campo opcional no corte da cena, guardado na vista salva. Testes: ocultar não muda a imagem do modelo; a vista reabre igual; arquivo antigo abre com o plano visível.
- [x] M11.3 **Corte nas propriedades da vista 3D**: seção "Plano de corte" (ligar, direção, posição, inverter lado, mostrar plano, salvar como corte). Saem o botão da barra do 3D e o painel flutuante. Hoje o lado que fica é fixo; inverter é novo.

**Ocultar elementos na vista**
- [x] M11.4 **Ocultar na vista**: um ou vários elementos selecionados, em planta, forro, corte, elevação ou 3D, pelo menu de contexto e por atalho. Somem só daquela vista, na tela, na prancha e no PDF. Comando invertível; quantitativos não mudam. Regras na ADR-080. Testes: a outra vista não muda; desfazer; apagar o elemento limpa a lista; as junções de parede e o ambiente continuam iguais. **Feito:** Atalhos EH (ocultar) e EU (reexibir).
- [x] M11.5 **Mostrar ocultos**: controle pequeno nas propriedades da vista, com a contagem ("Ocultos: 3"). Ligado, os ocultos aparecem em destaque e o resto fica meio transparente. Clicar num oculto permite reexibir; clicar num visível permite ocultar; "Reexibir todos". Modo de trabalho: não é salvo nem impresso. Testes: entrar, reexibir um, ocultar outro, sair. **Feito:** Atalho RH.

**Luz, céu e materiais**
- [x] M11.6 **Luz artificial editável** (ADR-081): spot com abertura, suavidade da borda, intensidade, temperatura de cor e direção; ponto; linha (fita e perfil de LED). Inserida pela ferramenta Figuras, como a vegetação, em planta ou no 3D. Predefinições: embutido de forro, spot orientável, espeto de jardim, arandela, pendente, abajur, balizador, luz de piscina, fita. As luminárias que o modelo já tem usam o mesmo sistema. Hoje toda luminária é um ponto igual, sem foco nem sombra. Testes: conversão de lúmens para candelas, comandos, arquivo antigo, escolha das luzes ativas.
- [x] M11.7 **Sombra e quantidade de luzes**: sombra só nas luzes mais importantes para a câmera, limite por nível de qualidade, sem piscar quando a escolha muda. Avaliar luzes agrupadas (`ClusteredLightsNode` do three.js). Medir antes de fixar os limites. **Feito:** Luzes agrupadas por região da tela. No máximo 6 luminárias com sombra: cada sombra é uma textura a mais em todo material, e acima de 16 o material não é desenhado.
- [x] M11.8 **Céu de fim de tarde**: azul em cima, faixa rosada no horizonte, nuvens finas violáceas, com o sol logo abaixo do horizonte. Hoje a hora azul é um degradê sem cor quente nem nuvens. O céu que se vê é o mesmo que ilumina e que aparece nos reflexos. Predefinição "Fim de tarde" no painel de ambiente. **Feito:** Céu por shader de cores próprias; não foi preciso HDRI.
- [x] M11.9 **Vidro e reflexos** (ADR-081): vidro que deixa ver dentro e fora e, ao mesmo tempo, reflete o ambiente aceso; piso e tampos com reflexo suave. Hoje só refletem o céu. Reflexo plano real na água e nos vidros principais, reflexo em tela nos demais, traçado no render fotorrealista. **Feito:** Reflexo plano na água e no maior vidro (2 no nível alto); os demais refletem só o céu. O reflexo em tela de pisos e tampos ficou de fora.
- [x] M11.10 **Luz rebatida no interior**: o forro e as paredes da referência são claros pela luz que rebate no piso, o que o motor ao vivo não calcula. Comparar iluminação em tela (`SSGINode`) com grade de sondas (`LightProbeGridNode`) e ficar com a que couber no tempo de quadro; reserva: luz de preenchimento por ambiente. **Feito:** Nenhuma das duas técnicas: luzes de rebatimento calculadas das luminárias, mais baratas. É aproximação.
- [x] M11.11 **Materiais da cena**: madeira do piso e dos móveis, linho e bouclê, metal escuro, reboco quente, pedra do deck, granilite ou concreto do beiral. Usa os 150 materiais do catálogo; material novo só CC0 e só se faltar. Escala, relevo e brilho conferidos sob a luz quente.

**Água**
- [x] M11.12 **Elemento Piscina** (ADR-082): contorno livre, profundidade, nível da água, borda e revestimento interno. Recorta o terreno e os pisos. Aparece em planta, corte e 3D; área, volume e revestimento nos quantitativos. Testes: comandos, recorte, corte, quantitativos, arquivo antigo.
- [x] M11.13 **Água em movimento**: cor, transparência, turbulência, tamanho e velocidade das ondas, reflexo e cáusticas. Predefinições: piscina azul, piscina turquesa, espelho d'água escuro, lago. Movimento só na água, calculado na GPU, com limite de quadros e opção de pausar. A vegetação fica parada nesta cena.

**Cena de validação**
- [ ] M11.14 **Desempenho da vegetação** (é o M9.7, em aberto): a cena com 400 plantas roda a cerca de 3 fps, e a referência tem jardim denso. Sem isso a cena não é navegável. Inclui impostor ou corte por distância e densidade por nível de qualidade. O M9.9 e o M9.10 entram só no que a cena exigir. **Parcial (2027-01-02):** sombra do sol guardada, detalhe por distância e espelhos em rodízio. Na Iris Xe, com os blocos do autor: 30 fps na fachada, 27 no jardim e 22 no interior, abaixo da meta de 30. Faltam o impostor e os primeiros segundos depois de abrir, ainda travados.
- [x] M11.15 **Blocos do SketchUp com material**: importar os blocos do autor e trocar o material de cada grupo por um do catálogo. Hoje o `.skp` importado perde texturas, e a cor por grupo não aparece no 3D: tudo sai com o material "mobiliário". Falta também coordenada de textura; usar projeção por caixa. O limite de triângulos (500 mil) pode barrar algum bloco; se barrar, reduzir a malha na importação. **Feito:** Texturas do `.skp` continuam fora.
- [x] M11.16 **Casa da referência**: fachada de fundo, lateral, área gourmet interna e externa, piscina, espelho d'água, jardim e muro. O resto da casa é só volume. Cinco câmeras salvas, iguais às imagens. Escala da vegetação ajustada à referência. Composição e lista de blocos no [14](14-visualization-3d.md) seção 27. **Feito:** No repositório, com móveis do app; a versão com os blocos do autor fica só na máquina dele.
- [ ] M11.17 **Render das cinco câmeras** nos níveis Alto e Fotorrealista, lado a lado com as referências, e ajuste final de exposição e cor. **Parcial (2027-01-02):** o nível Alto foi corrigido (materiais sumiam por excesso de sombras; estourava a memória) e conferido na câmera do estar: 126 s na Iris Xe, antes 196 s. Faltam as outras quatro câmeras e o Fotorrealista, que recebe luzes, água e blocos mas ainda não foi conferido com esta cena.
- [x] M11.18 Testes, medições, textos nos três idiomas, relatório no doc 13 e PR do bloco.
- **Aceite**: o autor abre a casa, vê as cinco câmeras lado a lado com as imagens e as aprova; muda a cor e a turbulência da água e a abertura de um foco e vê o efeito na hora; corta a casa, oculta o plano e o corte continua; oculta uma parede no 3D e ela segue na planta; reexibe pelo modo de ocultos. Órbita acima de 30 fps no nível automático [HIPÓTESE, medir].

**Pontos a confirmar (sigo com o padrão indicado)**
1. A imagem do terraço com vista da cidade é de outro projeto. Decidido pelo autor em 2026-12-31: só para céu, luz e materiais; não reproduzir.
2. O autor enviou espreguiçadeiras, cortina de voil, pendente linear e mais um sofá em 2026-12-31. Guarda-sol e vasos grandes não vieram: ficam simples, feitos com as ferramentas do app.
3. Na primeira imagem do corte, uma torre passa acima do plano. Padrão: vale o texto do pedido, e tudo acima some.
4. Ocultar num pavimento tipo: padrão, oculta em todas as repetições.
5. Alcance: "igual à foto" vale para o render das câmeras salvas. Ao vivo, o objetivo é a mesma cena e o mesmo clima, com menos precisão de luz ([14](14-visualization-3d.md) seção 25).

### M12 - Projeto executivo completo [DECIDIDO pelo autor, 2026-12-31; não iniciado]
Pedido do autor em 2026-12-31: montar no software, igual às pranchas de `arq/executivo`, um apartamento real, e usar esse projeto como base dos filtros do executivo. São 5 pranchas A2 (E105 a E108 e E110). Conteúdo de cada prancha, filtros por planta e lacunas no [07](07-domain.md), seção "Projeto executivo de referência"; decisões nas ADR-084 a ADR-086. Usa o ocultar por vista do M11.4. **Dois blocos, dois PRs:**

| Bloco | O que entra | Subentregas |
|---|---|---|
| **1 · Plantas** | sistema de filtros, anotação por vista, chamadas, apartamento, plantas E105 a E107 | M12.1 a M12.12 |
| **2 · Vistas internas e marcenaria** | vistas internas, recortes, detalhes, marcenaria completa, E108 e E110 | M12.13 a M12.20 |

**Bloco 1: sistema**
- [ ] M12.1 **Filtros por planta (modelos de vista)**: cada categoria pode estar normal, em meio-tom ou oculta, e não só visível ou oculta como hoje. Categorias mais finas: louças e metais, marcenaria, eletrodomésticos, forro, paginação, projeções, etiquetas, cotas, chamadas. Regra por propriedade (ex.: fase "a demolir" em vermelho). Modelos prontos: Planta baixa técnica, Revestimentos, Forro, Elétrica, Luminotécnica layout, Luminotécnica cotas, Vista interna, Detalhe. O usuário edita, duplica e aplica. Testes: um caso por célula da tabela do doc 07; vistas antigas não mudam.
- [ ] M12.2 **Anotação por vista**: cota, texto e chamada pertencem a uma vista. Hoje ficam no nível e apareceriam em todas as plantas ao mesmo tempo. É a base de todo o resto. Duplicar a vista copia ou não as anotações, à escolha. Anotações existentes continuam em todas as plantas.
- [ ] M12.3 **Chamada** (linha com ponto e texto): ligada ao elemento, com texto da especificação dele ou livre; textos alinhados em coluna, sem cruzar linhas; várias pontas para um texto. Não existe hoje.
- [ ] M12.4 **Cotas do executivo**: várias cadeias paralelas geradas dos eixos e das faces, cotas internas, cota angular, unidade por vista (metros com duas casas; centímetros com uma casa nos detalhes) e textos pequenos que não se sobrepõem. Cota presa ao elemento.
- [ ] M12.5 **Pranchas**: vista posicionada e arrastada na folha, legendas e observações móveis, título com número da vista, marcas de dobra, linha de aviso acima do carimbo. Carimbo do software, com os campos da referência.

**Bloco 1: conteúdo das plantas**
- [ ] M12.6 **Apartamento base**: paredes por tipo (alvenaria, concreto, drywall), shafts, níveis, esquadrias com código próprio (hoje a numeração é só automática), porta faceada com painel, porta pivotante, soleiras, guarda-corpos, projeções de viga e de forro.
- [ ] M12.7 **Revestimentos**: paginação de 120 × 120 com ponto e sentido de início do piso; revestimento por trecho de parede; rodapé colorido por tipo; etiquetas de detalhe (piso, parede, forro, rodapé, soleira); tabela com grupo, código, modelo, marca, dimensão e metragem calculada. Hoje o acabamento só tem código e descrição.
- [ ] M12.8 **Forro**: áreas com tipo, material e pé-direito próprios num mesmo ambiente; sanca aberta e invertida, cortineiro (simples e iluminado), tabica de 5 cm, rodateto, ripado de MDF, recorte para chuveiro, exaustor, projeção de cassete; comprimento e área calculados. Também no 3D e no corte. Hoje o forro é um contorno com espessura.
- [ ] M12.9 **Elétrica**: símbolos que faltam (telefone interno e externo, antena, rede e HDMI conforme a legenda, caixa de ar-condicionado, exaustor), conferidos um a um; pontos agrupados em linha com alturas; circuitos nos interruptores (1C, 2C, 3C); a acrescentar ou manter em azul, a demolir em vermelho; legenda completa da prancha.
- [ ] M12.10 **Luminotécnica**: fita de LED por caminho livre, com comprimento calculado; ponto de alimentação; trilho, perfil, embutido e painel com especificação; circuito e comando. Uma planta de layout e outra de cotas do mesmo modelo. As luminárias iluminam o 3D pelo M11.6.
- [ ] M12.11 **Pranchas E105, E106 e E107** montadas e comparadas com as referências.
- [ ] M12.12 Testes, PDF, medições, relatório e PR do bloco 1.

**Bloco 2: vistas internas e marcenaria**
- [ ] M12.13 **Vistas internas**: marcador com até quatro direções, número da prancha dentro e nome da vista em cada seta (B1, B2...); limites tirados do ambiente; cotas, textos e chamadas no próprio corte ou elevação. Hoje cortes e elevações são só leitura.
- [ ] M12.14 **Recorte e detalhe**: limite de recorte por vista e detalhe em círculo (1:5 e 1:10) com chamada numerada que aponta para a prancha. O detalhe parte do modelo e aceita complementos em 2D (perfis, canaleta, tirante, massa), que ficam só nele.
- [ ] M12.15 **Marcenaria completa**: módulos empilhados, nicho, painel e tamponamento, gaveta interna, porta basculante, veneziana e de vidro com perfil, puxador cava, friso, espaço para eletrodoméstico, mesa retrátil, base em alvenaria; material por parte (caixaria, frente, tamponamento). Símbolo de abertura e nome de cada parte na vista. Hoje um armário tem uma fila de módulos e um material só.
- [ ] M12.16 **Bancadas, louças, metais e equipamentos**: bancada com rodopia, recortes e rebaixo; cubas, tanque, bacia, banheira, chuveiro, torneiras, acessórios; forno, micro-ondas, cooktop, coifa, geladeira, lava e seca, aquecedor; box, espelho e nicho. Com planta, elevação e 3D simples próprios, sem copiar modelo de fabricante; marca e referência são texto.
- [ ] M12.17 **Prancha da cozinha (E108)**: planta, seis vistas (B1 a B6), com frentes fechadas e com interior à mostra, e o detalhe da sanca. **Mais uma vista 3D da cozinha**, que a referência não tem e o autor pediu. Para isso, vista 3D salva passa a entrar em prancha; hoje só a isométrica do armário entra.
- [ ] M12.18 **Prancha dos sanitários (E110)**: lavabo e sanitário da suíte 1, com 2 plantas, 5 vistas e 5 detalhes.
- [ ] M12.19 **Modelo de projeto executivo**: filtros, pranchas, legendas e tabelas viram ponto de partida para projetos novos, sem os dados do apartamento.
- [ ] M12.20 Testes, PDF, medições, relatório e PR do bloco 2.
- **Aceite**: as 5 pranchas saem em PDF vetorial A2, comparadas uma a uma com as referências: mesmas vistas, escalas, cotas, símbolos, chamadas, tabelas e legendas, no carimbo do software. Mudar uma parede ou um ponto elétrico atualiza todas as pranchas. Trocar o modelo de vista transforma uma planta na outra.

**Pontos a confirmar (sigo com o padrão indicado)**
1. **Dados do cliente.** O repositório é público. Decidido pelo autor em 2026-12-31: a planta pode ficar pública, sem nomes de pessoas, cliente, escritório nem endereço. Assim: nomes, endereço, responsável e logo ficam fora dele; o projeto versionado se chama "Apartamento modelo", com suíte 1 e suíte 2. O autor preenche os dados reais na cópia dele.
2. Faltam a E109 (provavelmente o sanitário da suíte 2) e as anteriores à E105, como demolição e construção. Decidido pelo autor em 2026-12-31: ficam fora por enquanto; só as cinco enviadas.
3. As imagens têm cerca de 150 pontos por polegada e algumas cotas se sobrepõem. Padrão: ler o que der e listar as dúvidas. O DWG, o RVT ou o PDF original evitaria isso.
4. As pranchas têm valores que não batem (lista no doc 07). Padrão: o modelo tem um valor só, e as diferenças vão para o relatório.
5. Vermelho hoje quer dizer 220 V; na referência quer dizer "a demolir". Padrão: nos modelos do executivo vale a referência, e a tensão vai escrita.
6. Desde o M10.3 a paginação só aparece em área molhada. Padrão: os modelos do executivo a mostram em todos os ambientes; o resto não muda.
7. Marcas e referências de produtos. Padrão: entram como texto da especificação.

### M13 - Vegetação em série no Blender [DECIDIDO pelo autor, 2027-01-02; método pronto, produção não iniciada]

Objetivo: fazer muitas árvores realistas e leves, sempre pelo mesmo caminho. O método está no [05](05-geometry-and-rendering.md), "Árvores feitas no Blender: pipeline de referência" (ADR-087). Entra antes do M6 e não renumera os marcos. A **lista de espécies é do autor** [ABERTO].

- [x] M13.0 **Método e três plantas-piloto**: coqueiro alto, árvore tropical e bananeira alta, com três níveis cada, entrada própria no pipeline de conteúdo, troca de nível mais cedo na visão ao vivo e documentação. Concluído em 2027-01-02.
- [ ] M13.1 **Scripts no repositório** (`tooling/blender/`): trazer os scripts de hoje, separados por forma (palmeira, árvore de copa, folha grande), com a espécie em parâmetros e sem número solto. Um comando por espécie vai do esqueleto ao `.glb`. O Blender não entra como dependência do app nem do CI.
- [ ] M13.2 **Conferência automática**: o pipeline recusa planta fora das metas (triângulos por nível, tamanho do arquivo, cobertura do recorte nas reduções, nomes dos nós e materiais, origem e licença).
- [ ] M13.3 **Etapa de realismo na árvore tropical e na bananeira**: sombra pintada na cor, tom por folha, média e desvio da referência, vãos preservados de longe. Só o coqueiro passou por ela.
- [ ] M13.4 **Variantes**: jovem, adulta e velha, e duas ou três sementes por espécie, para um conjunto não parecer repetido.
- [ ] M13.5 **Espécies, lote 1**: escolhidas pelo autor, uma de cada forma que falta (por exemplo, arbusto, touceira, conífera).
- [ ] M13.6 **Espécies, lotes seguintes**, em ordem de uso em projeto.
- [ ] M13.7 **Refazer as 14 espécies antigas** pelo método novo, se o autor aprovar ao comparar lado a lado [ABERTO]. O id de cada modelo não muda, para os projetos salvos continuarem abrindo.
- [ ] M13.8 Medição com 300 árvores misturadas, relatório e PR.
- **Aceite**: uma espécie nova sai do estudo ao app só seguindo o doc 05, dentro das metas; 300 árvores misturadas a 45 fps ou mais na qualidade média (Iris Xe); o autor aprova cada espécie no app.

### M6 - Comercialização (decidido por último, depois do produto funcionar)
- [ ] M6.1 Decisões: pagamento e nota fiscal, hospedagem, stack do backend, preços e política (ADR-015, 018, 019)
- [ ] M6.2 Backend mínimo: contas, licença (ativação + tolerância offline), webhooks de pagamento
- [ ] M6.3 Landing page, checkout, mês grátis
- [ ] M6.4 Instalador assinado e auto-update
- [ ] M6.5 Termos, privacidade, LGPD, encarregado
- [ ] M6.6 Revisão de segurança, teste de invasão, plano de incidentes ([11](11-security-and-privacy.md) seções E e F)
- [ ] M6.7 Suporte, documentação de usuário, canal de feedback
- **Aceite**: pessoa fora do círculo assina, instala, usa e cobra funciona ponta a ponta.

### V2 - IA com normas (depois do lançamento; detalhar só então)
- Fichas contextuais de normas (base curada) + "o que pesquisar", como base da IA.
- IA de consulta e análise de normas, opcional. **Antes de qualquer código**: ADR de privacidade (o que sai da máquina, consentimento explícito, BYOK ou serviço próprio, redação), e atualização de CLAUDE.md regra 10 e [11](11-security-and-privacy.md).
- Demais itens V2 do [02](02-features-roadmap.md).

## Medição de velocidade [DECIDIDO]

O autor acredita que o prazo pode ser bem menor que a estimativa inicial (9 a 17 meses, ver [02](02-features-roadmap.md)). Para decidir com dados, e não com palpite:

1. **Registrar** ao fim de cada semana de trabalho: horas dedicadas, subentregas concluídas (com o tamanho P/M/G do plano), subentregas iniciadas e não concluídas, e o que atrasou e por quê.
2. **Reestimar** nos pontos de controle do [modo acelerado](#calendário-e-pontos-de-controle) (2026-12-24 e 2026-12-28), além do fim do **M0**. Se o ritmo não fechar o prazo-alvo, aplicar a ordem de corte em vez de baixar a qualidade. No modo acelerado, o registro é por dia, não por semana.
3. **Não mudar a qualidade para ganhar velocidade** no `core`, na geometria e na segurança; cortes de escopo seguem a lista de candidatos a corte do [02](02-features-roadmap.md).

| Semana | Horas | Concluído (IDs e tamanhos) | Pendente/atrasou | Estimativa total revista |
|---|---|---|---|---|
| 1 | | | | |

**Preparo desde o M0 para não ter retrabalho no M6**: a interface `LicenseService` existe desde o `M0-B6` com implementação "sempre liberado"; o app não tem contas, nem rede, nem telemetria até o M6.
