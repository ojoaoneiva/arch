# 08 - UX/UI

Este documento é o **briefing para a Fase 4** (design no Claude Design). Tudo aqui é **proposta** para ser refinada no protótipo: serve para o design começar de uma base concreta, não para travar decisões visuais. Cores, tipografia e estilo visual ficam para a Fase 4.

## 1. Princípios [PROPOSTO]

1. **Desenhe primeiro, refine depois.** Abrir e desenhar em segundos, com template pronto (nível, unidades, escala). Sem assistente de configuração obrigatório.
2. **BIM sem jargão.** Paredes se desenham como linhas com espessura em presets; junções, ambientes e níveis são automáticos. Fases viram "Existente / Demolir / Novo".
3. **Um clique entre 2D e 3D.** Botão de alternância sempre visível, e modo dividido (2D + 3D lado a lado).
4. **Entrada numérica em qualquer lugar**: começar uma linha e digitar o comprimento; Tab alterna campos.
5. **Inferências visíveis e confiáveis** (indicadores de snap claros).
6. **Tudo sincronizado**: editar na planta atualiza 3D, cortes e pranchas, sem botão de atualizar.
7. **Divulgação progressiva**: propriedades mostram o essencial; avançado recolhido.
8. **Atalhos e barra de comandos** com aliases familiares ao AutoCAD (`L`, `M`, `CO`...) e do SketchUp. [VERIFICAR conjunto]
9. **Feedback < 100 ms** nas edições; operações longas com progresso e cancelamento.
10. **Erro nunca destrói trabalho**: desfazer ilimitado, autosave, recuperação.
11. **Menos telas, mais contexto**: o que importa aparece perto do cursor ou do objeto selecionado.

## 2. Estrutura geral da tela

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ [Arquivo] ↶ ↷ 💾 │ Nome do projeto*          │ Busca de comando (Ctrl+K) │ ⚙ ?   │  Barra de título
├──────────────────────────────────────────────────────────────────────────────┤
│ Arquitetura | Desenho 2D | Modelagem 3D | Anotar | Vistas | Pranchas | Análise│  Abas (ribbon)
│ [ botões grandes do grupo ativo, agrupados por rótulo ]                       │
├──┬─────────────────────────────────────────────────────────────┬─────────────┤
│M │ [Planta N1] [Planta N2] [3D] [Corte A] [Prancha 01] [+]  2D|3D|⧉ │ Propriedades│
│o │                                                             │ Projeto     │
│d │                       ÁREA DE TRABALHO                      │ Biblioteca  │
│i │         (2D, 3D, prancha ou tabela, conforme a aba)         │ Normas      │
│f │                                              [ViewCube/Nav] │             │
├──┴─────────────────────────────────────────────────────────────┴─────────────┤
│ Comando: ________   Snap ▾  Orto  Grade │ Nível: N1 │ Fase: Todas │ 1:50 │ X Y │  Barra de status
└──────────────────────────────────────────────────────────────────────────────┘
```

Zonas:

| Zona | Função |
|---|---|
| **Barra de título** | Menu Arquivo, desfazer/refazer/salvar, nome do projeto (asterisco = alterações), busca de comando, preferências, ajuda |
| **Abas (ribbon)** | Ferramentas agrupadas por fluxo de trabalho; só o grupo ativo aparece; botões grandes com ícone e rótulo; recolhível |
| **Coluna "Modificar" (esquerda)** | Ferramentas de edição sempre à mão (selecionar, mover, copiar...), estilo AutoCAD/SketchUp; recolhível |
| **Abas de vistas** | Vistas abertas como abas (planta, 3D, corte, prancha, tabela); alternador **2D / 3D / dividido** à direita |
| **Área de trabalho** | Desenho, modelo, prancha ou tabela; navegação (ViewCube, zoom, pan) |
| **Painel direito** | Quatro abas: **Propriedades** (contextual), **Projeto** (navegador), **Biblioteca**, **Normas** |
| **Barra de status** | Linha de comando, snaps, ortogonal, grade, nível atual, fase atual, escala da vista, coordenadas, aviso de salvamento |

Elementos flutuantes: **campo numérico flutuante** junto ao cursor; **mini-barra contextual** ao selecionar (mover, copiar, apagar, propriedades, mais); **menu de contexto** com botão direito; **tooltips** com nome, atalho e dica curta.

## 2.1 Decisão do autor após o brainstorm (G1) [DECIDIDO]

Direção escolhida: **A (faixa clara)**, com estas mudanças em relação ao esquema acima:

1. **Uma única barra lateral à esquerda**: **Propriedades em cima**, **Navegador embaixo** (com abas Projeto e Biblioteca). Não há painel à direita; a área de trabalho ocupa o resto da largura. A ficha de normas vira uma linha resumida nas propriedades ("Norma · 2 referências") que abre o detalhe.
2. **Ribbon mais completo** na aba Arquitetura: Seleção · Construir (parede, piso, forro, cobertura, escada, rampa, guarda-corpo) · Aberturas (porta, janela, vão) · Ambientes · Referência (nível, eixo) · Biblioteca (componente, mobiliário) · **Modificar** (mover, copiar, girar, espelhar, alinhar, aparar, deslocar, apagar), este último visível em todas as abas. A coluna lateral "Modificar" deixa de existir.
3. **3D mais fácil, como no Revit**: botão **Vista 3D** na barra de título, **cubo de vistas (ViewCube)** no canto da área de trabalho e barra de navegação (orbitar, pan, zoom janela, enquadrar tudo, perspectiva), além do alternador 2D / 3D / Dividido.
4. **Estilo de planta**: o padrão do editor é o "Executivo cobre" (referência do autor): piso com textura, paredes pretas, anotações em cobre e serifa, caixas de medidas (W/H), cotas em cadeia e chamadas com ponto. Ver [07](07-domain.md).
5. Acento da interface: verde-petróleo (ajustável); anotações em cobre pertencem ao estilo da planta, não à interface.

## 2.2 Comportamentos definidos na revisão do design (2026-12-16, ADR-030)

Esta seção registra **onde cada coisa é editada e o que acontece ao clicar**, inclusive o que ainda não aparece no protótipo ou só será implementado depois. Onde conflitar com as seções 2, 3, 4 e 4.1, **vale esta**. [DECIDIDO] = pedido do autor. [PROPOSTO] = interpretação a confirmar.

### Regra geral [DECIDIDO]

- A **faixa** tem ações e ferramentas. **Ajustar o que já existe** (vista, prancha, carimbo, elemento) é nas **Propriedades**, depois de clicar no objeto.
- Ferramentas da mesma família viram **um botão**, com as opções ao expandir.

### Vistas: tudo nas propriedades da vista [DECIDIDO]

| O que alterar | Onde |
|---|---|
| Estilo gráfico | Propriedades da vista |
| Visibilidade de categorias | Propriedades da vista |
| Visibilidade de um elemento | Propriedades do elemento ("visível nesta vista") |
| Fase (Todas, Existente, Demolir, Novo) | Propriedades da vista |
| Modelo de vista (aplicar, salvar) | Propriedades da vista |
| Nível de detalhe (baixo, médio, alto) | Propriedades da vista [PROPOSTO] |
| Escala da vista (1:50 etc.) | Propriedades da vista [PROPOSTO] |

- **Vista de detalhe** (ampliação) é um tipo de vista, em **Nova vista**; muda-se escala e estilo nas propriedades dela. [PROPOSTO o item no menu]
- **Escalar** (redimensionar objetos) fica no grupo **Modificar**, em todas as abas. Não confundir com a escala da vista. [DECIDIDO]
- A separação do painel em abas "elemento" e "Vista", usada no protótipo, é [PROPOSTO]; o doc prevê propriedades da vista quando não há seleção.

### Pranchas e carimbo

- Toda prancha já nasce com **carimbo pré-configurado**. [DECIDIDO]
- **Clicar na prancha**: editar nas Propriedades o que for dela (formato, escala etc.). [DECIDIDO]
- **Clicar no carimbo**: editar o carimbo nas Propriedades: campos, **desenhar as divisões**, adicionar **logo** e demais ajustes. Não há botão de carimbo na faixa. [DECIDIDO]
- Na faixa ficam só **Nova prancha** e **Inserir vista**; escala do viewport vai para as propriedades. [PROPOSTO]
- **Grade/alinhamento de prancha**: removida. [DECIDIDO] A grade de desenho da área de trabalho (barra de status) não mudou.
- A implementar depois (o protótipo mostra só os botões): desenhar, apagar, dividir e unir células do carimbo; importar logo (arquivo externo, seguir [11](11-security-and-privacy.md)); salvar carimbo como padrão. [PROPOSTO] Faixa do editor avançado: [ABERTO], hoje V1 no [02](02-features-roadmap.md).

### Revisões [DECIDIDO]

Ícone **ao lado de Salvar**, na barra de título, fora das abas: vale para o projeto inteiro (arquitetura e pranchas). O carimbo mantém o campo "Revisão". [ABERTO] o que o ícone abre e a relação com as versões nomeadas ([04](04-bim-data-model.md)).

### Aba única "Vistas" [DECIDIDO]

As abas **Desenho** e **Vistas** são uma só, chamada **Vistas**. Ordem dos ícones: **desenho** (e anotação), depois **vista** (vistas, pranchas, saída, tabelas, medir), depois **Modificar**.

### Vistas: agrupamentos dos ícones de desenho [DECIDIDO]

| Botão | Opções ao expandir |
|---|---|
| **Linha** (ícone de linha) | Linha, polilinha, arco; spline e linha de detalhe [PROPOSTO] |
| **Formas** (nome sugerido pelo autor) | Retângulo, círculo; polígono e elipse [PROPOSTO] |
| **Hachura** | Hachura, região |
| **Cota** (um só ícone) | Todas as cotas e cotas de nível: linear, alinhada, angular, raio/diâmetro, nível |
| **Chamada** | Chamada, etiquetas (ambiente, esquadria/elemento) |

- **Cota de nível**: aparece dentro de Cota. A divisão em "em planta" e "em corte/elevação" é [PROPOSTO]. Editar uma cota: selecioná-la e usar as Propriedades [PROPOSTO]; que parâmetros são editáveis: [ABERTO].
- **Camadas** saem da faixa e viram **aba dentro do Navegador**. [DECIDIDO]
- **Ficha do terreno** fica dentro de **Tabelas**. [DECIDIDO]

### Grupo Modificar (todas as abas) [DECIDIDO]

Mover, rotacionar, copiar, escalar, espelhar, apagar, deslocar (offset), matriz linear, matriz polar, conectar, estender, concordância (fillet, arredondar cantos), chanfro, aparar, união, diferença e interseção. **Alinhar** foi mantido do inventário anterior. Ferramentas da mesma família ficam num só botão, com as opções ao expandir:

| Botão | Opções ao expandir |
|---|---|
| Matriz | linear, polar |
| Aparar e estender | aparar, estender, conectar |
| Cantos | concordância (fillet), chanfro |
| Booleanas | união, diferença, interseção |

Os demais têm ícone próprio. Os agrupamentos e seus nomes são [PROPOSTO] (pedido do autor: unir o que faz sentido). Substitui a lista do item 2 da seção 2.1 e da seção 4.1.

[ABERTO] Faixa do roadmap ([02](02-features-roadmap.md)) das que ainda não estavam previstas, e sobre quais objetos atuam união, diferença e interseção (desenho 2D ou também sólidos). Booleanas e chanfro/concordância são operações geométricas: usar biblioteca, sem kernel próprio, com licença verificada.

### Vista 3D

- Barra própria e mínima: **fechar, expandir, sol, projeção/estilo** (esquerda) e **câmera**; **cubo de vistas** à direita. [DECIDIDO]
- **Projeção**: axonométrica ou perspectiva. **Estilo**: porcelana ou aramado. [PROPOSTO os nomes]
- **Sol**: ao clicar, editar pela própria cena (arrastar o sol na trajetória; girar o anel para definir o norte). [DECIDIDO mostrar como se edita] Sombras acompanham.
- **Câmera (foto)**: cria uma **vista duplicada** com a posição da câmera e o sol definidos; nela, sol e câmera continuam editáveis, sem alterar a original. [DECIDIDO]
- **Cubo de vistas**: indica onde está o norte e de que ângulo se vê, sem números. Faces nomeadas (Frente, Direita, Topo...); clicar numa face alinha a câmera. [PROPOSTO o clique]
- [PROPOSTO] O **norte** é do projeto (do terreno), não de cada vista. A trajetória real do sol depende de latitude, longitude e data: [ABERTO] onde informar. No Brasil o sol passa pelo norte na maior parte do país.

### Janelas e vistas (abas, divisão e janela solta)

- **Cada vista abre numa aba** (planta, corte, 3D, prancha, tabela), como no Revit. [DECIDIDO, o autor delegou a escolha]
- O **nome da vista aparece uma só vez**: não há faixa de abas geral acima de um cabeçalho repetido. Cada painel tem as suas próprias abas, que são o cabeçalho dele. [DECIDIDO]
- **Dividir a tela:** arrastar uma aba para o lado cria um painel. Painéis expandidos ocupam a **altura toda**; a **divisória é arrastável** e o duplo clique iguala os tamanhos. [DECIDIDO]
- **Janela solta ou expandida:** o mesmo botão alterna (setas para fora expandem, para dentro soltam). A solta flutua sobre a vista, pode ser movida e redimensionada e encaixa nos cantos; **uma por vez**. [DECIDIDO o comportamento; PROPOSTO o limite de uma e o encaixe]
- Limite de três a quatro painéis, com largura mínima. [PROPOSTO]
- A **vista ativa** tem destaque; as ferramentas atuam nela e as Propriedades são dela. [PROPOSTO]
- **Fechar** só fecha a janela; a vista continua no Navegador. Ações globais ficam na barra de título, nunca sobre a vista. [PROPOSTO]
- Seleção destacada em todas as vistas abertas. [PROPOSTO]
- O arranjo da tela é preferência do usuário, fora do modelo BIM. [PROPOSTO]
- Aba fixa **"Mesa"** com vistas 2D dispostas livremente lado a lado, como no AutoCAD: depois; faixa do roadmap [ABERTO]. Se as posições forem salvas, vão para o arquivo do projeto.

### Ferramentas: como desenhar, inserir e modificar [DECIDIDO, salvo onde indicado]

Vale para todas as ferramentas que criam ou alteram objetos. O protótipo está nas pranchas da linha 8 do design.

**Mensagem de ajuda.** Ao ativar uma ferramenta aparece, no alto da área de trabalho, uma linha com o nome da ferramenta e o próximo passo (ex.: "Parede · clique para adicionar pontos"). Ela muda a cada etapa.

**Campos numéricos ao lado do cursor.** Durante o gesto aparecem os campos (comprimento e ângulo; distância e ângulo; só ângulo). Sem digitar nada, os valores acompanham o cursor. Digitando, o valor passa a mandar. **Tab** alterna entre os campos. [PROPOSTO: Enter confirma o que foi digitado e segue para o próximo ponto]

**Guias de apoio e cotas temporárias** usam um **vermelho escuro** (provisório `#9F2A2E`), em toda a interface, sempre que algo é medido ou alinhado enquanto se desenha ou seleciona. Isso vira o token "guia" no sistema de design e não é usado para outra coisa.

| Ferramenta | Comportamento |
|---|---|
| **Parede** | Clique no primeiro ponto; a parede estica até o cursor. Cada clique fixa um ponto e **já começa a parede seguinte, ligada à anterior**. **Esc** termina. Ao se encontrarem, as paredes **se unem sozinhas** (junção automática dos cantos) [PROPOSTO: nome "junção"; o autor disse "fillet"]. Lado, espessura e alinhamento **não** são escolhidos no gesto: ficam nas Propriedades. |
| **Guia de 90°** | Quando o novo trecho fica perpendicular (ou alinhado) ao anterior, a guia fica **sólida e mais forte**, aparecem o símbolo de ângulo reto e o rótulo "90°". Fora disso, a guia é tracejada e o ângulo aparece num arco. O mesmo vale para os eixos na primeira parede. |
| **Esquadrias e mobiliário** | Ao mover, mostram a posição prévia e as **distâncias até as paredes ou os cantos**. **Tab** inverte o lado (dobradiça da porta) ou gira o objeto 90°. **1º clique** fixa a posição. **2º clique** define a direção (sentido de abertura, direção do móvel) e confirma. A ferramenta continua ativa para inserir outro; **Esc** sai. |
| **Mover, copiar, girar** | Primeiro clique define o **ponto base** (ou o **centro**, no girar). Depois, o objeto acompanha o cursor com a posição original esmaecida, linha guia entre base e destino e campos de distância e ângulo (só ângulo no girar). Clique confirma; Esc cancela. Aplicável aos demais comandos do grupo Modificar [PROPOSTO]. |

**Parede já existente, selecionada:** o painel mostra posição (início e fim em X e Y), comprimento, espessura, altura, alinhamento, tipo, base e topo, visibilidade. Na tela aparecem **cotas em vermelho escuro**: comprimento, distância até as paredes vizinhas dos dois lados e folgas nas pontas, além das linhas de alinhamento tracejadas. Clicar em outra parede troca a seleção.

**Propriedades durante a ferramenta:** o painel já mostra as propriedades do que será criado (ex.: espessura, altura, alinhamento e tipo da parede), editáveis antes e depois de criar.

[ABERTO] Enter ou Esc para terminar a sequência de paredes (o exemplo de referência usa Enter; aqui a definição do autor é Esc). Se Enter fecha o trecho digitado, está no protótipo como "confirmar e seguir". [ABERTO] Ordem de prioridade das guias quando várias coincidem (ortogonal, alinhamento com pontos existentes, grade).

## 3. Painel direito (substituído pelo item 1 da seção 2.1; conteúdo mantido)

- **Propriedades**: sem seleção, mostra as propriedades da **vista** (nível, escala, estilo gráfico, fase, visibilidade); com seleção, mostra tipo e parâmetros do elemento (instância e tipo), com edição direta e campos numéricos. Múltiplos selecionados mostram só o comum.
- **Projeto** (navegador): árvore de Níveis, Vistas (plantas, forros, cortes, elevações, 3D), Pranchas, Tabelas, Tipos (paredes, portas...), Fases. Duplo clique abre a vista; arrastar vista para prancha.
- **Biblioteca**: componentes (esquadrias, mobília, louças), materiais, texturas, símbolos, estilos; busca e favoritos; arrastar para a área de trabalho.
- **Normas**: ficha contextual do ambiente/elemento selecionado, referências, "o que pesquisar", ficha do terreno.

## 4. Inventário de botões por aba

> Os agrupamentos e as remoções da seção 2.2 (ADR-030) prevalecem sobre este inventário e sobre a proposta B (4.1).

Marcação: **(V1)** entra na V1; sem marca é MVP. Cada botão tem ícone, rótulo (pt-BR), atalho e tooltip.

### Arquivo (menu)
Novo (a partir de template: Interiores, Reforma, Residencial, Comercial) · Abrir · Recentes · Salvar · Salvar como · **Salvar versão...** · **Histórico de versões** · **Salvar cópia limpa** · Importar (DXF, Imagem/PDF base, glTF/OBJ, SKP (V1)) · Exportar (PDF, DXF, PNG, glTF/OBJ, SKP (V1), Tabelas CSV/XLSX) · Imprimir · **Configurações do projeto** (unidades, jurisdição, idioma dos documentos, fases, níveis) · Preferências (idioma, tema, atalhos, autosave, privacidade/telemetria) · Atalhos de teclado · Sobre · Ajuda

### Barra de título
Desfazer · Refazer · Salvar · Busca de comando (Ctrl+K) · Preferências · Ajuda

### Aba **Arquitetura** (elementos BIM)
Parede (com seletor de tipo/espessura) · Porta · Janela · Laje/Piso · Forro · Cobertura · Escada · Rampa · Ambiente · Nível · Vão/abertura · Componente (da biblioteca) · Guarda-corpo (V1) · Pilar/Viga (V1) · Pé-direito/alturas

### Aba **Desenho 2D**
Linha · Polilinha · Retângulo · Círculo · Arco · Polígono · Elipse (V1) · Spline (V1) · Hachura · Criar bloco · Inserir bloco · Camadas · Importar base (DXF/imagem)

### Aba **Modelagem 3D**
Empurrar/Puxar · Mover · Girar · Escalar · Deslocar face · Retângulo/Círculo/Linha no plano · Criar grupo · Criar componente · Unir / Subtrair / Interseção · Plano de corte 3D · Pintar (material) · Medir · Guias · Cenas/Câmeras · Eixos

### Aba **Anotar**
Cota linear · Cota alinhada · Cota angular · Cota de raio/diâmetro · Cota de nível · Texto · Chamada (leader) · Etiqueta de ambiente · Etiqueta de esquadria/elemento · Símbolo (norte, etc.) · Região preenchida · Linha de detalhe · Marcador de corte · Marcador de elevação · Legenda · Escala gráfica · Nuvem de revisão (V1)

### Aba **Vistas**
Nova planta · Nova planta de forro · Novo corte · Nova elevação · Nova vista 3D/câmera · Duplicar vista · **Estilo gráfico** (seletor: técnico, executivo; humanizado, apresentação (V1)) · Escala · Detalhe (baixo/médio/alto) · **Fase / filtro** (Todas, Existente, Demolir, Novo) · Visibilidade de categorias/camadas · Modelo de vista (salvar/aplicar)

### Aba **Pranchas**
Nova prancha · Escolher carimbo/template · Inserir vista na prancha · Escala do viewport · Campos do carimbo · Grade/alinhamento · Revisões (V1) · Editor de carimbo (V1) · Exportar PDF (prancha / conjunto) · Configurar impressão

### Aba **Análise**
Quadro de áreas · Tabela de esquadrias · Acabamentos por ambiente · Nova tabela de quantitativos · **Ficha do terreno** (TO, CA, TP, recuos) · **Normas e referências** · **O que pesquisar** (checklist do projeto) · Medir distância/área · Verificar projeto (V1)

### Aba **Marcenaria** (V1)
Armário · Bancada · Painel · Módulo (gavetas, portas, prateleiras) · Lista de peças · Detalhamento automático

### Coluna **Modificar** (sempre visível)
Selecionar · Mover · Copiar · Girar · Espelhar · Escalar · Deslocar (offset) · Aparar · Estender · Unir · Dividir · Concordância (fillet) · Matriz · Alinhar · Explodir · Apagar

### Navegação e visualização (sobre a área de trabalho e barra de status)
Zoom extensão · Zoom janela · Pan · Orbitar · ViewCube (vistas padrão) · **Alternador 2D / 3D / dividido** · Perspectiva/ortogonal · Estilo visual 3D (arame, linhas ocultas, sombreado, texturizado) · Sombras · Seção/corte rápido · Snaps (ligar/desligar tipos) · Ortogonal · Grade · Unidade · Escala da vista · Nível atual · Fase atual

## 4.1 Proposta B: faixa compacta (comparar com a seção 4) [PROPOSTO]

A seção 4 acima fica **intacta** (versão A, "como está hoje"). Esta é a versão B, mais limpa, para comparar. Nada aqui é decidido; se aprovada, substitui a seção 4 e o item 2 da seção 2.1, com ADR.

### Regras da faixa B

1. **Todos os ícones do mesmo tamanho**: ícone de 24 px (hoje são botões "grandes") em célula de ~48 x 56 px, **rótulo embaixo** em uma linha, fonte pequena. Sem botão "grande" nem "pequeno" misturados.
2. **Variações escondidas**: ferramentas da mesma família viram **um botão com ▾ discreto** no canto do ícone. O clique abre um **popover para baixo** com as variações (ícone, nome, atalho). Só agrupa o que é a mesma ação com variações (cota, curva, booleanas). **Coisas que fazem sentido separadas ficam separadas** (parede, piso, forro, telhado, porta, janela...).
3. **Seletor de tipo/espessura da parede** (e equivalentes) sai da faixa e vai para uma **barra de opções contextual** logo abaixo, que aparece só com a ferramenta ativa. Idem para escala e detalhe quando forem campos, não ações.
4. **Modificar** continua visível em todas as abas (como no item 2 da seção 2.1), mas **sem repetir** na aba o que já está nele (mover, girar e escalar saem da aba Modelagem 3D).
5. **Orçamento de largura**: notebook de 1366 px comporta ~26 células de 48 px. Cada aba tem no máximo ~15 botões + Modificar (11). Se faltar largura, o grupo Modificar vira um único botão "Modificar ▾".
6. Rótulos curtos (cabem em ~10 caracteres, truncam com tooltip completo); layouts toleram +30% de texto (seção 6).
7. Ordem dos grupos: da ação mais frequente para a menos frequente; rótulo do grupo opcional (a decidir no protótipo).

Notação abaixo: **▾** = botão com variações escondidas, listadas entre parênteses. (V1) = só na V1. Grupos separados por ` | `.

### Modificar (visível em todas as abas)
Selecionar · Mover · Copiar ▾ (Copiar, Matriz) · Girar · Espelhar · Escalar · Deslocar · Alinhar · Aparar ▾ (Aparar, Estender, Concordância) · Editar ▾ (Unir, Dividir, Explodir) · Apagar
(11 botões; antes eram 16 itens.)

### Aba **Arquitetura**
Parede · Piso · Forro · Telhado · Escada ▾ (Escada, Rampa) · Guarda-corpo · Estrutura ▾ (Pilar, Viga) (V1) | Porta · Janela · Vão | Ambiente | Nível · Eixo | Componente ▾ (Mobiliário, Louças e metais, Outros da biblioteca)

15 botões. Mudanças: Rampa entra em Escada (mesma família, circulação vertical); Pilar e Viga entram em Estrutura; Mobiliário entra em Componente; "Pé-direito/alturas" sai da faixa (é propriedade do nível, fica nas Propriedades); tipo/espessura da parede vai para a barra de opções.

### Aba **Desenho 2D**
Linha · Polilinha · Retângulo ▾ (Retângulo, Polígono) · Círculo ▾ (Círculo, Elipse (V1)) · Arco · Spline (V1) | Hachura | Criar bloco · Inserir bloco | Camadas · Importar base ▾ (DXF, Imagem/PDF)

11 botões.

### Aba **Modelagem 3D**
Empurrar/Puxar · Deslocar face · Desenhar no plano ▾ (Retângulo, Círculo, Linha) | Grupo · Componente | Booleanas ▾ (Unir, Subtrair, Interseção) | Plano de corte · Pintar · Medir · Guias · Cenas/Câmeras · Eixos

12 botões. Mover, Girar e Escalar saem daqui (já estão em Modificar).

### Aba **Anotar**
Cota ▾ (Linear, Alinhada, Angular, Raio/Diâmetro) · Cota de nível | Texto · Chamada · Etiqueta ▾ (Ambiente, Esquadria/elemento) · Símbolo | Região preenchida · Linha de detalhe · Nuvem de revisão (V1) | Marcador ▾ (Corte, Elevação) | Legenda · Escala gráfica

13 botões. Cota de nível fica separada de Cota porque mede elevação, não distância.

### Aba **Vistas**
Nova vista ▾ (Planta, Planta de forro, Corte, Elevação, 3D/câmera) · Duplicar vista | Estilo gráfico ▾ (Técnico, Executivo; Humanizado, Apresentação (V1)) · Escala ▾ (mostra o valor atual, ex.: 1:50) · Detalhe ▾ (Baixo, Médio, Alto) | Fase ▾ (Todas, Existente, Demolir, Novo) · Visibilidade | Modelo de vista ▾ (Salvar, Aplicar)

8 botões. Aqui os ▾ são **seletores de estado**: o rótulo embaixo mostra o valor atual (ex.: "1:50", "Executivo").

### Aba **Pranchas**
Nova prancha · Inserir vista · Escala do viewport ▾ | Carimbo ▾ (Escolher template, Campos, Editor (V1)) | Grade · Revisões (V1) | Exportar PDF ▾ (Prancha, Conjunto) · Configurar impressão

8 botões.

### Aba **Análise**
Quadro de áreas · Tabela de esquadrias · Acabamentos · Nova tabela | Ficha do terreno · Normas · O que pesquisar | Medir ▾ (Distância, Área) · Verificar projeto (V1)

9 botões. As tabelas ficam separadas porque são relatórios diferentes e muito usados.

### Aba **Marcenaria** (V1)
Armário · Bancada · Painel · Módulo | Lista de peças · Detalhamento

6 botões.

### Pontos a decidir ao comparar A e B [ABERTO]

- **Clique no botão com ▾**: abre o popover direto (como pedido) **ou** executa a última variação usada e só a seta abre a lista (botão dividido, como Word/Revit)? A segunda é mais rápida para quem repete, mas exige dois alvos de clique.
- **▾ discreto** no canto do ícone ou ao lado do rótulo? Testar nos dois no protótipo.
- Modificar sempre visível em 1366 px: caber ou virar "Modificar ▾"?
- Ícones sem texto exigem conjunto bem desenhado (Fase 4.6); o rótulo embaixo compensa.

## 5. Telas e estados a prototipar na Fase 4

1. **Tela inicial**: novo projeto (templates), recentes, tutorial curto, recuperar após falha.
2. **Editor com planta**: foco em desenhar paredes e esquadrias (ribbon Arquitetura).
3. **Editor com 3D** e **modo dividido 2D+3D**.
4. **Vista de corte/elevação** e **planta de demolição/construção** (fases).
5. **Troca de estilo gráfico** da mesma planta (técnico -> humanizado).
6. **Prancha** com viewports e carimbo.
7. **Tabela de quantitativos** com coluna de preço.
8. **Ficha de normas** de um ambiente + ficha do terreno.
9. **Biblioteca** e arrastar componente.
10. **Configurações do projeto** e **preferências** (inclui privacidade).
11. **Estados vazios, erros, carregamento, importação com relatório, recuperação de projeto, histórico de versões.**
12. **Tema claro e escuro**; densidade compacta; ajuste para telas pequenas (notebook 1366x768) e grandes.

## 6. Design system [PROPOSTO]

- Base: **Tailwind CSS + shadcn/ui (Radix) + Lucide**, documentado em **Storybook**.
- Tokens: cores (claro/escuro), grade de 4 px, escala tipográfica, raios, sombras, espaçamento, duração de animação. Densidade compacta.
- Componentes próprios de CAD: ribbon com abas, coluna de ferramentas, grade de propriedades, árvore de projeto, campo numérico flutuante, indicador de snap, régua, barra de comandos, seletor de estilo gráfico, visualizador de prancha, ViewCube.
- Acessibilidade: operação por teclado, foco visível, contraste adequado, rótulos para leitores de tela onde fizer sentido.
- Internacionalização: layouts toleram +30% de texto; sem concatenação; ícones sem texto embutido.
- Cores de CAD (fundo da área de trabalho, seleção, snap) configuráveis.

## 7. Perguntas para a Fase 4 [ABERTO]

- Tema padrão (claro ou escuro) e identidade visual.
- Ribbon recolhido por padrão ou aberto?
- Coluna "Modificar" fixa ou apenas atalhos + mini-barra? **Pedir ao design duas variantes** (com coluna e só com abas + mini-barra contextual) e escolher testando.
- Conjunto final de atalhos.
- Nome e logotipo (checar INPI e domínio antes, R14).

## 8. Processo da Fase 4: aprovar cedo, gastar pouco [PROPOSTO]

Objetivo: chegar a um design **muito bom** com portões de aprovação cedo, antes de multiplicar telas. Cada etapa só começa depois da aprovação da anterior.

| Etapa | O que é | Fidelidade | Portão |
|---|---|---|---|
| **4.0 Referências** | 5 a 8 referências (apps e telas que você gosta, e o que não gosta), tom da marca em 3 palavras | Texto e imagens | Você confirma o rumo |
| **4.1 Brainstorm** | 3 direções visuais diferentes de **uma só tela** (o editor com planta), iteradas rápido por conversa | Baixa, em tons de cinza + 1 cor de acento | **G1**: você escolhe uma direção |
| **4.2 Núcleo da marca** | Cor, tipografia, formas (raios, densidade), estilo de ícone, logotipo preliminar, claro/escuro, num "quadro de estilos" | Média | **G2**: você aprova o núcleo |
| **4.3 Tokens** | Conjunto mínimo e semântico (cores, espaçamento, tipografia, raios, sombras, movimento) em arquivo único | Dados | **G3**: tokens congelados |
| **4.4 Tela completa de referência** | O editor principal, completo, usando só os tokens | Alta | **G4**: aprovada antes de qualquer outra tela |
| **4.5 Variações dessa tela** | Modo 3D, dividido, seleção, estados vazios, com/sem coluna Modificar | Alta | Você escolhe |
| **4.6 Componentes e ícones** | Biblioteca mínima de componentes e conjunto de ícones (base Lucide + ícones de CAD próprios) | Alta | Aprovação |
| **4.7 Demais telas** | Em ordem de prioridade: prancha, tabela, normas, inicial, configurações, biblioteca | Alta, reaproveitando componentes | Aprovação por tela |
| **4.8 Fluxos** | Protótipo clicável dos fluxos principais (seção 5) | Média | Aprovação final |
| **4.9 Entrega** | Tokens para o Tailwind, especificação dos componentes (Storybook), atualização dos docs | Dados e docs | Fase 5 liberada |

Como economizar custo (tokens do modelo e retrabalho):
- **Decidir tokens antes das telas**, para que cada tela nova use nomes de token em vez de descrever cor e fonte de novo.
- **Baixa fidelidade até a direção ser aprovada**; só depois alta fidelidade.
- **Uma tela por vez**, e alterações **pontuais em vez de refazer a tela inteira**.
- Manter um **briefing curto e fixo** (este documento + tokens) como referência, sem recolar contexto longo.
- No máximo 2 ou 3 variações por pergunta.
- Reaproveitar componentes aprovados nas telas seguintes.
