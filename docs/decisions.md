# Registro de decisões (ADR)

Uma entrada por decisão. Status: **Aceita** (aprovada pelo autor), **Proposta** (recomendação aguardando confirmação), **Aberta** (depende de spike ou de informação). Mudou uma decisão? Não apague: marque como **Substituída** e crie nova entrada, atualizando os documentos afetados.

Formato: contexto curto, decisão, consequência.

---

### ADR-001 - Aplicativo desktop local-first (Aceita)
Público trabalha offline e com arquivos grandes; um só desenvolvedor precisa de custo de servidor mínimo.
**Decisão:** Electron, Windows primeiro, arquivos locais. **Consequência:** backend pequeno; precisa de assinatura de código e auto-update. Ver [03](03-architecture.md).

### ADR-002 - Código web-first com camada de plataforma (Aceita)
**Decisão:** desenvolver como app web (Vite) e empacotar no Electron, com `PlatformServices` abstraindo arquivos/licença. **Consequência:** abre caminho para demo web futura; exige disciplina para não usar APIs do Electron direto na interface.

### ADR-003 - Modelo BIM é a fonte da verdade (Aceita)
**Decisão:** `core` independente de React, Three.js, Konva e Electron. Renderers só exibem dados derivados. Ver [03](03-architecture.md), [04](04-bim-data-model.md).

### ADR-004 - Toda alteração é um comando (Aceita)
**Decisão:** mutações via comandos invertíveis, agrupados em transações. **Consequência:** desfazer, versões e auditoria vêm do mesmo mecanismo; ferramentas da interface nunca editam o modelo diretamente.

### ADR-005 - Sem kernel geométrico próprio (Aceita)
**Decisão:** usar bibliotecas (Three.js, Manifold, Clipper2, earcut etc.), com checagem de licença obrigatória. Evitar GPL; evitar OpenCascade no início. Ver [05](05-geometry-and-rendering.md).

### ADR-006 - Sem IA até pelo menos a V2 (Aceita)
Custo e complexidade. **Decisão:** nenhum recurso de IA no escopo. Futuro possível: opcional, com chave de API do usuário. A camada de comandos mantém essa porta aberta.

### ADR-007 - Sem colaboração em tempo real (Aceita)
**Decisão:** compartilhamento assíncrono, estilo Revit simplificado, na V2. IDs estáveis e log de comandos preservam o caminho.

### ADR-008 - Normas como base curada offline, sem reproduzir texto (Aceita)
**Decisão:** pacotes de regras com valores, referência e resumos próprios; ficha de terreno preenchida manualmente; lista "o que pesquisar". Sem base municipal automática. Ver [07](07-domain.md).

### ADR-009 - Quantitativos automáticos, preços do usuário (Aceita)
**Decisão:** o app calcula quantidades e exporta tabelas; preços são inseridos pelo usuário. Bases de preço na V2.

### ADR-010 - Interoperabilidade: DXF e PDF no MVP, SKP na V1, DWG/IFC sob demanda (Aceita; alterada pelas ADR-036 e ADR-037: importação e exportação SKP no MVP)
**Decisão:** AutoCAD apenas 2D via DXF; SketchUp apenas 3D via SDK (importar como componentes, exportar como malhas). Revit/Archicad fora. Ver [06](06-integrations.md).

### ADR-011 - i18n completa desde o início; pt-BR primeiro (Aceita)
**Decisão:** separar idioma da interface, idioma dos documentos, unidades, moeda e jurisdição; entregar só pt-BR no MVP; EN/ES na V1 ou depois. Ver [03](03-architecture.md).

### ADR-012 - Convenção de idioma (Proposta)
**Decisão:** código, nomes de arquivo, commits e ADRs em inglês; conteúdo dos documentos e do CLAUDE.md em português do Brasil, com termos técnicos em inglês entre parênteses.

### ADR-013 - Unidades e coordenadas internas (Proposta)
**Decisão:** milímetros em ponto flutuante de 64 bits, Z para cima, radianos, tolerância global explícita. Conversão só na exibição.

### ADR-014 - Formato de arquivo: um único arquivo SQLite (Aceita)
Substitui a proposta anterior (ZIP + JSON). Revit e Archicad usam um único arquivo de projeto com cópia de trabalho, backups e recuperação; SQLite entrega isso com gravação incremental e atômica, abertura rápida de projetos grandes e tecnologia aberta.
**Decisão:** `.grafita` = banco SQLite com `schemaVersion`, migrações testadas, cópia de trabalho + salvar atômico + backups rotativos, versões nomeadas dentro do arquivo. Ver [04](04-bim-data-model.md).
**Consequência:** módulo SQLite nativo no Electron e SQLite WASM no navegador; criptografia por senha só na V2.

### ADR-015 - Licenciamento com ativação online e tolerância offline (Proposta; adiada para o M6)
**Decisão:** ativação vinculada a conta e máquina, checagem periódica, uso offline por janela de tolerância (14 dias sugeridos). Até o M5 só existe a interface `LicenseService` "sempre liberado".

### ADR-016 - Lançar MVP e V1 juntos (Aceita, com risco registrado)
**Decisão do autor:** lançar o MVP completo e a V1 para começar a divulgar e validar. **Mitigação proposta:** marcos M0-M5 e beta fechado em M4. Ver [02](02-features-roadmap.md), [10](10-risks-and-spikes.md).

### ADR-017 - Tecnologia de render 2D (Substituída pela ADR-039)
Konva, Three.js ortográfico ou PixiJS. **Decisão após spike S1.** A lista de primitivas 2D independente do renderer protege contra a escolha errada.

### ADR-018 - Stack do backend e hospedagem (Aberta, adiada para o M6)
NestJS vs mais leve (Fastify); PostgreSQL gerenciado; Brasil vs exterior. Decisão do autor: **só depois de o MVP funcionar**.

### ADR-019 - Provedor de pagamento, nota fiscal, preço e política comercial (Aberta, adiada para o M6)
Provedor brasileiro vs "merchant of record" internacional; Pix e cartão obrigatórios no Brasil. Decisão do autor: **só no final**.

### ADR-020 - Monorepo com pnpm workspaces (Aceita)
**Decisão:** `apps/` e `packages/` com regras de dependência impostas por lint. Estrutura em [03](03-architecture.md). Criação na Fase 5 (`M0-B1`).

### ADR-021 - Regras de segurança e privacidade obrigatórias (Aceita)
**Decisão:** as regras SEC-01 a SEC-41 de [11](11-security-and-privacy.md) são obrigatórias e fazem parte da definição de pronto. Princípio central: dados do usuário nunca saem da máquina sem consentimento explícito e ADR.

### ADR-022 - Padrões de qualidade de código (Aceita)
**Decisão:** TypeScript estrito, tipos com marca, uniões discriminadas, Zod como fonte de validação, portas e adaptadores, registro de definições, organização por funcionalidade, testes por camada, portões de CI, Storybook. Ver [09](09-quality-and-standards.md).

### ADR-023 - Comercialização por último (Aceita)
**Decisão do autor:** contas, licença, pagamento, hospedagem e preço só no marco M6. Até lá, o app não tem rede nem telemetria. Ver [12](12-implementation-plan.md).

### ADR-024 - Extensibilidade por registro de definições (Proposta)
**Decisão:** `ElementDefinition` e `Tool` registrados em vez de `switch` centrais. Ver [03](03-architecture.md).

### ADR-025 - Spikes antes da Fase 5 (Aceita)
**Decisão:** só dois spikes antes do produto: núcleo geométrico (S2) e render 2D (S1). Código descartável fica em `spikes/`, só com autorização do autor, após a Fase 3. Push/pull (S3) e DXF (S4) viram mini-spikes no início de `M2.8` e `M1.6`. Código de produto só após a Fase 4. Ver [12](12-implementation-plan.md).

### ADR-027 - Estimativa de prazo por medição de velocidade (Aceita; substituída em parte pela ADR-031)
**Decisão:** a estimativa inicial (9 a 17 meses em tempo integral, palpite) é revista com dados reais ao fim da primeira semana de implementação e do M0. Ver [12](12-implementation-plan.md). Os pontos de revisão passam a ser os da ADR-031.

### ADR-031 - Execução acelerada com rodadas autônomas e prazo-alvo (Aceita; prazo da V1 e SKP substituídos pela ADR-037; cadência substituída pela ADR-041)
**Contexto:** o autor quer entregar o mais rápido possível, com Claude fazendo a maior parte da implementação e o autor definindo tudo antes e revisando depois.
**Decisão do autor:**
- Prazo-alvo: MVP em 2026-12-31 e V1 em 2027-01-08.
- Rodadas contínuas, dia e noite, uma subentrega por rodada, cada uma numa branch própria com PR. Frentes paralelas em worktrees quando as dependências permitem. Claude não faz merge.
- Revisão em lote pelo autor de manhã, com uma lista única de problemas.
- Verificação autônoma obrigatória: golden files, E2E com captura de tela e corpus de arquivos reais (fora do git).
- Primeiro funcionar, depois refinar, com uma rodada de polimento por marco.
- Pontos em aberto não param a rodada: seguir o PROPOSTO ou a opção reversível e registrar no PR. A frente só para em decisões difíceis de reverter (formato do arquivo, segurança, licença, dados saindo da máquina).
- SKP e DWG completo saem do caminho crítico.

**Consequências:**
- O "seguir em ordem, uma subentrega por vez" vira "seguir dependências, com frentes paralelas".
- Pontos de controle em 2026-12-24 e 2026-12-28 aplicam a ordem de corte em vez de baixar a qualidade.
- Qualidade de `core`, geometria, formato de arquivo e segurança não muda.
- Beta externo e comercialização (M6) ficam fora do prazo-alvo [PROPOSTO].
- Ver [12](12-implementation-plan.md) (modo de execução acelerada) e [09](09-quality-and-standards.md) seção 5.1.

### ADR-032 - Definições de interação para o MVP (Aceita)
**Contexto:** fechamento das definições em 2026-12-17, antes do início da implementação.
**Decisão do autor:**
- **Esc** termina sequências (parede, cota em cadeia, polilinha) e mantém o que foi criado; Enter confirma o valor digitado.
- **Atalhos** no padrão do Revit e do AutoCAD, personalizáveis.
- **Cotas** com modos em cadeia e automática, identificação automática de extremos, linhas de referência e propriedades de traço, terminações e texto. A cota de nível tem os parâmetros usuais.
- **Carimbo padrão** baseado na prancha de referência do design, com logo PNG/JPEG no MVP. O desenho de divisões fica para a V1.
- **Estudo solar no MVP:** o usuário só define o norte; a latitude vem da cidade do projeto.
- **Extensão do arquivo:** `.grafita`.

**Consequências:** detalhes em [08](08-ux-ui.md) seção 2.2; [02](02-features-roadmap.md) e [12](12-implementation-plan.md) (M1.2, M1.5, M2.7, M3.5) atualizados; a ADR-014 passa a citar `.grafita`.

### ADR-033 - Escopo de corte, revisões, barra de título e comercialização (Aceita)
**Decisão do autor (2026-12-17):**
- **Nunca saem do MVP:** desenho, BIM básico, 3D, marcenaria e pranchas.
- **Escadas e cobertura** vão para a V1; **push/pull básico** sai do MVP se não der tempo. O autor ainda vai detalhar MVP e V1.
- **Revisões:** no MVP só versões nomeadas; revisões formais na V1.
- **Barra de título própria**, com os botões de janela nativos.
- **Booleanas** só em áreas 2D no MVP.
- **Comercialização (M6)** desacoplada do prazo da V1.

**Consequências:** [08](08-ux-ui.md) seção 2.2 e [12](12-implementation-plan.md) atualizados; substitui a ordem de corte proposta na ADR-031.

### ADR-034 - Comentários, desenho livre, tipo de planta e estrutura (Aceita)
**Decisão do autor (2026-12-17):** comentários no projeto na V1 (marcador na vista, lista, ocultar; locais, sem rede); desenho livre no botão Linha; "Planta de forro" sai de Nova vista e o tipo de planta vai para as propriedades da vista; Estrutura ganha fundação e coluna (V1), treliça e contraventamento (V2). **Pendente:** símbolos de instalações (elétrica, hidráulica). Ver [08](08-ux-ui.md) seção 2.2 e [12](12-implementation-plan.md) M5.10 e M5.11.

### ADR-036 - Importar e exportar por menu único; SKP no MVP condicionado a teste (Aceita; parte SKP substituída pela ADR-037)
**Decisão do autor (2026-12-17):**
- Importar e Exportar são menus únicos com lista de formatos, mostrando só os que funcionam.
- A importação SKP entra no MVP se um teste curto do SDK oficial passar: leitura técnica e termos de redistribuição. O teste tem prioridade baixa e não pode atrasar o caminho crítico. A exportação SKP fica na V1.
- Objetos 3D importados aparecem em planta, corte e elevação por contorno automático, com retângulo envolvente como fallback. O símbolo 2D próprio vai para a V1. O objeto é geometria fixa, com escala e materiais editáveis.

**Consequências:**
- Altera a ADR-010 na parte "SKP na V1".
- Atualiza [06](06-integrations.md), [08](08-ux-ui.md), [10](10-risks-and-spikes.md) S6 e [12](12-implementation-plan.md).

### ADR-037 - V1 em 2027-01-06, SketchUp no MVP e cronograma diário (Aceita; forma de ler/gravar SKP substituída pela ADR-040; data da V1 substituída pela ADR-041)
**Decisão do autor (2026-12-21):**
- Início da implementação em 2026-12-22, MVP em 2026-12-31 e **V1 em 2027-01-06** (antes 2027-01-08).
- **Importar e exportar SKP entram no MVP**, sem condição (nova subentrega M4.11). O teste M0-A4 continua, mas só para descobrir como fazer, não para decidir se entra.
- Cronograma por dia com data prevista e real em [13](13-schedule.md), com registro diário de ritmo.

**Consequências:**
- Substitui na ADR-031 a data da V1 e o item "SKP sai do caminho crítico"; substitui na ADR-036 a parte "importação SKP condicionada a teste, exportação na V1".
- Se os termos do SDK proibirem embutir a DLL no instalador, a decisão volta ao autor (licença). [VERIFICAR]
- Atualiza [02](02-features-roadmap.md), [06](06-integrations.md), [10](10-risks-and-spikes.md) e [12](12-implementation-plan.md).

### ADR-038 - Spikes reduzidos a um dia e tabelas na V1 (Aceita; item M0-A2 substituído pela ADR-039; M0-A1 e M0-A4 substituídos pela ADR-042)
**Decisão do autor (2026-12-21):**
- Os spikes cabem no primeiro dia, em paralelo: M0-A1 (geometria) até meio dia, só com junções L e T, uma porta, planta e um corte; M0-A2 (render 2D) até 2 horas, só Konva vs Three ortográfico; M0-A4 (SKP) até 2 horas, só leitura. O M0-A3 (fechamento) é eliminado: cada spike escreve a própria ADR curta.
- O que saiu dos spikes (junção X, elevação, linhas ocultas, hachura, seleção, PixiJS, exportação SKP) é testado dentro do produto, na subentrega que o usa.
- **Tabelas e quantitativos** ficam só na V1 (M5.3); o M3.7 sai do MVP.

**Consequências:**
- Risco: um problema de geometria pode aparecer no M2.2 ou no M3.1 em vez do M0. Se aparecer, a frente para e o plano é revisto no ponto de controle.
- Atualiza [02](02-features-roadmap.md), [10](10-risks-and-spikes.md) S1/S2, [12](12-implementation-plan.md) e [13](13-schedule.md).

### ADR-039 - Render 2D com Three.js, sem spike (Aceita)
**Decisão do autor (2026-12-21):** o render 2D usa **Three.js com câmera ortográfica**, o mesmo motor da vista 3D. O spike S1 (M0-A2) é eliminado; Konva e PixiJS ficam descartados.
**Motivos:** uma dependência só para 2D e 3D; GPU aguenta desenhos densos; espessura constante de linha e texto têm solução conhecida (linhas largas do próprio Three; troika-three-text, licença a checar); seleção e snaps são calculados no `core`, não no renderer.
**Consequências:**
- Substitui a ADR-017 e, na ADR-038, o item do M0-A2.
- A lista de primitivas 2D continua independente do renderer (regra 3): se o Three falhar, troca-se só o adaptador.
- O desempenho é verificado pelos benchmarks do M0-B10 (50 mil segmentos com texto, pan/zoom fluido), como teste normal, não como spike.
- Atualiza [03](03-architecture.md), [05](05-geometry-and-rendering.md), [10](10-risks-and-spikes.md), [12](12-implementation-plan.md) e [13](13-schedule.md).

### ADR-040 - SketchUp pelo OpenSKP; glTF/OBJ de segurança; SDK como plano B (Aceita; teste M0-A4 substituído pela ADR-042)
**Contexto (2026-12-21):** o SDK oficial da Trimble não está disponível para download público; o acesso depende de pedido e aprovação sem prazo, e pode ser revogado. O OpenSKP (MIT, TypeScript, sem SDK, feito por engenharia reversa) lê arquivos do SketchUp 3 ao 2021+ e grava nos formatos 2017 e 2021+.
**Decisão do autor:**
- **OpenSKP é o caminho principal** de importar e exportar SKP no MVP (M4.11), num worker isolado (SEC-21), atrás de um adaptador (porta `SkpReader`/`SkpWriter`), com versão fixada.
- **glTF/OBJ** sempre disponíveis como rota de segurança.
- **SDK oficial como plano B:** o autor pede acesso, mas nada espera por ele.
- O teste M0-A4 passa a ser com o OpenSKP: até 2 horas, cerca de 10 arquivos .skp reais do autor (versões diferentes e um grande), e um .skp gravado que abra no SketchUp.

**Riscos e mitigação:**
- Biblioteca nova (primeira versão em 2026-06, versão 1.11.0 em 2026-12-16), com um mantenedor principal: versão fixada, corpus de arquivos reais testado a cada atualização, cópia própria (fork) se for abandonada.
- Versão nova do SketchUp pode mudar o formato: o app continua funcionando com os formatos conhecidos; saídas são o fork, glTF/OBJ ou o SDK.
- SketchUp 2026 só testado com arquivos sintéticos pelo autor da biblioteca. [VERIFICAR com arquivo real]
- Memória em arquivos grandes (113 MB pede de 8 a 16 GB; 294 MB falha): limite de tamanho com aviso claro, progresso e cancelamento.
- Exportação: grupos viram componentes e algumas texturas especiais são aproximadas; aceito para o MVP.
- Engenharia reversa para interoperabilidade: confirmar com advogado antes de vender (M6). [VERIFICAR]
- Exige Node >= 22.12: o Electron 45.8.2 traz Node 24.24 (confirmado no M0-B6, 2026-12-22).
- Licenças das dependências (earcut, fflate, flatbuffers) checadas ao adicionar (regra 5). [VERIFICAR]

**Consequências:**
- Substitui na ADR-037 a forma de ler/gravar SKP (SDK em processo auxiliar); o SKP continua no MVP.
- SEC-26 (processo nativo do SDK) só se aplica se o plano B for usado.
- Atualiza [02](02-features-roadmap.md), [06](06-integrations.md), [10](10-risks-and-spikes.md), [12](12-implementation-plan.md) e [13](13-schedule.md).

### ADR-053 - Paridade com o design: Esc e inserção voltam ao Selecionar; Propriedades da ferramenta; Navegador em árvore; controles das vistas (Aceita)
**Contexto:** revisão do autor em 2026-12-23 comparando o app com as pranchas do canvas de design ("Propriedades dos principais elementos", "Seletor dentro de Propriedades", "Navegador do projeto", "Vista 3D", "Vista 3D · sol", "Ferramenta Parede"). **Decisão (M5B):**
- **Esc e fim de inserção:** Esc termina o que está em andamento **e já volta ao Selecionar** (antes: um segundo Esc). Uma ferramenta que termina uma inserção (porta, janela, móvel, armário, ambiente, mover etc.) também volta ao Selecionar. Ficam ativas até Esc só as cadeias (parede, linha, polilinha, cota em cadeia) e as ferramentas de repetição (aparar, estender).
- **Selecionar:** o cursor é a seta; sobre um objeto vira a mão e o objeto ganha um contorno azul claro (hover). As outras ferramentas usam a cruz.
- **Propriedades da ferramenta:** ao escolher uma ferramenta que insere elemento, o painel abre sozinho em Propriedades com o título do elemento e "Novo elemento", e os campos do que será criado são os padrões da ferramenta, editáveis antes de clicar. Tipo, família, símbolo e modelo de armário aparecem como **cartão de tipo** que abre uma lista com busca e grupos. A **biblioteca** (mobiliário e marcenaria) sai do Navegador e passa a ser esse cartão.
- **Propriedades do selecionado:** cabeçalho com o nome do elemento e "1 elemento selecionado"; campos em seções com título (Geometria, Restrições, Dimensões, Abertura, Posição, Fase, Organização...), rótulos pequenos, dois números por linha, unidade dentro do campo; listas de até três opções viram controle segmentado. A parede ganha comprimento e início/fim em X e Y. O filtro de fases sai da barra flutuante e vai para as Propriedades da planta (nada selecionado).
- **Navegador:** Projeto | Camadas; busca, "Ocultar pastas vazias" e "Recolher tudo"; árvore com contagem por pasta: Pavimentos, Vistas 2D (Plantas, Cortes, Elevações, Detalhes), Marcenaria (armários e seus módulos) e Pranchas; rodapé "Nova vista ▾" e "Prancha". Local, carimbo e revestimentos ficam em "Dados do projeto", recolhido, abaixo da árvore.
- **Vista 2D:** controles flutuantes no canto superior direito: Enquadrar (agora funciona) e "3D" (abre o 3D ao lado); legenda "N 1:50".
- **Vista 3D:** grupos de vidro no canto superior esquerdo: fechar e expandir/reduzir; menu "Projeção e estilo" (Axonométrica, Perspectiva; Porcelana, Sombreado, Aramado) e "Sol e sombras", que mostra a hora (06:00 a 18:00), o mês e a chave de sombras. Cubo de vistas com bússola no canto superior direito: faces Topo, Frente, Direita, pontos N/S/L/O e o centro para a isométrica.

**Fica para depois (pontos em aberto, reversíveis):**
- Alças nas pontas e cotas temporárias da parede selecionada.
- Pasta "Vistas 3D", câmeras salvas e o botão de foto da vista 3D (dependem das cenas salvas do M2.7).
- Arrastar o sol no arco e girar o norte pelo anel (hoje: barra de hora e campo Norte em Dados do projeto).
- Renomear na árvore e menu "…" por linha.

**Consequências:**
- Substitui em [08](08-ux-ui.md) seção 2.2 a regra "um segundo Esc sai da ferramenta"; complementa a ADR-030 (edição por propriedades).
- Itens registrados no M5B do [12](12-implementation-plan.md).

### ADR-054 - V1 (M5): elementos novos, terreno por TIN, tabelas no diálogo com CSV/XLSX, comentários fora das entregas (Aceita; o autor revisa no PR)
**Contexto:** bloco do M5 em 2026-12-23, num PR só (ADR-044). **Decisão:**
- **Elementos novos no `core`**, registrados como `ElementDefinition` (regra 4): pilar e coluna (`column`: retangular ou circular, material), fundação (`foundation`: sapata com topo e espessura), escada (`stair`: reta, L ou U, com virada à esquerda ou à direita e espelhada pelo transform), rampa (`ramp`), vão (`opening`, hospedado na parede como porta e janela), eixo (`grid-axis`, numerado sozinho), cota de nível em planta (`level-mark`), comentário (`comment`) e terreno (`terrain`). Região é a hachura de padrão `solid`. Fase/demolição continua nas Propriedades (M2.9), sem ferramenta própria.
- **Terreno (ADR-028):** o modelo guarda só o medido: limite do lote, recuo e pontos cotados. Superfície, curvas e malha são derivadas: triangulação de Delaunay com **delaunator 5.1.0 (ISC)**; os cantos do lote recebem a cota por média ponderada pelo inverso da distância; curvas por "marching triangles", limitadas a 100 mil segmentos. Curvas de nível importadas de DXF ficam para depois.
- **Tabelas (M5.3):** calculadas do modelo ao abrir, nunca guardadas; abrem num diálogo e salvam CSV (ponto e vírgula onde a vírgula é decimal, BOM UTF-8) ou XLSX (pasta mínima zipada com **fflate 0.8.4, MIT**). Texto que a planilha executaria como fórmula sai neutralizado. A exportação usa o canal `exchange:export-file` existente, com `csv` e `xlsx` no enum validado pelo Zod; caminho só pelo diálogo; nenhum canal novo.
- **Verificação do projeto (M5.7)** entra no menu Tabelas e usa o mesmo diálogo: regras próprias (ambiente aberto ou repetido, abertura fora da parede ou sobreposta, escada fora da regra de Blondel ou sem vencer o nível de cima, rampa acima de 8,33 % [VERIFICAR NBR 9050], ponto fora do lote).
- **Comentários (M5.10):** só aparecem na planta de trabalho; vistas salvas, pranchas e PDF os escondem sempre, e a cópia limpa os remove. Listados no Navegador.
- **Demolir e construir (M5.14):** opções de "Nova vista" que criam plantas gerais filtradas por fase; sem dado novo no arquivo.
- **Estilos (M5.5):** `humanized` e `presentation` entram em `VIEW_STYLES`; o estilo da vista aberta escolhe os preenchimentos da planta. O PDF continua com os preenchimentos técnicos.
- **Revisões (M5.6):** lista opcional na prancha (até 50), emitida pelas Propriedades com o próximo código (R00 → R01); as cinco últimas saem numa tabela sobre o carimbo.
- **Idioma (M5.8):** seletor na barra de título, guardado no armazenamento local da janela (nunca sai da máquina). O catálogo ES vem do PR #32 do Copilot.

**Fica para depois (pontos em aberto, reversíveis):** PDF como base e editor de carimbo avançado (M5.6), pacotes de conteúdo assinados (M5.9), push/pull e grupos (M5.12), render fotorrealista (M5.13), paredes em arco e aberturas livres (M5.15), componente personalizado e cobertura (M5.2), curvas de nível importadas de DXF, corte/aterro, estilos no PDF, textos desenhados da planta que só trocam de idioma ao reabrir o projeto, escadas e rampas em corte com guarda-corpo.

**Consequências:**
- Arquivos antigos abrem sem migração: os campos novos são opcionais e os enums só crescem. Arquivos com os elementos novos não abrem em versões anteriores.
- Atualiza [05](05-geometry-and-rendering.md) (licenças), [12](12-implementation-plan.md) e [13](13-schedule.md).

### ADR-055 - Pavimento tipo: elementos guardados uma vez, repetidos por nível (Proposta; o autor revisa no PR)
**Contexto:** pedido do autor em 2026-12-24 (M5C.8): pavimentos tipo que funcionem como um bloco, em que editar um muda todos, e a visão geral do edifício da referência. **Proposta:**
- O nível ganha um campo opcional `repeats`: o id do nível de origem da série. Os elementos ficam só no nível de origem; um nível com `repeats` não tem elementos próprios do pavimento tipo.
- Plantas, cortes, fachadas, sólidos do 3D e quantitativos **derivam** as repetições: cada nível da série desenha os elementos da origem, deslocados pela diferença de cota (regra 3: nada é copiado no arquivo).
- Editar num nível da série edita os elementos da origem (os comandos apontam para eles; as coordenadas em planta são as mesmas). Selecionar num nível repetido devolve o elemento da origem.
- "Desligar da série" é um comando que copia os elementos para o nível, com ids novos, e apaga o `repeats`; desfazer volta a série.
- Campo opcional validado por Zod: arquivos antigos abrem iguais; o `schemaVersion` só muda se a migração for necessária (decidir na implementação, com teste de migração).

**Consequências:** afeta [04](04-bim-data-model.md) (níveis), o Navegador (série com contagem) e os quantitativos (multiplicam pela série). Alternativa descartada: bloco 2D/3D inserido em cada nível, porque os elementos BIM (paredes hospedando portas, ambientes) não cabem num bloco.

### ADR-056 - Estilos de render da vista 3D e render fotorrealista (Proposta; o autor revisa no PR; **ajustada pela ADR-070**: maquete de papel no motor ao vivo e fim do aramado; **e pela ADR-072**: linhas e tons do padrão cinza)
**Contexto:** M5C.4, M5C.5 e M5C.7; referências Ref3D, RefMaquete, RefRender e "A3 · Tela dividida com vista humanizada copy 2". **Proposta:**
- O estilo é guardado na vista 3D: `grey` (padrão), `model-paper`, `model-wood` e `realistic`; os estilos atuais continuam lendo.
- **Padrão cinza:** cor por direção da face (cobertura, fachada, lateral) calculada da normal, sem depender de luz; arestas de feição em preto fino sobre as malhas unidas por material e nível (encontro de paredes do mesmo material sem linha); silhueta mais grossa; vidro translúcido; sombra chapada no chão por mapa de sombra; fundo branco.
- **Maquetes:** o mesmo modelo com paleta de materiais, luz e fundo próprios (papel e isopor; madeira). O terreno em camadas por curva de nível sai da triangulação do terreno (M5.1).
- **Realista:** materiais PBR do three.js (já no projeto) com sol, sombras suaves, oclusão de ambiente em tela e céu.
- **Fotorrealista (M5C.7):** path tracing numa vista 3D, progressivo, cancelável, sem rede. Escolhida: three-gpu-pathtracer 0.0.31 com three-mesh-bvh 0.10.1 (ambas MIT, versões fixas, sem rede, `eval` nem workers; aprovadas na checagem de licenças e registradas no doc 05). Essa versão exige WebGPU: sem adaptador, o botão avisa e não renderiza. Imagem 1200×900 a 96 amostras, em segundo plano, cancelável, salva como PNG.

**Consequências:** os renderizadores ficam em `render3d`, alimentados pelos mesmos sólidos derivados (regra 3). Atualiza [05](05-geometry-and-rendering.md).

### ADR-057 - Plano de corte no 3D por planos de recorte, sem booleana (Proposta; o autor revisa no PR; **controles e aparência substituídos em parte pela ADR-079**)
**Contexto:** M5C.6, Ref3D e Corte3DMovel. **Proposta:**
- O corte usa os planos de recorte da GPU do three.js: nada de booleana 3D (ADR-047), nada de dependência nova.
- As tampas do que foi cortado (#505050 sólido) saem por máscara de estêncil por sólido; o restante clareia para branco; móveis e portas do interior ficam em linha fina cinza clara.
- A vista 3D guarda o corte (`cut`: direção longitudinal, transversal ou horizontal, e distância); arrastar a alça ou digitar a distância muda só a vista, não o modelo.
- "Salvar como corte" cria uma vista de corte (M3.1) na posição do plano.

**Consequências:** a seleção no 3D (M5C.3) ignora o que está do lado recortado. Atualiza [05](05-geometry-and-rendering.md).

### ADR-058 - Escala gráfica como elemento; textos e penas por escala (Proposta; valores VERIFICAR com o autor)
**Contexto:** M5C.11 e M5C.15. O autor pediu escala gráfica que se selecione inteira e mude para numérica, e textos e penas que sigam a escala. Pesquisa de 2026-12-24: a série de penas da norma brasileira de linhas (hoje a NBR 16861, que substituiu a NBR 8403) segue a proporção 1:2:4 entre linhas estreitas, largas e extralargas; a prática de desenho usa 2,5 mm no papel para textos e cotas e 3,5 mm para subtítulos; pela ISO 3098, o traço da letra é a altura ÷ 10. Não foi achada tabela oficial de penas por escala. **Proposta:**
- Elemento `scale-bar` (anotação da vista): forma `graphic` ou `numeric` e escala (por padrão a da vista); desenhado inteiro, selecionado e editado nas Propriedades.
- Lista das escalas usuais: 1:1, 1:2, 1:5, 1:10, 1:20, 1:25, 1:50, 1:75, 1:100, 1:125, 1:200, 1:250, 1:500 e 1:1000.
- Textos com altura fixa no papel: 2,5 mm (textos, cotas, áreas), 3,5 mm (nomes dos ambientes, subtítulos), 5 mm (títulos). No modelo, altura = altura no papel × escala.
- Penas no papel por escala (HIPÓTESE, o autor confirma):

| Escala | Corte | Vista e além | Esquadria e objeto | Cota, texto e hachura |
|---|---|---|---|---|
| 1:20 e 1:25 | 0,70 | 0,35 | 0,25 | 0,18 |
| 1:50 | 0,50 | 0,25 | 0,18 | 0,13 |
| 1:75 e 1:100 | 0,35 | 0,18 | 0,13 | 0,13 |
| 1:200 ou menor | 0,25 | 0,13 | 0,13 | 0,13 |

**Consequências:** as penas valem na tela, nas pranchas e no PDF; só valores próprios, sem reproduzir texto de norma (regra 9). Atualiza [08](08-ux-ui.md) e [07](07-domain.md).

### ADR-059 - Render realista rápido com three.js, vegetação gerada e só ativos CC0/MIT embutidos (Proposta; **Substituída em parte pela ADR-065**: a vegetação, o elemento `vegetation` e o ez-tree saíram)
**Contexto:** pedido do autor em 2026-12-24: "render realista estilo do Lumion", com vegetação realista ("talvez importando de uma biblioteca que permita isso"), luz do sol realista, materiais realistas e uma renderização "que não seja tão pesada e demorada". O autor trouxe sugestões de outra IA (Unreal, Twinmotion, Blender, Three.js; Quixel Megascans, Poly Haven, Sketchfab, BlenderKit). Pesquisa de licenças em 2026-12-24 (fontes no PR):
- **Poly Haven:** CC0, pode ir dentro de um produto comercial.
- **TextureCan:** CC0.
- **Fab / Megascans:** a licença antiga só vale dentro do Unreal; a licença padrão do Fab permite outras ferramentas, mas não deixa claro se podemos redistribuir os arquivos dentro do app. Não embutimos.
- **BlenderKit "Royalty Free":** proíbe redistribuir ou revender os ativos (alguns CC0 também ficam fora da redistribuição). Não embutimos.
- **Sketchfab:** licença por modelo. Não embutimos; o usuário pode importar o seu.
- **Unreal / Twinmotion:** EULA própria, produtos separados. **Blender:** GPL, instalação externa pesada. Nenhum dos três entra no app.

**Proposta:**
- **Motor:** three.js dentro do app (regra 5). Dois níveis no botão de render da vista 3D:
  - **Render realista** (padrão, segundos, M5C.16): rasteriza com `WebGPURenderer`, que cai sozinho para WebGL 2 quando não há WebGPU. Tem céu físico (`SkyMesh`: espalhamento de Rayleigh e Mie, nuvens), o mesmo céu como luz ambiente (PMREM), sol direcional com sombra suave, gramado até o horizonte com névoa leve, oclusão de ambiente (GTAO), brilho discreto (bloom), mapeamento de tons ACES e supersampling 2×.
  - **Render fotorrealista** (path tracing, M5C.7): fica como está, para quem tem WebGPU e pode esperar cerca de um minuto.
- **Vegetação** (M5C.17): elemento `vegetation` no `core` (espécie, altura, copa, semente). Em planta, símbolo de copa; no 3D de trabalho, tronco e copa simples; no render realista, árvore gerada pelo **ez-tree 1.1.0** (MIT), com casca CC0 (Poly Haven e TextureCan) que vem dentro do pacote. Cinco espécies: carvalho, freixo, álamo, pinheiro e arbusto. Folhas sempre de verão. Grama em tufos instanciados sobre o terreno, fora da projeção do prédio.
- **Materiais** (M5C.18): texturas PBR procedurais (cor, rugosidade e normal) geradas no computador para reboco, concreto, tábuas de madeira, metal, tecido e gramado. A cor do acabamento da biblioteca multiplica a textura. Não há imagem para licenciar nem baixar.
- **Política de ativos** (M5C.19):
  - Só entram no app ativos CC0 ou MIT, embutidos no pacote, com a licença registrada no doc 05.
  - Nada é baixado em tempo de uso (regra 10, SEC-12).
  - Megascans, BlenderKit e Sketchfab ficam de fora.
  - O usuário pode importar os próprios modelos glTF/SKP, que são entrada hostil (doc 11).
  - Unreal, Twinmotion e Blender passam a ser destinos futuros de exportação (glTF), não motores do app.
- **CSP:** a meta tag do `index.html` ganha `img-src 'self' data: blob:`, igual ao cabeçalho do processo principal, porque o ez-tree carrega suas texturas como `data:`. Continua sem rede, sem `unsafe-inline` e sem `eval`.

**Consequências:**
- Uma dependência nova (`@dgreenheck/ez-tree`, 24 MB desempacotado, só importa `three`), carregada sob demanda quando o render tem árvores.
- O render realista sai em PNG 1200×900 em cerca de 2 a 5 s num notebook. A GPU não é testável no CI; as partes puras têm testes unitários.
- Pendentes, a revisar com a imagem de referência do autor: fundo de cidade (HDRI CC0 do Poly Haven), pessoas e carros, água, reflexos em tela (SSR) e importação de árvores glTF do usuário.

### ADR-060 - M7: dois motores 3D no three.js imperativo, navegação e ambiente puros (Proposta; o autor revisa no PR)
**Contexto:** pedido do autor em 2026-12-24 (M7): visualização 3D e render arquitetônico no nível de Lumion, Twinmotion e SketchUp, com navegação completa (orbitar, caminhar com colisão, transições), dia e noite, clima, vento, biblioteca de ativos e materiais. O pedido sugere React Three Fiber, Drei e Postprocessing "se fizer sentido". Auditoria no [14](14-visualization-3d.md) seção 1.
**Decisão:**
- **Sem R3F, Drei nem `postprocessing`.** A cena 3D é derivada do modelo (regras 1 e 3), não estado React; o renderer imperativo do `render3d` já é testado; o `postprocessing` só roda em WebGL e não conversa com o pipeline TSL do `WebGPURenderer` que o render realista usa; céu, controles, instâncias e pós-processamento (GTAO, bloom) já estão nos addons do three.js. Nenhuma dependência nova para o motor.
- **Dois sistemas no `render3d`:** (A) visualização em tempo real, com o viewport de trabalho (WebGL, estilos técnicos, corte) e o **viewport ao vivo** (`live/`, `WebGPURenderer` com WebGL 2 de reserva, estilo Realista) que reaproveita materiais, céu, árvores e grama do render; (B) render arquitetônico (`realistic/`), com predefinições Rascunho, Padrão, Alto e Ultra por acumulação de quadros (deslocamento de subpixel e amostragem do disco solar) e o path tracing como nível máximo.
- **Navegação, ambiente, predefinições, materiais e ativos em módulos puros** (milímetros, Z para cima), compartilhados pelos dois motores e testados sem GPU. Colisão por grade de triângulos em planta e raios em três alturas, com deslizamento e degraus de até 35 cm; caminhar sem captura do ponteiro (permissões negadas no Electron, SEC-15).
- **Ambiente:** hora de 0 a 24 h, noite com as luminárias do modelo como luzes, clima (limpo, nublado, neblina, chuva) que muda luz, sombra, névoa e superfícies; vento no shader da vegetação.
- **Esquema:** a vista 3D (`Scene3d`) ganha campos opcionais de clima, vento e navegação. Sem nova versão de esquema (campos opcionais; projetos antigos abrem iguais).
**Consequências:** nenhuma dependência nova; a GPU segue fora do CI (capturas manuais); o viewport ao vivo depende de WebGPU ou WebGL 2 e cai para o de trabalho sem eles. Limites (sem GI dinâmica, sem reflexos traçados, sem deslocamento de superfície) no [14](14-visualization-3d.md) seção 11. Atualiza [02](02-features-roadmap.md), [05](05-geometry-and-rendering.md), [08](08-ux-ui.md), [10](10-risks-and-spikes.md), [12](12-implementation-plan.md) e [13](13-schedule.md).

### ADR-061 - Biblioteca de ativos por registro; elemento de paisagismo; glTF só CC0 embutido (Proposta; substituída em parte pela ADR-062: catálogo em `@grafita/content` e elemento `library-object` no lugar de `site-asset`)
**Contexto:** o M7 pede árvores de várias espécies, palmeiras, arbustos, gramados, flores, pedras, mobiliário externo e urbano, com categorias, metadados, miniaturas, glTF, instâncias e níveis de detalhe, extensível sem mexer no motor. Licenças pesquisadas na ADR-059; Poly Haven conferido de novo em 2026-12-24 (522 modelos CC0; versões 1k de 1 a 7 MB; árvores acima de 60 MB).
**Decisão:**
- **Registro de ativos** (`render3d/src/assets/`): id, categoria, chave de nome, licença (nome, fonte, autor, endereço), tipo (gerado ou glTF embutido), tamanho padrão e níveis de detalhe. Um ativo novo é uma entrada nova, sem mudar o motor (regra 4).
- **Elemento `site-asset`** no `core`: posição, rotação, ativo (enum), altura e semente. Planta com símbolo por categoria; 3D de trabalho com volume simples; viewport ao vivo e render com o ativo real. A palmeira entra como espécie do elemento `vegetation`.
- **Fontes:** geradores próprios (sem arquivo), ez-tree (MIT) e glTF CC0 do Poly Haven embutido no pacote, só quando o tamanho compensa. Nada baixado em uso (regra 10). Sketchfab e BlenderKit não são embutidos.
- **glTF do usuário** é entrada hostil (doc 11): quando entrar, será um parser próprio de GLB num worker, com limites e Zod, convertido no anexo de malha do `object3d` (ADR-052), como o SKP. Fica pendente neste marco.
**Consequências:** valor novo de tipo de elemento e de espécie (sem migração; instantâneo aceita os enums novos). Atualiza [04](04-bim-data-model.md), [05](05-geometry-and-rendering.md), [07](07-domain.md) e [11](11-security-and-privacy.md).

### ADR-062 - M8: biblioteca de conteúdo embutida, catálogo de dados e pipeline de ativos fora do app (Proposta; **substituída em parte pela ADR-065**: saíram as plantas, as espécies do ez-tree e os geradores de vegetação)
**Contexto:** pedido do autor em 2026-12-25 (M8, "Biblioteca de Conteúdo e Realismo Visual"): biblioteca no estilo Lumion e Twinmotion, com pelo menos 100 materiais PBR, 30 modelos 3D de vegetação, mobiliário, iluminação, decoração, paisagismo e urbanos, de fontes CC0 ou com licença comercial compatível, "sem placeholders", com miniaturas, filtros, pesquisa, favoritos, prévia, níveis de detalhe, instâncias, variação da vegetação, e importação de materiais e GLB. Licenças das fontes conferidas de novo em 2026-12-25: Poly Haven e ambientCG publicam tudo em CC0; Sketchfab tem licença por modelo, e a padrão (CC BY) exige atribuição visível; o BlenderKit proíbe redistribuir os ativos fora de um projeto (ADR-059).
**Decisão:**
- **Pacote `@grafita/content`** (só dados e funções puras): `catalog.json` validado por Zod ao carregar, com tipo (material, modelo, espécie), categoria, etiquetas, nomes em pt-BR, en e es (namespace `content` do i18n), fonte (nome, endereço, ativo, autores, licença), miniatura, arquivos, bytes, variantes (tamanho em mm, contorno em planta, triângulos por nível) e comportamento (vento, variação, luz, montagem). Pesquisa por prefixo de palavra, sem acento. Ativo novo = entrada nova; o motor não muda (regra 4).
- **Arquivos dentro do app** em `packages/content/public/content/`, servidos pelo protocolo `app://`. **Nada é baixado em uso** (regra 10, SEC-12): o pipeline roda só na máquina do desenvolvedor.
- **Pipeline** (`tooling/content/`, `pnpm content`): baixa com curl (que confere TLS), grava o MD5 de cada arquivo num lock e recusa mudança na fonte; materiais saem em WebP (cor e normal até 1024 px; ORM e altura em 512 px; ORM = oclusão, rugosidade e metal num só mapa); modelos são lidos com o glTF Transform, partidos em variantes, simplificados pelo meshoptimizer em três níveis de detalhe (o orçamento de triângulos da categoria, depois cerca de 1/4 e 1/16 dele; a folhagem é rareada, não derretida), quantizados (`KHR_mesh_quantization`) e com texturas WebP de até 1024 px. **Sem Draco, meshopt nem KTX2**: precisariam de WebAssembly, que a CSP não permite. Dependências só de desenvolvimento: @gltf-transform/core e extensions 4.5.1 (MIT), meshoptimizer 1.3.0 (MIT), @jsquash/webp, jpeg, png e resize (Apache-2.0) e fflate 0.8.4 (MIT).
- **Fontes embutidas:** ambientCG e Poly Haven (CC0) para materiais e modelos; geradores próprios (palmeiras, monstera, filodendros, cerca viva, buxinho; vidros, espelho e pinturas) quando as fontes não têm a espécie; ez-tree (MIT) para as árvores que já existiam, mais ipê-amarelo e ipê-roxo. **Sketchfab e BlenderKit ficam de fora** (atribuição por modelo ou redistribuição proibida); o usuário importa os seus (ADR-063).
- **Elemento `library-object`** no `core`: modelo do catálogo (ou um GLB do projeto), variante, escala, elevação, rotação, espelho e semente. Planta pelo contorno do catálogo (copa para vegetação; traço fino acima do corte); 3D de trabalho com volume simples; viewport ao vivo e render com o modelo real. Ambiente ganha `ceilingMaterial`; os campos de acabamento aceitam materiais do catálogo e do projeto.
- **Desenho:** um `InstancedMesh` por modelo, variante, nível e material; nível de detalhe pela fração da tela; carregamento do mais perto ao mais longe, três por vez; cache de 24 modelos sem uso; vento na GPU; variação da vegetação por semente (escala, giro, tom).
**Consequências:** o repositório cresce cerca de 122 MiB (R18 no [10](10-risks-and-spikes.md)). Sem migração: tipo de elemento novo e campos opcionais. A ADR-061 deixa de valer quanto ao registro em `render3d/src/assets/` e ao elemento `site-asset`. Mapas de altura vão no pacote mas não deslocam a superfície (sem tesselação); o relevo vem do mapa de normal. Atualiza [05](05-geometry-and-rendering.md), [07](07-domain.md), [10](10-risks-and-spikes.md), [11](11-security-and-privacy.md), [12](12-implementation-plan.md), [13](13-schedule.md) e [14](14-visualization-3d.md).

### ADR-063 - Importação de modelos GLB e de materiais do usuário (Proposta; o autor revisa no PR)
**Contexto:** o M8 pede importar materiais novos e modelos GLTF/GLB sem mudar o motor de render. Um GLB vindo de fora é entrada hostil (SEC-21 a SEC-24).
**Decisão:**
- **GLB:** Arquivo › Importar modelo abre o diálogo no main, que lê até 32 MiB e passa os bytes ao worker de interop. O leitor próprio (`@grafita/interop`, `glb-read`) confere o contêiner (assinatura, versão, tamanhos, blocos JSON e BIN), o JSON por schema Zod e limites (4 MiB de JSON, 20 mil nós, 10 mil malhas, 50 mil acessores, 128 imagens, 2 mil materiais, 64 níveis de aninhamento) e recusa `uri` externa (outro arquivo ou rede, SEC-10) e extensões que pedem decodificador (Draco, meshopt, Basis). O contorno em planta sai das caixas de cada acessor de posição, sem ler vértices. A resposta é validada de novo no main e no renderer (SEC-13). O GLB vira anexo do projeto (`model/gltf-binary`) e um `library-object` na origem do nível, num só passo de desfazer; o three.js desenha os mesmos bytes no renderer, que roda em sandbox.
- **Material:** Arquivo › Importar material lê uma imagem PNG ou JPEG pelo caminho de imagens que já existe (limites de tamanho e de pixels, ADR-046). Vira anexo e entrada em `project.materials` (até 500): mapa de cor, 1 m de lado, rugosidade 0,6 e a cor média para a planta e os estilos planos. O material se chama `asset:<id da imagem>` e entra nas listas de acabamento ao lado dos da biblioteca. O modelo já aceita mapa normal e de rugosidade; a interface para escolhê-los fica para depois.
**Consequências:** um tipo novo de anexo e um campo opcional no projeto, sem migração (o esquema do anexo já aceita o tipo). O PDF ignora anexos GLB. Pendentes: escolher mapas normal e de rugosidade e o tamanho na interface, e mostrar no 3D de trabalho a malha real do GLB (hoje é o prisma do contorno). Atualiza [04](04-bim-data-model.md), [06](06-integrations.md) e [11](11-security-and-privacy.md).

### ADR-064 - M9: luz das folhas em TSL, normais de copa na geometria e luz do dia por HDRI recortado (Proposta; o autor revisa no PR)
**Contexto:** a auditoria de 2026-12-25 mostrou copas escuras e chapadas contra o sol (material PBR padrão em cartões de folha) e ambiente feito só do céu físico, com a metade de baixo vazia: sem luz rebatida do chão. O M9 pede qualidade próxima de Lumion e Twinmotion sem novo motor.
**Decisão:**
- **Folhas:** um termo de luz emitida em TSL (`emissiveNode`), compartilhado por todas as folhas: wrap lighting, transmissão tingida pela cor da folha e luz por trás quando se olha para o sol. Duas uniforms trazem direção e cor do sol, definidas pela cena junto com a luz. Não lê o mapa de sombra, por isso fica fraco.
- **Copas:** normais dobradas (45 %) para fora do elipsoide das folhas, gravadas na geometria; o material usa a normal da geometria sem a inversão do lado de trás. Perde-se o mapa normal das folhas GLB.
- **Luz do dia:** dois HDRIs CC0 de 1k em EXR, embutidos (cerca de 2,8 MiB), lidos pelo EXRLoader do three (JavaScript, sem WASM, sem rede). Texels acima de 6 são cortados (o sol), e a metade de cima é normalizada para luminância média 1. Usados de dia com nuvens até 0,6: nascer do sol com o sol abaixo de cerca de 25°, meio-dia acima. O céu visível continua físico.
- **Plantio por área:** função pura no editor que devolve objetos de biblioteca comuns, sem elemento novo.
- **Coqueiros por cartões (M9.8, teste):** cada fronde é um cartão com a imagem de uma fronde inteira, recortada pelo alfa, curvada ao longo da nervura e dobrada em V invertido. O pipeline lê três imagens de `tooling/content/inputs/coconut/` (fronde verde, fronde seca, tronco), geradas pelo autor no Gemini a partir de descrições da espécie, sem copiar imagem de terceiros. Faz o recorte do fundo branco, o atlas (verde, amarelada derivada, seca) e o mapa normal do tronco. São três variantes, jovem, alta e touceira, com 3,8 a 9 mil triângulos e atlas de 2048 px. Origem registrada como própria. Imagem gerada por IA pode não ter direito autoral (sem exclusividade; VERIFICAR os termos do Gemini). A regra 10 trata de IA no produto; aqui a IA só gerou conteúdo fora do app.
**Consequências:** sem migração nem dependência nova. O render espera os HDRIs; a vista ao vivo troca de luz quando eles chegam. Desempenho praticamente igual (um termo por fragmento de folha). Os limites vão para o M9.7 a M9.10 do [12](12-implementation-plan.md). Atualiza [02](02-features-roadmap.md), [05](05-geometry-and-rendering.md) e [12](12-implementation-plan.md); o [14](14-visualization-3d.md) recebe o resumo no fechamento do M9.

### ADR-087 - Plantas feitas no Blender, com três níveis próprios: método adotado para toda planta nova (Aceita em 2027-01-02)
**Contexto:** o autor aprovou três plantas feitas no Blender (coqueiro alto, árvore tropical e bananeira alta) e quer usá-las às centenas. O pipeline só sabia gerar plantas em código e reduzir o nível mais próximo por desbaste. **Decisão:**
- Entrada nova no pipeline: `tooling/content/inputs/blender/<id>.glb`, com os nós `lod0`, `lod1` e `lod2` já prontos. Nada é reduzido; a cor por vértice é mantida.
- O detalhe das folhas vem de modelos de milhões de triângulos, fotografados em textura (cor, recorte e relevo) e aplicados em poucas folhas curvas.
- **Método adotado para plantas novas**, por decisão do autor em 2027-01-02: mais rápido de fazer, leve e realista. O passo a passo, as metas de peso e a conferência estão no [05](05-geometry-and-rendering.md); a produção em série é o M13 do [12](12-implementation-plan.md). Os cartões gerados em código (ADR-064, 065 e 067) ficam só para as 14 espécies que já existem.
- Na visão ao vivo, essas plantas trocam de nível no máximo como na qualidade média (uma árvore de 10 m passa ao nível do meio a 40 m). Renders mantêm o detalhe.
- Como a visão ao vivo ignora o relevo das folhas, a sombra da dobra e a variação de tom vão pintadas na cor (coqueiro alto; método em [05](05-geometry-and-rendering.md)).
- As folhas da árvore tropical vêm do LeafSet022 (ambientCG, CC0) e a casca do coqueiro do palm_tree_bark (Poly Haven, CC0); o resto é do autor ou desenhado por script. Imagem da Maxtree serviu só para estudo de forma.

**Consequências:** os arquivos de trabalho do Blender ficam fora do repositório; refazer uma planta exige o Blender na máquina do autor, e os scripts entram no repositório no M13.1. Substitui em parte as ADR-065 e ADR-067 (método das próximas plantas). Atualiza [02](02-features-roadmap.md), [05](05-geometry-and-rendering.md), [07](07-domain.md), [12](12-implementation-plan.md), [13](13-schedule.md) e [14](14-visualization-3d.md).

### ADR-086 - Dados reais e arquivos de terceiros ficam fora do repositório (Aceita em 2026-12-31)
**Contexto:** o M11 e o M12 partem de imagens, blocos `.skp` e pranchas de um cliente real, e o repositório é público. As pranchas trazem nomes, endereço, registro profissional e logo. **Proposta:**
- Nenhuma imagem de referência, bloco, prancha original nem projeto que os contenha entra no git, no instalador, em PR ou em tarefa do Copilot.
- O projeto do M12 é versionado como "Apartamento modelo", com nomes neutros e carimbo vazio ou fictício. O autor preenche os dados reais na própria cópia.
- Comparações com a referência ficam na máquina do autor; o PR leva só capturas do software, sem dados pessoais.

**Consequências:** testes automáticos não dependem desses arquivos. A planta do apartamento fica pública sem os nomes: autorizado pelo autor em 2026-12-31. Aplica [11](11-security-and-privacy.md).

### ADR-085 - Anotações pertencem à vista; chamadas, recortes e detalhes (Proposta)
**Contexto:** cotas, textos e hachuras são elementos do nível e aparecem em todas as plantas dele. O executivo tem seis plantas do mesmo nível, cada uma com cotas próprias, e anota também cortes e elevações, hoje só leitura. **Proposta:**
- Campo opcional que liga a anotação a uma vista. Ausente, continua em todas as plantas, como hoje. Em corte e elevação, a posição é dada no plano da vista: distância ao longo da linha e altura.
- Elemento novo de chamada, preso a um elemento do modelo, com texto da especificação ou livre. Sem o elemento, a chamada fica e avisa.
- Recorte opcional por vista, e tipo de vista detalhe, que aponta para a vista de origem e aceita complementos 2D próprios.
- Apagar a vista apaga as anotações dela no mesmo comando.

**Consequências:** campos opcionais e tipos novos, sem quebrar arquivos; versões antigas do app não reconhecem os tipos novos. Atualiza [04](04-bim-data-model.md).

### ADR-084 - Modelos de vista com regra por categoria (Proposta)
**Contexto:** o filtro atual só mostra ou esconde 11 categorias, com cinco modelos fixos no código. As pranchas usam meio-tom e categorias mais finas. **Proposta:**
- Modelo de vista é dado do projeto: para cada categoria, normal, meio-tom ou oculto, e regras simples por propriedade com cor. Os modelos prontos são dados, não código.
- A vista aponta para o modelo e guarda só as exceções. Mudar o modelo muda todas as vistas que o usam.
- Ordem de decisão: elemento oculto na vista (ADR-080), exceção da vista, regra por propriedade, categoria do modelo.
- Os cinco modelos atuais viram modelos prontos equivalentes, e as vistas existentes saem iguais.

**Consequências:** precisa de leitura compatível do campo atual e teste com arquivo antigo. Se os modelos pedirem tabela própria, há migração testada (regra 8). Atualiza [04](04-bim-data-model.md) e [08](08-ux-ui.md).

### ADR-083 - Cena de validação com blocos do SketchUp só na máquina do autor (Proposta, implementada no M11; o autor revisa no PR)
**Contexto:** o autor quer a cena montada com os blocos `.skp` dele, não gerados. A licença não foi verificada, e o importador perde material e textura. **Proposta:**
- O objeto importado ganha material por grupo, escolhido do catálogo, com textura projetada por caixa. Texturas do `.skp` continuam fora.
- O código versiona a casa sem os blocos. O projeto completo é um arquivo local.
- A importação segue pelo worker isolado e com os limites atuais (ADR-052).

**Consequências:** a cena que outros abrem no app sai sem esses móveis. Se o autor quiser distribuí-la, é preciso trocar os blocos por modelos com licença.

### ADR-082 - Piscina como elemento do modelo, com água animada na GPU (Proposta, implementada no M11; o autor revisa no PR)
**Contexto:** o modelo não tem água (ponto 9 do M10). **Proposta:**
- Elemento `pool`: contorno, profundidade, nível da água, borda, revestimento e aparência da água. Espelho d'água e lago são predefinições do mesmo elemento.
- O recorte do terreno e dos pisos é derivado, não gravado neles; apagar a piscina devolve o chão.
- As ondas são só de aparência: não mudam o modelo nem as vistas 2D.
- O viewport ao vivo passa a ter animação contínua com limite de quadros quando há água à vista.

**Consequências:** mais consumo de GPU e bateria com a água em movimento, por isso a pausa. Base nos nós do three.js já instalado, sem dependência nova. Atualiza [04](04-bim-data-model.md) e [14](14-visualization-3d.md).

### ADR-081 - Luz artificial com fotometria simples, céu de crepúsculo e reflexos em três níveis (Proposta, implementada no M11; o autor revisa no PR)
**Contexto:** as luminárias acendem como pontos iguais, o vidro só reflete o céu e a hora azul não tem cor quente. **Proposta:**
- A luminária (`device`) ganha dados de luz opcionais: tipo, abertura, borda, lúmens, temperatura ou cor, direção, quando acende, sombra. Ausentes, valem os padrões do símbolo. Assim a mesma luminária serve à luminotécnica do M12 e ao 3D.
- Luzes sem peça visível (foco livre) são o mesmo elemento, com símbolo próprio.
- Céu de crepúsculo por HDRI CC0 embutido, como na ADR-064. *Na implementação: cores próprias no shader, sem HDRI.*
- Reflexo plano na água e nos vidros principais, em tela no resto, mapa de ambiente como reserva; limites por nível de qualidade.
- Luz rebatida: escolher entre as duas técnicas do three.js por medição. *Na implementação: luzes de rebatimento derivadas das luminárias; o reflexo em tela não entrou.*

**Consequências:** sem dependência nova e sem migração. Projetos existentes mudam de aparência à noite, porque as luminárias passam a ter foco. Custo de quadro maior, controlado pelos níveis de qualidade.

### ADR-080 - Ocultar elementos por vista (Proposta, implementada no M11; o autor revisa no PR)
**Contexto:** o doc 04 já previa "elementos ocultos nela", mas a vista só esconde categorias. **Proposta:**
- Lista de ids ocultos na vista. A planta do nível e o 3D de trabalho não são vistas salvas; a lista deles fica no projeto, para sobreviver ao fechar.
- Oculta só o desenho. Junções de parede, contorno de ambiente e quantitativos usam o modelo inteiro. Portas e janelas somem com a parede. Em corte e elevação, o oculto não encobre o que está atrás.
- Num pavimento tipo, oculta em todas as repetições da vista.
- Duplicar a vista copia a lista. Apagar o elemento o tira das listas no mesmo comando.
- O modo que mostra os ocultos é estado da tela, não do modelo.

**Consequências:** campos opcionais, sem migração. Vale para tela, prancha e PDF.

### ADR-079 - Plano de corte do 3D nas propriedades da vista, com plano ocultável (Proposta, implementada no M11; o autor revisa no PR)
**Contexto:** pedido do autor em 2026-12-31, com duas imagens. Hoje o corte liga por um botão na barra e tem painel flutuante. Substitui essa parte da ADR-057. **Proposta:**
- Os controles vão para as propriedades da vista 3D; o botão e o painel saem.
- O plano é desenhado, arrastável e selecionável, mas continua sendo estado da vista, não elemento.
- Dois campos opcionais no corte: plano visível (ausente = sim) e lado invertido (ausente = não).
- O lado removido também não lança sombra. O viewport ao vivo ganha tampa de corte.

**Consequências:** sem migração. Atualiza [08](08-ux-ui.md) e [14](14-visualization-3d.md).

### ADR-078 - Estilo Sálvia nas vistas 2D e pavimentos de baixo na planta (Proposta, implementada no M10; o autor revisa no PR)
**Contexto:** pedido do autor em 2026-12-29, com três plantas de casas como referência: "adicione um novo estilo de planta e cortes baseado nessa imagem". Nelas o terreno é cinza-esverdeado e a construção, clara; as plantas superiores mostram o telhado e o jardim de baixo em tom apagado. Hoje a planta desenha só os elementos do próprio pavimento. **Proposta:**
- Valor novo `sage` no estilo da vista 2D, com tema completo (M10.24). Não existe no 3D; o padrão continua `technical`.
- Campo opcional na vista de planta para mostrar os pavimentos de baixo. Ausente significa desligado, então as vistas existentes não mudam. A escolha do Sálvia grava o campo ligado, no mesmo comando.
- O desenho de baixo é derivado do modelo, por uma função própria em `views`, e não altera `derivePlan` para quem não usa a opção.

**Consequências:** sem migração nem dependência nova. Um arquivo salvo com `sage` não é reconhecido por versões anteriores do app. A planta com a opção ligada desenha mais elementos; o desempenho é medido no fechamento. Ficam de fora o telhado com águas e a água da piscina, que pedem elementos novos no modelo. Atualiza [07](07-domain.md), [08](08-ux-ui.md) e [14](14-visualization-3d.md) seção 22.

### ADR-077 - Estilo Suave nas vistas 2D: cortado branco com contorno cinza (Proposta, implementada no M10; o autor revisa no PR)
**Contexto:** pedido do autor em 2026-12-29, com uma planta de apartamento como referência: "adicione um novo estilo de planta e cortes baseado nessa imagem". Nela o cortado é branco sobre fundo cinza-claro, o inverso do Preto e branco. **Proposta:**
- Valor novo `soft` no estilo da vista 2D, com tema completo (M10.24). Não existe no 3D; o padrão continua `technical`.
- O cortado é desenhado como a união das peças cortadas, com contorno só por fora. Usa `polygon-clipping`, que o pacote `geometry` já tem.
- A referência só mostra planta; o corte e a elevação seguem as mesmas cores, por analogia.

**Consequências:** nenhuma migração nem dependência nova; vistas existentes não mudam. Um arquivo salvo com `soft` não é reconhecido por versões anteriores do app. Alternativa descartada: uma variante do Preto e branco, porque só o tema simples seria comum e o cortado precisa de outro desenho. Atualiza [07](07-domain.md), [08](08-ux-ui.md) e [14](14-visualization-3d.md) seção 21.

### ADR-076 - Estilo Preto e branco nas vistas 2D, no lugar do Apresentação; entourage começa só com pessoas (Proposta, implementada no M10; o autor revisa no PR; o conjunto de figuras foi aceito em 2026-12-29)
**Contexto:** pedido do autor em 2026-12-29: um estilo simples de planta e corte, com fundo branco, linhas pretas e cortado preto, mantendo o atual como padrão. Ele também pediu figuras em versões simples, a princípio só vegetação e pessoas. **Proposta:**
- O estilo `presentation`, que já corta em preto, recebe as novas cores e o nome Preto e branco. Nenhum valor novo no arquivo.
- Só preto, branco e cinzas; vale para planta, corte e elevação; não existe no 3D. O padrão continua `technical`.
- Pessoas em polígonos próprios, de lado e de cima, sem ativo externo.

**Consequências:** vistas salvas como Apresentação mudam de aparência. Alternativa descartada: um quinto estilo 2D ao lado do Apresentação, quase igual. Ajusta a ADR-074 no conjunto inicial de entourage. Atualiza [07](07-domain.md) e [14](14-visualization-3d.md) seções 18.5 e 20.

### ADR-075 - Estilo Monocromático derivado de uma cor base; M10 em dois blocos (Proposta, implementada no M10; o autor revisa no PR; a divisão em blocos foi aceita em 2026-12-29)
**Contexto:** pedido do autor em 2026-12-29: um estilo de linhas coloridas para 3D, corte e planta, azul por padrão, com troca fácil da cor geral. No mesmo dia ele aprovou dividir o M10, que passou de 28 subentregas. **Proposta:**
- Estilo `monochrome` nos dois conjuntos (3D e vistas 2D). Todos os tons são misturas da cor base com branco; a força do preenchimento vai de leve a cheio.
- A cor base e a força ficam no projeto, com exceção opcional por vista. Campos opcionais validados por Zod; sem eles, vale o azul `#173289`. Mudança por comando invertível.
- Linha com contraste mínimo de 3:1 sobre o fundo, ajustada sozinha.
- **Blocos:** 1, uso e edição; 2, estilos. Um PR por bloco, como na ADR-044.

**Consequências:** nenhuma dependência nova. Alternativas descartadas: um estilo por cor (lista sem fim) e cor só por vista (trocar o projeto inteiro exigiria mudar vista por vista). Atualiza [12](12-implementation-plan.md), [13](13-schedule.md) e [14](14-visualization-3d.md) seção 19.

### ADR-074 - Estilo Jardim; plantas com desenho por estilo e entourage como elemento separado (Proposta, implementada no M10; o autor revisa no PR)
**Contexto:** pedido do autor em 2026-12-29: arquitetura branca com vegetação ilustrada em verdes, em planta e em perspectiva. Ele perguntou se vegetação e pessoas deveriam ser entourage por vista ou as mesmas plantas do 3D realista. **Proposta:**
- **Vegetação:** o mesmo `library-object` em todas as vistas (regras 1 e 3). O estilo escolhe a representação: modelo 3D no Realista, figura ilustrada no Jardim.
- **Figuras das plantas:** polígonos com índice de tom, três ângulos por variante, gerados fora do app pelo pipeline a partir dos modelos do autor. A cor vem do estilo.
- **Entourage:** elemento novo `entourage`, com posição no modelo e visibilidade por estilo e por vista; fora dos quantitativos.
- Estilo `garden` nos dois conjuntos (3D e vistas 2D), com nome provisório.

**Consequências:** nenhuma dependência nova no app; o pacote de conteúdo cresce (medir e registrar). Desenhos de entourage seguem a regra da ADR-065: só do autor, próprios ou CC0. Alternativas descartadas: vegetação como desenho por vista (precisaria ser repetida e perderia a ligação com o projeto) e simplificar o modelo 3D em tempo real (pesado e sem saída vetorial). Atualiza [14](14-visualization-3d.md) seção 18.

### ADR-073 - Estilo Brutalista em 3D, corte e planta; corte com perspectiva a partir do plano cortado (Proposta, implementada no M10; o autor revisa no PR)
**Contexto:** pedido do autor em 2026-12-29, com quatro referências (duas axonometrias e dois cortes perspectivados). **Proposta:**
- Um estilo com o mesmo nome nos dois conjuntos que já existem: estilos do 3D (`SCENE_STYLES`) e das vistas 2D (`VIEW_STYLES`).
- O corte ganha um campo opcional de projeção (ortogonal ou perspectiva, ponto de fuga, distância). A perspectiva é uma transformação dos pontos já projetados que deixa o plano cortado em tamanho real e preserva o cálculo de linhas ocultas.
- Linhas e corte vetoriais; hachuras, sombras e tons como imagem do motor 3D por baixo.
- O estilo das vistas 2D vira um tema completo (fundo, linhas, textos, preenchimentos, espessuras), lido pela tela, pelas pranchas e pelo PDF.
- Campos validados por Zod; cortes antigos continuam ortogonais. Uma versão anterior do app não conhece `brutalist`: mesma decisão de `schemaVersion` da ADR-071.

**Consequências:** amplia a ADR-050 (cortes por fatia dos sólidos). Nenhuma dependência nova. Alternativas descartadas: corte só como imagem 3D (perderia escala, cotas e PDF vetorial) e tudo em vetor (sombras e hachuras com oclusão custariam muito mais). Atualiza [14](14-visualization-3d.md) seção 17, [07](07-domain.md) e [08](08-ux-ui.md).

### ADR-072 - Padrão cinza com contorno forte e linhas internas suaves (Proposta; o autor revisa no PR)
**Contexto:** pedido do autor em 2026-12-29, com duas referências, para o estilo Padrão. A ADR-056 pedia arestas finas em preto e silhueta mais grossa; na tela, todas saem com a mesma cor forte e viram manchas de longe. **Proposta:**
- O passe de linhas separa contorno, salto interno de profundidade e quina, cada um com espessura e intensidade próprias por estilo.
- As linhas internas escurecem a cor da face em vez de usar uma cor fixa; o contorno é quase preto.
- Tons, vidro e sombra ajustados aos valores medidos nas referências.

**Consequências:** muda a aparência das vistas salvas no Padrão, sem mudar o arquivo. Nenhuma dependência nova. Substitui a parte do padrão cinza da ADR-056. Alternativa descartada: arestas como geometria, uma por sólido, que voltaria a riscar o encontro das paredes (M5C.4). Atualiza [14](14-visualization-3d.md) seção 16.

### ADR-071 - Estilo Branco ilustrado, e pavimento isolado como filtro da vista (Proposta, implementada no M10; o autor revisa no PR)
**Contexto:** pedido do autor em 2026-12-29: um estilo em tons brancos e a visão isométrica de um pavimento tipo sozinho. Das duas referências enviadas, ele escolheu a axonometria ilustrada como base de um estilo único, e confirmou as paredes na altura inteira no pavimento isolado. **Proposta:**
- Novo estilo `white` na vista 3D, no motor de trabalho em qualquer projeção: um tom por direção de face, arestas finas e sombra chapada.
- A `Scene3d` ganha um campo opcional com o nível isolado. É estado da vista: o modelo não muda, e os sólidos vêm do filtro `levels` que já existe. Nível inexistente equivale a todos.
- Os dois campos são validados por Zod e arquivos antigos abrem iguais. Uma versão anterior do app não conhece `white`: decidir na implementação se isso pede novo `schemaVersion`, com teste.

**Consequências:** nenhuma dependência nova. Alternativas descartadas: aparência de maquete fotografada na perspectiva (o autor preferiu só a ilustrada), e copiar o pavimento para uma vista própria (duplicaria o modelo, regra 3). Atualiza [14](14-visualization-3d.md) seções 14 e 15.

### ADR-070 - Maquete de papel no motor ao vivo, com terreno em placas derivadas (Proposta, implementada no M10; o autor revisa no PR)
**Contexto:** pedido do autor em 2026-12-29, com imagem de referência: maquete física de papel, balsa, acrílico e isopor, terreno em curvas de nível. Hoje o estilo é uma paleta de cores chapadas no viewport de trabalho, e o terreno é liso. **Proposta:**
- A Maquete de papel passa a ser desenhada pelo motor ao vivo (ADR-060), com cenário de estúdio no lugar do céu. O motor de trabalho continua como reserva e quando o plano de corte está ligado.
- O terreno em placas é derivado do TIN com as bibliotecas que já existem (recorte por cota, união com polygon-clipping, extrusão). Nada é guardado no arquivo.
- Texturas procedurais próprias; nenhuma dependência nem ativo novo.
- O estilo `wireframe` sai da interface; o valor continua aceito na leitura e aparece como `grey`.

**Consequências:** altera a ADR-056 na parte da maquete de papel e do aramado. A Maquete de madeira ganha o terreno em placas e, no resto, não muda. Alternativa descartada: textura e oclusão no motor de trabalho, que repetiria o que o ao vivo já faz. Atualiza [14](14-visualization-3d.md).

### ADR-069 - Material por face, pintado no 3D (Proposta; o autor revisa no PR)
**Contexto:** pedido do autor em 2026-12-29: aplicar material nas superfícies pelo 3D, como no SketchUp. Hoje só o ambiente guarda material, um para o piso, um para o forro e um para todas as paredes. **Proposta:**
- **Dentro de um ambiente:** o ambiente ganha exceções por parede (id da parede → material), acima do `wallMaterial`. Assim só o trecho voltado para aquele ambiente muda, mesmo que a parede siga por outros.
- **Fora dos ambientes** (fachada): a parede guarda um material por lado, esquerdo e direito do eixo.
- **Piso e forro:** os campos que já existem no ambiente. **Outros elementos** (laje, estrutura, móvel, esquadria): um material opcional por elemento, onde o tipo permitir.
- Precedência: exceção da parede no ambiente, material das paredes do ambiente, material do lado da parede, cor do tipo.
- Campos opcionais validados por Zod; tudo por comando invertível. Apagar uma parede remove as exceções dela no mesmo comando. O `schemaVersion` só muda se for necessário, com teste de migração.

**Consequências:** como o pavimento tipo guarda os elementos uma vez (ADR-055), pintar numa repetição pinta todas. Quantitativos passam a somar por face. Alternativa descartada: material por triângulo da malha, que se perde quando a parede muda. Atualiza [04](04-bim-data-model.md) na implementação.

### ADR-068 - Edição no 3D pelas mesmas ferramentas, e contexto de edição de bloco (Proposta; o autor revisa no PR)
**Contexto:** pedido do autor em 2026-12-29: selecionar, mover e modificar no 3D "tipo no Revit e SketchUp", e entrar no bloco com dois cliques. Hoje o 3D só devolve o id do elemento clicado. **Proposta:**
- O clique no 3D devolve elemento, ponto, direção da face e **pavimento** da repetição. As ferramentas recebem isso e geram os **mesmos comandos** da planta (regra 2); o 3D nunca altera malha.
- **Mover:** o raio do cursor é cruzado com um plano horizontal na altura do ponto de base; o resultado é um ponto da planta, com os snaps da planta. Com o eixo Z travado, usa-se o ponto do eixo vertical mais próximo do raio.
- **Contexto de edição:** estado da sessão, não do arquivo, com o bloco (pavimento tipo ou grupo) e a repetição aberta. Fora dele, os elementos ficam esmaecidos e não recebem clique.
- Mover o pavimento tipo inteiro no 3D fica de fora: a posição dele é a cota do nível, nas Propriedades.

**Consequências:** mover no 3D tem custo moderado, porque comandos, snaps e desfazer já existem. O que é complexo fica de fora: inferência em faces inclinadas e empurrar e puxar (M5.12). Os blocos 2D (`block-insert`) não têm 3D e não entram. Atualiza [08](08-ux-ui.md) seção 2.3.

### ADR-067 - Biblioteca de vegetação própria: 14 espécies por cartões; saem os modelos do Poly Haven e o método A (Proposta; o autor revisa no PR; **substituída em parte pela ADR-087**: plantas novas são feitas no Blender)
**Contexto:** pedido do autor em 2026-12-27: "elimine todos esses objetos e componentes do poly heaven que eu não pedi. elimine tambem as asrvores do poly heaven. deixe só o coqueiro [...]" e, para a pasta de imagens dele, "faça o mesmo processo do coqueiro [...] limpe o fundo branco com atenção pra não sobrar nenhum resquicio [...] modele de forma realista mas leve e com transparencia nas folhas [...] essas arvores dessa pasta devem ser as unicas arvores do software". Ele confirmou que saem **todos** os modelos do Poly Haven (as 6 plantas do método A e os 84 objetos do M8) e que as forrações ficam.
**Decisão:**
- **Saem:** os 90 modelos do Poly Haven (mobiliário, iluminação, decoração, paisagismo, urbanos e as 6 plantas da ADR-066), suas fontes (`models-objects.ts`, `models-decor-outdoor.ts`) e o método A (`plant-cards.ts`, `leaf-cards.ts`, `surface-fit.ts`, `cluster-cards.ts`, `variant-thumbs.ts`). Os materiais PBR do M8 e as três forrações ficam.
- **Entram 13 espécies** pelo método do coqueiro, com imagens do autor (Gemini) em `tooling/content/inputs/<planta>/`: palmeiras *Beccariophoenix*, areca-bambu e licuala; árvores fícus, tipuana, oliveira, carvalho e pândano; arbustos dracena-vermelha (*Cordyline*) e buxinho; plantas bananeira, bromélia guzmânia e orelha-de-cordeiro. Com o coqueiro, 14 modelos e 42 variantes, origem própria. As imagens do Maxtree serviram só de referência de forma e não entram no repositório.
- **Recorte novo** (`scan-key.ts`), para não sobrar fundo branco: o fundo é medido na borda da imagem, a sombra do papel é separada da folha pelo sombreamento e pela diferença de cor, ilhas pequenas saem, furos de sombra são preenchidos e toda borda transparente recebe a cor da folha mais próxima. O coqueiro foi refeito com ele.
- **Árvores de copa** por um gerador de galhos (`branching.ts`): três níveis de tubos e cartões de raminho nas pontas. Rosetas (`rosette.ts`) servem a bananeira, dracena, bromélia, orelha-de-cordeiro e pândano; leques (`fan`) à licuala; o buxinho é uma superfície podada com raminhos por cima.
- **Translucidez:** todo material de folha recortado recebe a luz das folhas (ADR-064) sem configuração.
- **Objetos de teste:** os testes de móveis e luminárias (altura de montagem, símbolo em planta, luz noturna) passam a usar objetos de teste do pacote de conteúdo (`@grafita/content/testing`), porque o código continua servindo a modelos importados.
- **Cenas de demonstração:** o interior usa o mobiliário paramétrico do app e plantas em vaso; o exterior e o jardim tropical usam as espécies novas.
**Consequências:** catálogo com 150 materiais e 14 modelos (164 entradas, 53,9 MiB; os modelos somam cerca de 24 MB). A biblioteca não tem mais móveis nem luminárias prontos até o autor escolher outros. Substitui em parte a ADR-066 (método A e as 6 plantas) e a ADR-065 (origens da vegetação). Atualiza [05](05-geometry-and-rendering.md), [07](07-domain.md), [12](12-implementation-plan.md), [13](13-schedule.md) e [14](14-visualization-3d.md).

### ADR-066 - Método A (modelo CC0 em cartões) e forrações do terreno como material (Proposta; o autor revisa no PR; **substituída em parte pela ADR-067**: saíram o método A e as 6 plantas; as forrações ficam)
**Contexto:** pedido do autor em 2026-12-25: "copie o que for util dentro de cada pasta de planta pra biblioteca do software e faça as modificações necessarias, pra deixar leve" (pasta de exemplos do Poly Haven, mantendo o coqueiro), e "alguns desses são gramas e devem ser considerados como textura ou material [...] onde posso selecionar [...] o terreno pra ser essa grama [...] pensando em ser super leve". Antes, ele concordou com a divisão: método A (modelo CC0 pronto convertido em cartões) e método B (modelar a partir de imagens, como o coqueiro).
**Decisão:**
- **Método A** no pipeline (`plant-cards.ts`): o alfa das folhas vem do PNG à parte do Poly Haven (o glTF não o traz); folhas viram cartões curvos sobre a superfície ajustada em (u, v) (plantas e arbustos); as copas de árvore viram cachos fotografados num atlas, em pares de cartões cruzados; o tronco e os galhos grossos continuam geometria. Parâmetros e resultados no [05](05-geometry-and-rendering.md), "Método A".
- **Entram 6 plantas CC0** escolhidas pelo autor: jacarandá, abeto, *Didelta spinosa*, antúrio, samambaia e urtiga, com as miniaturas por variante desenhadas dos cartões. O coqueiro continua.
- **Grama e musgo não são modelos**: são materiais de uma categoria nova, `ground-cover` (grama-bermuda, grama alta, musgo), cada um um quadrado sem emenda, assado de cima a partir dos tufos do escaneamento (cor, normal e ORM; cerca de 400 KiB).
- **Terreno com cobertura:** `TerrainProps.cover` opcional (id de material, até 48 caracteres), escolhido no painel Propriedades. O 3D usa o material da biblioteca como acabamento do terreno; os tufos procedurais só nascem no terreno padrão ou numa forração marcada `tufts`. Sem migração: projeto antigo fica com a grama padrão.
- Termos da API do Poly Haven: continua VERIFICAR (ADR-065).
**Consequências:** catálogo com 150 materiais e 89 modelos (83,7 MiB, cerca de 8,7 MiB a mais: 7,6 MiB de plantas e 1,1 MiB de forrações). O pipeline lê os arquivos de 4k só na máquina do desenvolvedor; o app não baixa nada. Atualiza [05](05-geometry-and-rendering.md), [07](07-domain.md), [12](12-implementation-plan.md), [13](13-schedule.md) e [14](14-visualization-3d.md). Substitui em parte a ADR-065 (a vegetação deixa de ser só o coqueiro; o exemplo da *Didelta* passa a usar cartões).

### ADR-065 - Vegetação só do autor: sai toda a vegetação anterior; ferramenta Figuras com miniaturas (Proposta; o autor revisa no PR; **ajustada pela ADR-066** e **pela ADR-067**: a vegetação volta a ser só a que o autor cria, 14 espécies; **método substituído pela ADR-087** para plantas novas)
**Contexto:** pedido do autor em 2026-12-25, depois do teste dos coqueiros (ADR-064): "elimine todas as vegetações e bibliotecas e código de todas as vegetações com exceção desses coqueiros novos [...] a nova biblioteca de vegetação que vou usar vai ser exclusivamente de vegetações que vou criar", e "ao clicar em figuras (entourage) [...] abrir as opções existentes e cada uma deve ter uma imagem [...] a cada clique insere uma vegetação dessas".
**Decisão:**
- **Sai:** o elemento `vegetation` do `core` (tipo, ferramenta, planta, 3D de trabalho, campos de propriedades); o ez-tree (`@dgreenheck/ez-tree`) e as árvores do render realista e da vista ao vivo; as 7 espécies (tipo `species` do catálogo); os geradores de palmeiras, folhagens, cerca viva e buxinho; os 40 modelos de vegetação do Poly Haven (árvores, plantas, arbustos, flores, gramados).
- **Fica:** o coqueiro por cartões (três variantes), única vegetação do catálogo, origem própria. A luz das folhas (M9.1) e as normais de copa servem às próximas plantas do autor. O tufo de grama procedural do terreno continua (não é biblioteca).
- **Curadoria do autor, de qualquer clima** (ajuste de 2026-12-25): a biblioteca não é só tropical (seco, temperado, de interior). Entra o que o autor escolhe, de duas origens:
  - **plantas que o autor cria** pelo método dos cartões (doc 05), com imagens próprias;
  - **modelos CC0 prontos que o autor escolhe** (Poly Haven), processados pelo pipeline: redução aos três níveis de detalhe, texturas em WebP e miniaturas por variante. Exemplo: *Didelta spinosa*, 417 mil triângulos nas três plantas do original, em cartões de folha com cerca de 9,7 mil no nível 0 por variante (ADR-066).
  - Nada entra sem a escolha do autor. A licença fica registrada no catálogo, como no M8. O download é feito pelo pipeline, na máquina do desenvolvedor, nunca em uso. Termos da API do Poly Haven para uso comercial: VERIFICAR (a página corporativa atual diz que o uso é livre, inclusive comercial; um registro antigo do blog pedia contato).
- **Ferramenta Figuras** (`figures`): no painel Propriedades, uma grade com a miniatura de cada variante de vegetação do catálogo; escolhida uma, cada clique na planta insere um `library-object` com aquele modelo e variante, escala 1. Usa a mesma ferramenta da biblioteca, com outra fonte de padrões (`figure` nos padrões do editor).
- **Miniaturas por variante:** o pipeline desenha cada variante gerada num rasterizador próprio (sem GPU, sem dependência) e grava `content/thumbs/<id>-<n>.webp`; o catálogo ganha `thumb` opcional na variante.
- **Projetos antigos:** o instantâneo não valida o tipo do elemento, então arquivos com `vegetation` continuam abrindo; esses elementos ficam guardados e não são desenhados. Sem migração.
- **Método de referência** para as próximas plantas (imagens, recorte, cartão, copa, tronco, parâmetros): [05](05-geometry-and-rendering.md), "Vegetação por cartões". *Desde 2027-01-02 vale o pipeline do Blender (ADR-087).*
**Consequências:** uma dependência a menos; o pacote de conteúdo cai de cerca de 122 para cerca de 75 MiB (modelos 44,5 MiB); o catálogo fica com 147 materiais e 83 modelos. A cena "jardim tropical" passa a usar só coqueiros e pedras. Licenças do catálogo: CC0 ou própria. Atualiza [05](05-geometry-and-rendering.md), [07](07-domain.md), [12](12-implementation-plan.md), [13](13-schedule.md) e [14](14-visualization-3d.md).

### ADR-052 - SketchUp pelo OpenSKP em worker; objeto 3D importado como anexo de malha; instalador de teste (Aceita)
**Decisão (2026-12-23, M4.11, M4.8, M4.10):**
- **Adaptador:** `openskp` 1.11.0 fixado (MIT; earcut ISC, fflate MIT, flatbuffers Apache-2.0) só em `@grafita/interop/skp-io`, usado só pelo worker do main (mesmo executor do DXF: 1,5 GB e 60 s). Ler: até 64 MiB; a cena do OpenSKP (metros, Y para cima) vira milímetros com Z para cima, um grupo por material, no máximo 500 mil triângulos e 1 milhão de vértices. Gravar: formato 2021+, um grupo e um material por categoria (cores do estilo sombreado), cada triângulo uma face com arestas suaves, em polegadas. A resposta do worker é validada por Zod no main e de novo no renderer; o renderer não carrega o OpenSKP.
- **Objeto 3D importado** (`object3d`, ADR-036): geometria fixa num anexo binário próprio (`model/vnd.grafita.mesh`, "GMS1": grupos com cor, float32 e índices). Como o arquivo do projeto é hostil, a leitura confere cada contagem contra os bytes que restam e cada índice contra seu grupo. O contorno em planta é o fecho convexo dos vértices, calculado uma vez no worker e guardado (até 512 pontos). Fica onde estava no SketchUp, centrado na própria planta. Edita-se nome, posição, rotação, espelho e altura; a cor por grupo ainda não aparece no 3D (o 3D usa o material "mobiliário").
- **Cópia limpa (SEC-05):** um arquivo novo só com o modelo atual, sem versões nomeadas, sem anexos que nada usa, compactado (`VACUUM INTO`); nunca por cima do projeto aberto. Título, carimbo e desenho continuam (é o conteúdo que se quer enviar). O arquivo não guarda autor, máquina nem caminho (já era assim). PDF e DXF continuam sem metadados (ADR-045, ADR-046); o OpenSKP não lê usuário nem máquina.
- **Instalador de teste (M4.10):** `electron-builder` 26.18.0 (MIT, só desenvolvimento), NSIS sem assinatura. Main e preload passam a ser empacotados inteiros pelo electron-vite (sem `node_modules` no pacote); o hook `afterPack` aplica as Fuses (SEC-16) com a mesma configuração testada.

**Consequências:** instantâneo e esquema não mudam (só um valor novo de `mime`). Pendentes: o autor abrir no SketchUp um .skp exportado e rodar arquivos reais grandes; contorno côncavo, cores por grupo e decimação no polimento. Atualiza [04](04-bim-data-model.md), [05](05-geometry-and-rendering.md), [06](06-integrations.md), [12](12-implementation-plan.md) e [13](13-schedule.md).

### ADR-051 - Marcenaria como elemento de módulos; chapas e detalhamento derivados (Aceita)
**Decisão (2026-12-23, M4.1 a M4.5), resultado do mini-spike:**
- Um armário é um elemento `joinery`: um trecho de módulos lado a lado (largura, prateleiras, gavetas, portas de giro, de correr ou basculante, uma ou duas folhas), com altura, profundidade, chapa, fundo, rodapé recuado, altura de gaveta, material e altura do piso (aéreos são o mesmo elemento com altura do piso). Até 30 módulos. Validação: rodapé e duas chapas cabem na altura; as gavetas cabem no vão.
- O `core` guarda só os parâmetros. As **chapas** (laterais, base, tampo, fundo, rodapé, divisórias, prateleiras, portas, frentes de gaveta) são geradas no pacote de vistas, e delas saem a planta (como o mobiliário: o que se vê de cima; aéreos acima de 1,20 m em traço fino), o 3D e o **plano de corte** (peças agrupadas por função e medida).
- **Ajuste de largura:** mudar a largura total redistribui os módulos na proporção; o último absorve o arredondamento.
- **Detalhamento:** novo tipo de vista `joinery` que aponta para o elemento: vista frontal com cotas em cadeia (módulos, gavetas, total), vista interna com prateleiras cotadas, planta, corte lateral, isométrica em arame, nota de material e plano de corte. Tamanhos em milímetros de papel vezes a escala, então lê igual em 1:20 ou 1:25. "Detalhar marcenaria" cria a vista e a prancha na menor folha onde cabe (A3, A2, A1; 1:20 ou 1:25).
- **Biblioteca v1:** seis módulos prontos (balcão e aéreo de cozinha, guarda-roupa, gabinete de banheiro, rack de TV, estante) e cinco materiais.

**Consequências:** sem dependência nova e sem migração (valor novo de enum e campo opcional na vista). Pendentes: caixas de gaveta e ferragens fora do plano de corte, empilhar módulos dentro do mesmo elemento, bolhas de detalhe e chamadas, bordas (fita) no plano de corte. Atualiza [04](04-bim-data-model.md), [07](07-domain.md), [12](12-implementation-plan.md) e [13](13-schedule.md).

### ADR-050 - Vistas e pranchas no modelo; cortes por fatia dos sólidos; PDF de pranchas sem dependência nova (Aceita)
**Decisão (2026-12-23, M3):**
- Vistas salvas e pranchas são mapas próprios do modelo (`views`, `sheets`), não elementos: não têm nível nem geometria, e a prancha aponta para vistas. Instantâneo versão 5 e arquivo com schema 5 (tabelas `views` e `sheets`, migração testada). Dados do carimbo e lista de revestimentos ficam no projeto. Apagar uma vista a retira das pranchas; um nível com vistas não pode ser apagado.
- Corte e elevação fatiam os sólidos do registro 3D (os mesmos da vista 3D): triângulos que cruzam o plano viram anéis de corte; arestas de feição além do plano são amostradas a cada 10 mm e escondidas quando um triângulo mais próximo as cobre (grade de 500 mm para acelerar). Sem Manifold, sem WASM (mantém a ADR-047).
- A prancha é desenhada em milímetros de papel; cada vista entra escalada pela sua escala, e os textos das vistas são escritos para 1:50 e escalados. O PDF de pranchas usa o pdf-lib que já existe (M1.8), uma página por prancha, Helvetica WinAnsi (cobre o português), tintas azul e vermelha.
- O editor mostra o nível, uma vista ou uma prancha; ferramentas de desenho só valem onde há coordenadas de planta (nível, planta e forro). Cortes, elevações e pranchas são só leitura na tela.

**Consequências:** `core` ganha o elemento `device` e campos de revestimento no ambiente; o render2d deixa de recortar pelo campo de visão (frustum culling), que escondia o desenho quando a câmera se afastava da origem. Atualiza [04](04-bim-data-model.md), [05](05-geometry-and-rendering.md), [12](12-implementation-plan.md) e [13](13-schedule.md).

### ADR-049 - Pranchas técnicas no M3; render fotorrealista, arcos e demolição/construção na V1 (Aceita)
**Decisão do autor (2026-12-22):**
- O M3 ganha as plantas técnicas de interiores (revestimentos, planta baixa pós-reforma, forro, elétrica e luminotécnica com layout e cotas numa só) e a biblioteca de símbolos técnicos (M3.8 e M3.9), desenhadas antes no canvas de design. A implementação começa quando o autor pedir.
- O render fotorrealista (path tracing, luz física, reflexos) passa de "Futuro" para a V1 (M5.13).
- Paredes em arco e aberturas de forma livre vão para a V1 (M5.15).
- Plantas de demolição e construção (M3.3) vão para a V1 (M5.14); o filtro de fases do M2.9 fica no MVP.

**Consequências:** o M3 cresce em elementos novos no `core` (revestimento de ambiente, ponto elétrico, luminária) e perde o M3.3. As pranchas reais usadas como referência não entram no repositório nem no design: tudo foi redesenhado com dados de exemplo. Atualiza [02](02-features-roadmap.md), [05](05-geometry-and-rendering.md), [12](12-implementation-plan.md) e [13](13-schedule.md).

### ADR-048 - Push/pull (M2.8) vai para a V1 (Aceita)
O M2 fechou sem o push/pull, o item mais caro e o único que exige uma malha editável própria. A ordem de corte do doc 13 já o previa como terceiro candidato.
**Decisão do autor (2026-12-22):** o M2.8 (push/pull básico, grupos e componentes livres) sai do MVP e entra na V1 como M5.12, começando pelo mesmo mini-spike de malha. **Consequência:** o MVP modela com elementos BIM e mobiliário paramétrico, sem modelagem livre; o roadmap (doc 02) marca o item como V1.

### ADR-047 - Geometria do BIM básico: polygon-clipping e earcut, aberturas 3D sem booleanas (Proposta)
O M2 precisava de união e diferença de polígonos (paredes, ambientes, mobiliário em planta) e de furar paredes no 3D. Os ports JS do Clipper2 encontrados são BSL-1.0 ou sem manutenção; o Manifold (WASM) exigiria `wasm-unsafe-eval` na CSP, que o doc 11 proíbe.
**Decisão:** `polygon-clipping` 0.15.7 (MIT; robust-predicates Unlicense, splaytree MIT) para união, diferença e regiões fechadas; `earcut` 3.3.0 (ISC) para triangular; recorte por meio-plano e por faixa escrito em `geometry` (poucas linhas, testado). No 3D, a parede é extrudada por trechos: trechos sólidos inteiros e, em cada abertura, só o que fica abaixo do peitoril e acima da verga. Junções L, T e X resolvidas por nó (mitra limitada) e por recorte na face do hospedeiro (T), sem booleana.
Também no M2: tipos de parede padrão (alvenaria 15 e 25 cm, drywall 10 cm) entram por migração (schema 4) com ids fixos; a fase "nova" é a ausência de fase; câmera, sol (mês, hora) e filtro de fases são estado da interface até o M3 (vistas salvas); latitude e norte ficam no projeto.
**Consequência:** sem WASM e sem mudança de CSP; paredes em arco e aberturas de forma livre vão para a V1 (M5.15, ADR-049). Se booleanas 3D gerais forem necessárias (push/pull, M2.8), reavaliar Manifold com CSP própria num worker, por ADR.

### ADR-046 - PDF da vista com pdf-lib e imagem de base como anexo do projeto (Proposta)
**Contexto:** M1.7 e M1.8 (doc 12). A imagem de base precisa ir no arquivo do projeto, nas versões nomeadas e no PDF; o PDF precisa ser vetorial e não vazar dados (SEC-06).
**Decisão (Proposta):**
- **Imagem de base:** PNG ou JPEG até 32 MiB, guardado como anexo (`assets`). No modelo, no snapshot (v3) e no IPC vai em base64; no arquivo, como BLOB (esquema v3). O tamanho declarado no cabeçalho (até 20 000 px de lado e 100 megapixels) é conferido antes de qualquer decodificação: no main ao importar e no renderer ao abrir um projeto. A decodificação é feita pelo renderer, que roda em sandbox. Até calibrar, 1 pixel = 10 mm. **Calibrar** (CAL): dois cliques e a medida real digitada aplicam uma escala, como um só passo de desfazer.
- **PDF:** `pdf-lib` 1.17.1 (MIT, sem versão nova desde 2021, estável). Gera uma folha A3 (retrato se o desenho for mais alto que largo) com o desenho inteiro do pavimento, na menor escala padrão que caiba (1:20, 1:25, 1:50, 1:75, 1:100…), indicada no canto. Traços com espessura de pena em mm de papel (0,25 desenho; 0,18 cota; 0,13 hachura, cinza). Textos em Helvetica: caracteres fora do WinAnsi viram "?". Imagens por baixo. Sem Producer, Creator, autor, título ou datas.
- Montado no renderer a partir da mesma lista de primitivas da tela e do DXF; o main só grava os bytes (payload limitado a 256 MiB).

**Consequências:**
- Pranchas, carimbo, fontes embutidas (acentos e outros alfabetos) e escolha de escala ficam para o M3 (pranchas).
- Anexo apagado junto com a imagem fica no arquivo (o desfazer pode precisar dele); limpeza de anexos órfãos no polimento.

### ADR-045 - DXF: dxf-parser para ler, @tarikjabiri/dxf para gravar, num worker (Proposta)
**Contexto:** mini-spike do M1.6 (doc 12). Era preciso ler DXF do AutoCAD e de outros programas e gravar um arquivo que abra sem aviso, sem GPL e tratando o arquivo como entrada hostil (SEC-21, SEC-23).
**Decisão (Proposta):**
- **Leitura:** `dxf-parser` 1.1.2 (MIT; única dependência `loglevel`, MIT). É pequeno e estável, embora sem versão nova desde 2022. Ele roda num `worker_threads` do processo principal, com limite de memória (1,5 GB) e de tempo (60 s), e os avisos que ele imprime (com conteúdo do arquivo) são silenciados.
- **Validação:** a saída do parser também é hostil. Cada entidade passa por schema Zod (números finitos), com limites de 64 MiB por arquivo, 200 mil corpos, 8 níveis de bloco, 2 000 camadas e 1 000 caracteres por texto. A resposta é validada de novo no main e no renderer, e cada corpo passa pelo registro de elementos.
- **Entidades:** LINE, LWPOLYLINE/POLYLINE (bulge vira 8 cordas), CIRCLE, ARC, TEXT e MTEXT (formatação removida). INSERT é explodido, só com escala uniforme (com ou sem espelho). As demais (SPLINE, ELLIPSE, HATCH, DIMENSION…) são contadas como ignoradas e informadas ao usuário. XREF nunca é seguido. `$INSUNITS` converte para mm.
- **Gravação:** `@tarikjabiri/dxf` 2.10.1 (MIT, sem dependências, ativo). Grava AC1021 (AutoCAD 2007) em mm. O `$LASTSAVEDBY` (nome do pacote) sai em branco, sem autor, caminho ou data (SEC-06). Grava o que a planta mostra: cotas e hachuras saem como linhas e textos, e cada traço fica na camada do seu elemento.
- **Descartadas:** `@dxfom/dxf` (GPL-3.0), `dxf-writer` (parado) e `dxf` (mais dependências).

**Consequências:**
- `@grafita/interop` expõe a leitura só em `@grafita/interop/dxf-read` (usada pelo worker) e a gravação e os tipos na entrada principal (usada pelo renderer).
- Importar é um só passo de desfazer: as camadas usadas são criadas (ou reaproveitadas pelo nome) e a camada "0" vira "sem camada".
- **Pendente (o autor confirma):** rodar `pnpm verify:corpus` com os 4 DXF reais em `corpus/dxf/` (ainda vazio em 2026-12-22) e abrir no AutoCAD um DXF exportado para conferir que abre sem aviso. Se algum dos dois falhar, esta ADR é revista.
- Hachuras, cotas e blocos como blocos (sem explodir) entram no polimento, com ADR própria se mudar a biblioteca.

### ADR-044 - Um PR por bloco, com commits organizados (Aceita)
**Contexto (2026-12-22):** a fila de PRs do M0 (um por subentrega, cada branch partindo da anterior) gerou conflitos em cascata a cada merge (eslint.config.js, pnpm-lock.yaml, tsconfig.json, vitest.config.ts) e tempo perdido para resolvê-los.
**Decisão do autor:**
- Cada bloco vira **um único PR** contra a `main`, numa branch só.
- Dentro do PR, os **commits ficam separados e organizados** por subentrega ou assunto (Conventional Commits), e a **descrição do PR explica cada commit** e diz o que revisar em cada um.
- Continua igual: CI verde, `pnpm verify:pr`, pontos em aberto no PR, e o merge só pelo autor.

**Consequências:**
- Substitui na ADR-043 a "fila de PRs ordenada" (agora: um PR por bloco) e, na ADR-041, "cada uma com branch, PR e CI verde" (agora: cada subentrega é um ou mais commits do PR do bloco).
- O PR do Copilot continua separado (ele trabalha na nuvem, em branch própria), revisado por Claude antes do autor.
- Atualiza [13](13-schedule.md) e o CLAUDE.md.

### ADR-043 - Blocos grandes, fila de PRs e metas recalculadas por Claude (Aceita; fila de PRs substituída pela ADR-044)
**Contexto (2026-12-22):** os primeiros blocos levaram cerca de 30 minutos e ≈ 1% da cota semanal cada; o plano por bloco estava superdimensionado para o tempo real de execução.
**Decisão do autor:**
- Cada mensagem pede um bloco grande (um marco ou o resto dele). Claude executa as subentregas em sequência, sem esperar merge, numa fila de PRs ordenada, todos contra a `main`.
- Cada marco tem uma **meta** (que Claude persegue e recalcula sozinho ao fim de cada marco, conforme a dificuldade medida) e um **limite** (prazo do autor: MVP 2026-12-31, V1 2027-01-05), que só o autor muda.
- Metas iniciais: M0 2026-12-22, M1 12-23, M2 12-24, M3 12-25, **MVP 12-27**, **V1 12-30**. O fim do M1 é o ponto de controle de verdade.

**Consequências:**
- Substitui na ADR-041 a cadência de "subentregas fixas por bloco Noite/Dia"; os turnos de revisão do autor continuam.
- Cortes continuam sendo só decisão do autor.
- Atualiza [13](13-schedule.md) e o CLAUDE.md.

### ADR-042 - Sem spikes antes do produto; teste rápido do OpenSKP feito (Aceita)
**Decisão do autor (2026-12-21):**
- **M0-A1 (spike de geometria) eliminado.** Clipper2 e Manifold são bibliotecas maduras e usadas em produção; o risco que sobra é o código próprio de junções e cortes, coberto por TDD, propriedades e golden files no M2.2 e no M3.1. Se um problema estrutural aparecer lá, a frente para e o autor decide.
- **M0-A4 reduzido a um teste rápido com um arquivo**, feito em 2026-12-21: OpenSKP 1.11.0 leu um .skp real do **SketchUp 2026** (9,5 MB, 2.072 faces: 0,15 s para ler, 0,12 s para a cena, ~170 MB de memória) e gravou um .skp 2021+ que passa na verificação de integridade. Falta o autor abrir o arquivo gravado no SketchUp.
- O tempo ganho adianta o M0-B2 para o primeiro bloco e cria uma folga (D25) antes do M2.
- O corpus fica em `corpus/`, dentro do repositório e ignorado pelo git (com `*.skp`).

**Consequências:**
- Substitui na ADR-038 os spikes M0-A1 e M0-A4 e, na ADR-040, o teste com cerca de 10 arquivos (mais versões e arquivos grandes são testados no M4.11). Resolve o VERIFICAR do SketchUp 2026 na ADR-040 (leitura confirmada com arquivo real).
- Atualiza [10](10-risks-and-spikes.md), [12](12-implementation-plan.md) e [13](13-schedule.md).

### ADR-041 - Execução em dois blocos por dia, com Copilot, e V1 em 2027-01-05 (Aceita; cadência substituída pela ADR-043)
**Decisão do autor (2026-12-21):**
- A implementação roda em **dois blocos por dia**: **Noite** (executa à noite, o autor revisa de manhã) e **Dia** (executa de dia, o autor revisa no fim da tarde). Primeiro bloco: noite de 2026-12-21.
- **Nada é cortado.** MVP continua em **2026-12-31**; **V1 passa para 2027-01-05** (antes 2027-01-06). 2027-01-04 é a meta otimista, se não houver desvio.
- **Claude** executa e verifica no PC do autor (sem nuvem para arquivos reais). **GitHub Copilot** (coding agent, em GitHub Actions, sem acesso ao corpus) recebe tarefas isoladas e bem especificadas por issue; Claude revisa o PR do Copilot antes do autor.
- Comandos de rotina liberados em `.claude/settings.json`; commits intermediários na branch da subentrega; push e PR permitidos; **merge só pelo autor** (bloqueado nas permissões).
- Pipeline, divisão de tarefas, plano de tokens e corpus em [13](13-schedule.md).

**Riscos:**
- Ritmo de cerca de dois blocos por subentrega grande, sem folga até 2027-01-03; um desvio no M0 ou M2 consome a folga da V1. O ponto de controle de 2026-12-24 decide se a meta de 2027-01-05 se mantém.
- Cota de uso do Claude e do Copilot pode acabar antes do fim; Claude não lê a própria cota nem a do Copilot, então o autor confere no início de cada revisão e o bloco seguinte se ajusta.
- Copilot roda na nuvem do GitHub: nunca recebe arquivos reais, segredos ou tarefas de segurança, formato de arquivo ou interop.

**Consequências:**
- Substitui na ADR-037 a data da V1 e, na ADR-031, a cadência "uma subentrega por rodada" (agora: uma ou mais subentregas por bloco, cada uma com branch, PR e CI verde).
- Atualiza [12](12-implementation-plan.md), [13](13-schedule.md) e o CLAUDE.md.

### ADR-035 - Composição própria na instância: camadas de parede e configurador de esquadrias (Proposta)
**Contexto:** referência enviada pelo autor em 2026-12-17; evitar a criação de muitas famílias e tipos específicos. **Proposta:**
- A parede selecionada (uma ou várias) edita suas camadas (material, preenchimento em corte, espessura) e passa a ter uma composição própria copiada do tipo, com "Salvar como tipo" e "Voltar ao tipo".
- Portas e janelas ganham um configurador em diálogo: folhas, bandeira e abertura por folha, com elevação, corte e planta ao vivo.
- No MVP o configurador faz uma linha de folhas mais a bandeira; grades livres na V1.

**Consequências:**
- O modelo guarda a composição efetiva por instância, com referência ao tipo de origem ([04](04-bim-data-model.md) princípio 1).
- Afeta as subentregas de parede, porta e janela no [12](12-implementation-plan.md).
- Detalhes em [08](08-ux-ui.md) seção 2.2.

### ADR-029 - Reescopo: MVP centrado em desenho, marcenaria paramétrica e templates (Aceita)
**Contexto:** foco em entregar software funcionando. **Decisão do autor:** o MVP é **desenho 2D e 3D paramétrico + marcenaria paramétrica e modular (valores do usuário geram detalhamento e 3D) + templates de vista e prancha**. Ferramentas essenciais por aba listadas em [02](02-features-roadmap.md). A **V1** completa os ícones que faltam e traz **comercialização** (pagamento, M6). A **V2** traz a **IA com normas**.
**Consequências:** marcenaria paramétrica sobe de V1 para MVP (sai da lista de cortes); fichas de normas, "o que pesquisar" e ficha do terreno saem do MVP; terreno topográfico (ADR-028), tabelas/quantitativos e escadas L/U/rampas vão para a V1 (**PROPOSTO, o autor confirma**). Substitui parcialmente ADR-006 (IA passa de "sem IA até a V2" para "IA com normas na V2", que exige ADR de privacidade) e ADR-008 (a base curada de normas passa para a V2). ADR-016 permanece, mas o lançamento comercial é a V1 com pagamento. Plano em [12](12-implementation-plan.md): M4 reescrito, M5 vira "completar ícones", novo bloco V2.

### ADR-026 - Estrutura de UX para a Fase 4 (Aceita, direção A no gate G1)
**Decisão:** barra superior com abas de ribbon (Arquitetura, Desenho 2D, Modelagem 3D, Anotar, Vistas, Pranchas, Análise; Marcenaria na V1) com grupo **Modificar** sempre visível, **barra lateral única à esquerda** (Propriedades em cima, Navegador embaixo), abas de vistas com alternador 2D/3D/dividido, botão Vista 3D, ViewCube e barra de navegação. Estilo padrão de planta "Executivo cobre". Detalhes em [08](08-ux-ui.md) seção 2.1.

### ADR-030 - Edição por propriedades e faixa enxuta (Aceita)
**Contexto:** revisão do design em 2026-12-16. **Decisão do autor:** a faixa guarda ações; ajustes de vista, prancha e carimbo são feitos nas propriedades, ao clicar no objeto. Estilo, visibilidade, fase e modelo de vista vão para as propriedades da vista. Ferramentas da mesma família viram um botão (Linha, Formas, Hachura, Cota com cota de nível, Chamada). As abas Desenho e Vistas viram uma só, "Vistas" (ícones de desenho, depois de vista, depois de modificar). Camadas viram aba do Navegador. Revisões vão ao lado de Salvar, para o projeto todo. Grade de prancha removida. Ficha do terreno dentro de Tabelas. Vista 3D com sol editável e foto que duplica a vista. Vistas em abas, com tela dividida de divisórias arrastáveis e uma janela solta que pode ser expandida. Ferramentas com mensagem de ajuda, campos numéricos junto ao cursor, guias em vermelho escuro, 1º clique fixa e 2º define a direção (esquadrias, mobiliário) e paredes encadeadas com junção automática.
**Consequências:** complementa a ADR-026 e prevalece sobre o inventário das seções 4 e 4.1 do [08](08-ux-ui.md); detalhes, itens propostos e pontos abertos na seção 2.2. O modelo passa a guardar os dados de vista descritos no [04](04-bim-data-model.md).

### ADR-028 - Terreno com curvas de nível no MVP (Aceita)
**Decisão:** o MVP inclui terreno: limite do lote com recuos (ligado à ficha do terreno) **e** superfície topográfica gerada a partir de curvas de nível (linhas com cota) e pontos cotados, por triangulação. Corte/aterro e paisagismo ficam fora (V2+). Terreno é elemento do modelo BIM (`core`), não geometria de vista. **Pendências:** escolher e checar a licença da biblioteca de triangulação (ex.: Delaunay) e do import de curvas (DXF); estimar o impacto no prazo do MVP (ADR-027); adicionar subentrega ao doc 12.
