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
8. **Atalhos e barra de comandos** no padrão do Revit e do AutoCAD; tabela na seção 2.2, "Atalhos de teclado".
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

1. **Uma única barra lateral** com **Propriedades em cima** e **Navegador embaixo** (com abas Projeto e Biblioteca). **Atualizado na Fase 4 (tela A6, opção F2):** a barra fica **à direita** (cerca de 270 px), e não à esquerda; só há essa barra lateral. A ficha de normas vira uma linha resumida nas propriedades ("Norma · 2 referências") que abre o detalhe.
2. **Ribbon mais completo** na aba Arquitetura: Seleção · Construir (parede, piso, forro, cobertura, escada, rampa, guarda-corpo) · Aberturas (porta, janela, vão) · Ambientes · Referência (nível, eixo) · Biblioteca (componente, mobiliário) · **Modificar** (mover, copiar, girar, espelhar, alinhar, aparar, deslocar, apagar), este último visível em todas as abas. **Atualizado na Fase 4 (F2):** a **coluna "Modificar" (38 px, à esquerda) foi mantida**, como na tabela da seção 2.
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
- Na faixa fica só **Prancha**; **Inserir vista na prancha** está dentro do botão **Vista**; escala do viewport vai para as propriedades. [DECIDIDO 2026-12-17]
- **Versão web (exploração, prancha A6 web)**: PDF sai da faixa e vira o botão "Exportar PDF" nas propriedades da vista; Medir vai para a coluna de Modificar. No desktop continuam na faixa. [PROPOSTO]
- **Versão web, faixa flutuante**: quatro opções no canvas: A (abas atuais), B (Arquitetura e Vistas empilhadas, sem abas), C (abas discretas), D (as duas numa linha só, compacta: ícones de 18 px e texto de 8,5 px, cerca de 1.050 px de largura). [ABERTO: escolher]
- **Grade/alinhamento de prancha**: removida. [DECIDIDO] A grade de desenho da área de trabalho (barra de status) não mudou.
- **MVP (M3.5):** carimbo padrão abaixo, com campos editáveis e logo importável. **V1 (M5.6):** desenhar, apagar, dividir e unir células do carimbo; salvar carimbo como padrão do escritório. [DECIDIDO]

#### Carimbo padrão [DECIDIDO, baseado na prancha de referência do design; medidas PROPOSTO]

| Item | Definição |
|---|---|
| Posição | Canto inferior direito, encostado na margem, cerca de 30% da largura da folha e 14% da altura |
| Linha de aviso | Acima do carimbo, texto livre de uma linha em vermelho escuro (ex.: observação geral da obra); vazia por padrão |
| Coluna de campos (esquerda) | Etapa · Projeto · Desenho · Responsável técnico e registro profissional (CAU/CREA) · Projetista · Cliente · Data · Revisão · Endereço. Rótulo pequeno à esquerda, valor maior ao lado |
| Coluna direita | Logo (alto) · Prancha (número grande) · Escala |
| Preenchimento automático | Desenho = nome da prancha; Prancha = número; Escala = escala das vistas ou "Como indicado" quando há várias; Data = data de emissão; Revisão = última revisão emitida; Projeto, Cliente, Endereço, Responsável e Etapa = configurações do projeto |
| Logo | Configuração do projeto (ou do escritório). MVP aceita **PNG e JPEG** apenas, decodificados de forma isolada e com limite de tamanho ([11](11-security-and-privacy.md)); SVG fica fora por ser vetor de ataque. Sem logo, a célula fica vazia |
| Moldura | Margem com linha de borda e marcas de centro/dobra na borda externa |
| Título de vista | Círculo com o número, nome em vermelho escuro sublinhado e escala abaixo, como na referência |

Dados pessoais (nomes, registro profissional) nunca vêm preenchidos; são do usuário.

### Revisões [DECIDIDO]

Ícone **ao lado de Salvar**, na barra de título, fora das abas: vale para o projeto inteiro (arquitetura e pranchas).

- **MVP (o mais simples):** só **versões nomeadas** (M1.9), que são "fotos" do projeto que podem ser restauradas. No carimbo, o campo "Revisão" é texto livre. O ícone abre o histórico de versões.
- **V1:** revisões formais (R00, R01... com data e descrição), ligadas às versões. Emitir uma revisão cria uma versão nomeada automaticamente.

### Barra de título própria [DECIDIDO]

A janela não usa a barra padrão do Windows. A barra do app reúne logo, abas, Salvar, Voltar, Avançar e Revisões numa linha só; os botões de minimizar, maximizar e fechar continuam nativos do Windows (sobrepostos à barra). Afeta o M0-B6.

### Aba única "Vistas" [DECIDIDO]

As abas **Desenho** e **Vistas** são uma só, chamada **Vistas**. Ordem dos ícones: **desenho** (e anotação), depois **vista** (vistas, pranchas, saída, tabelas, medir), depois **Modificar**. Seções [DECIDIDO 2026-12-17]: **Linha, Formas** | **Cota, Texto, Símbolos, Figuras** | **Corte, Elevação, Prancha, Vista, Tabelas** (depois PDF e Medir no desktop).

### Vistas: agrupamentos dos ícones de desenho [DECIDIDO]

| Botão | Opções ao expandir |
|---|---|
| **Linha** (ícone de linha) | Linha, polilinha, arco, **desenho livre** [DECIDIDO]; spline e linha de detalhe [PROPOSTO] |
| **Formas** (nome sugerido pelo autor) | Retângulo, círculo, hachura, região; polígono e elipse [PROPOSTO]. [DECIDIDO 2026-12-17: Hachura entra em Formas] |
| ~~Bloco~~ | Sai da faixa [DECIDIDO 2026-12-17]. Criar bloco pelo menu de contexto da seleção; inserir bloco por Componente (biblioteca) [PROPOSTO] |
| **Cota** (um só ícone) | Todas as cotas e cotas de nível: linear, alinhada, angular, raio/diâmetro, nível |
| **Texto** | Texto, chamada, etiquetas (ambiente, esquadria/elemento) [DECIDIDO 2026-12-17: Chamada entra em Texto] |

- **Cota de nível**: aparece dentro de Cota. A divisão em "em planta" e "em corte/elevação" é [PROPOSTO]. Editar uma cota: selecioná-la e usar as Propriedades [DECIDIDO]. Parâmetros abaixo.

#### Cotas [DECIDIDO, salvo onde indicado]

Referência: imagem enviada pelo autor em 2026-12-17 (ferramenta de cota com cadeias e propriedades).

- **Modos** (opções do botão Cota): linear (horizontal/vertical), alinhada, **em cadeia**, total, angular, raio/diâmetro, nível e **automática**.
- **Gesto:** cada clique adiciona o próximo ponto e a cota continua em cadeia; a mensagem de ajuda diz "clique para adicionar a próxima cota". **Esc termina** e mantém o que foi criado (mesma regra da parede).
- **Identificação automática de extremos:** ao passar sobre paredes e esquadrias, a ferramenta reconhece faces, eixos, cantos e extremos de vãos e destaca o ponto antes do clique.
- **Cota automática:** clicar numa parede gera as linhas de cota em camadas, como na referência: trechos e vãos, depois faces, depois total. Linhas paralelas mantêm espaçamento constante e se encaixam na linha vizinha. [PROPOSTO a ordem das camadas]
- **Linhas de referência** (linhas de extensão): do ponto medido até a linha de cota, com afastamento do objeto e prolongamento além da linha de cota; tracejadas por padrão.
- **Propriedades** (da cota selecionada ou do estilo de cota):

| Grupo | Parâmetros |
|---|---|
| Traço | cor, opacidade, espessura, contínuo ou tracejado |
| Terminações | esquerda e direita (seta, traço oblíquo, ponto, nenhuma), tamanho de cada, cadeado para igualar, botão para inverter |
| Linhas de referência | cor, opacidade, espessura, contínuo ou tracejado, afastamento do objeto, prolongamento |
| Texto | fonte, estilo, tamanho, cor, posição (acima, centralizado, abaixo), rotação (alinhado à linha ou sempre legível) |
| Valor | unidade e casas decimais (padrão: metros, 2 casas, vírgula), prefixo e sufixo, substituir texto (mostra aviso quando o valor real difere) |

- **Cota de nível**: valor automático pela altura do ponto clicado; referência relativa ao nível 0,00 do projeto ou absoluta; sinal automático (+/−); símbolo de planta ou de corte/elevação (triângulo); acabado ou bruto; prefixo e texto adicional (ex.: "piso acabado"); mesmas opções de texto e casas decimais.
- Estilo padrão: traço fino, terminação traço oblíquo, texto acima, metros com 2 casas. [PROPOSTO]
- **Camadas** saem da faixa e viram **aba dentro do Navegador**. [DECIDIDO]
- **Ficha do terreno** fica dentro de **Tabelas**. [DECIDIDO]

### Nova vista e Estrutura [DECIDIDO]

- **Vista** (antes "Nova vista"): Planta, Corte, Elevação (fachada), Vista 3D, Vista de detalhe e **Inserir vista na prancha**. O botão de prancha se chama só **Prancha**. [DECIDIDO 2026-12-17] **Não há "Planta de forro"** no menu: o tipo de planta (baixa, forro e outros que virão) é escolhido nas **Propriedades da vista**.
- [ABERTO, lembrar o autor] **Símbolos e tipos de planta para instalações** (elétrica, hidráulica e outras): definir quais símbolos, em que aba ficam e em que versão entram.
- **Estrutura** (Arquitetura): Pilar, Viga; **Fundação** e **Coluna** na V1; **Treliça** e **Contraventamento** na V2. Os tipos de fundação (sapata, bloco, radier, estaca) ficam nas Propriedades. [PROPOSTO as versões]

### Propriedades dos principais elementos do MVP [PROPOSTO]

Protótipo: prancha "Propriedades · principais elementos do MVP" (linha 9 do design). O cartão no topo é o **tipo** (abre o seletor de tipo); o resto é da **instância**. Campos marcados "(do tipo)" mudam todos os elementos daquele tipo.

| Elemento | Seções e campos |
|---|---|
| **Parede** | Tipo · Geometria (comprimento, altura, alinhamento pela face interna, núcleo ou face externa) · Restrições (base, topo, deslocamentos) · Composição (camadas editáveis na instância, ver abaixo) · Junção automática ou desligada |
| **Porta** | Tipo · Dimensões (largura, altura, peitoril) · Abertura (dobradiça, sentido, ângulo em planta) · Material e batente (largura do batente, guarnição) · Identificação (etiqueta, entra na tabela) |
| **Janela** | Tipo · Posição (peitoril, recuo na parede) · Dimensões (largura, altura) · Configuração (card que abre o configurador, ver abaixo) · Aparência (caixilho) · Identificação |
| **Mobiliário (layout)** | Tipo da biblioteca · Dimensões · Posição (X, Y, rotação, elevação, espelhar) · Aparência (material; mostrar em planta e 3D, só planta, só 3D) |
| **Desenho livre** | Traço (cor, opacidade, espessura, escala do papel ou do modelo, tipo de linha) · Forma (suavização, fechar, preenchimento) · Camada |
| **Cota** | Estilo · Valor (medida, substituir texto, prefixo, sufixo) · Aparência do estilo (terminações, texto, casas, posição, linhas de referência) · Afastamento e camada |
| **Texto** | Conteúdo · Formato (fonte, tamanho, estilo, alinhamento, cor, rotação, fundo, tamanho no papel ou no modelo) |
| **Forro** | Tipo · Posição (nível, altura, espessura) · Acabamento (material, arremate: nenhum, tabica, sanca) · Informações (área, perímetro) |
| **Guarda-corpo** | Tipo · Geometria (altura, comprimento, apoio: piso, escada, laje) · Componentes (corrimão, espaçamento dos montantes, painel) |
| **Figuras** (antes "Ambientação") | Item da biblioteca · Categoria (vegetação, pessoas, veículos) · Dimensões e rotação · Representação em planta (simples, detalhada) e sombra no 3D |
| **Vista · planta** | Modelo de vista · Tipo de planta (baixa, forro, outros) · Nível, escala, altura do corte · Estilo gráfico, nível de detalhe, visibilidade · Fase |
| **Vista · corte** | Modelo · Escala, profundidade, mostrar além do corte · Estilo e detalhe · Marcador (nome, prancha, sentido) |
| **Vista · elevação** | Modelo · Direção (N, S, L, O), escala, profundidade · Estilo, sombras, materiais em cor |
| **Prancha** | Folha (formato A0 a A4, orientação, margem) · Identificação (número, nome, etapa, data, revisão em texto livre no MVP) · Carimbo (clicar para editar) · Vistas e escala |
| **Telhado (V1)** | Tipo · Forma (1, 2 ou 4 águas, inclinação, beiral) · Restrições · Área |

Regras: unidades em mm para medidas pequenas e m para comprimentos e alturas de ambiente; valores calculados (área, perímetro, medida da cota) aparecem como texto, não como campo. Seleção múltipla mostra só os campos em comum.

### Parede com camadas e esquadrias configuráveis na instância [PROPOSTO]

Referência enviada pelo autor em 2026-12-17. Protótipo: prancha "Parede com camadas e configurador de esquadrias" (linha 9 do design). Objetivo: **menos famílias**. O usuário ajusta o elemento selecionado e só salva como tipo se quiser reaproveitar.

**Parede: composição**
- Editar camadas na seleção cria uma **composição própria** (cópia do tipo). O cartão do tipo mostra "Personalizada"; **Salvar como tipo** cria um tipo novo e **Voltar ao tipo** desfaz.
- Várias paredes selecionadas: a mudança vale para todas; campos diferentes aparecem como "vários".
- Toda parede tem um **núcleo**, que não pode ser apagado. As outras camadas são livres: adicionar, apagar, arrastar para reordenar. Tipos padrão vêm com núcleo e um acabamento de cada lado. Não há número fixo de camadas.
- Cada camada tem:
  - nome;
  - função (núcleo, acabamento, isolamento);
  - espessura;
  - **material** (3D e quantitativos);
  - **preenchimento em corte**: sólido, textura ou hachura, com padrão, fundo, cor, opacidade, espessura, escala e rotação;
  - traço.
- O preenchimento abre num popover com as abas Sólido, Textura e Hachura. A hachura é vetorial e sai no PDF e no DXF.
- Espessura total = soma das camadas. Editar o total muda o núcleo.
- Quantitativos somam por material de camada, com tipo salvo ou não.

**Porta e janela: configurador**
- O card **Configuração** no painel abre um diálogo, o mesmo para portas e janelas.
- O diálogo mostra elevação no centro, corte à esquerda e planta embaixo, ao vivo.
- **+** nas laterais adiciona folha ou fixo; **+** acima adiciona bandeira.
- Clicar numa folha mostra à direita: abertura, largura, altura, perfil do caixilho e preenchimento (vidro, veneziana, madeira).
- Aberturas de janela: fixa, giro (esquerda ou direita), maxim-ar, basculante, correr, pivotante, camarão, guilhotina, veneziana.
- Aberturas de porta: giro, correr, correr embutida, pivotante, camarão, vai e vem, de enrolar.
- A última folha absorve a diferença até a largura total do vão.
- **Aplicar** grava na instância; **Salvar como tipo** guarda na biblioteca do projeto.
- MVP: uma linha de folhas mais a bandeira opcional. Grades livres (várias linhas e colunas) ficam para a V1.

### Comentários (V1) [DECIDIDO, detalhes PROPOSTO]

Referência: imagem enviada pelo autor em 2026-12-17.

- Ícone **Comentários** na barra de título (vale para o projeto todo), com ▾: novo comentário, mostrar ou ocultar comentários, lista.
- **Novo comentário**: clicar num ponto ou num elemento da vista. Aparece um **marcador redondo com as iniciais** do autor e um balão com o texto, respostas e botão de fechar.
- **Lista** numa aba "Comentários" no painel lateral: autor, texto, vista, resolvido ou não. Clicar leva à vista e ao ponto.
- **Ocultar comentários**: os marcadores somem de todas as vistas, sem apagar.
- Comentários **não saem** em PDF, impressão nem exportação, e são removidos na "Salvar cópia limpa" ([11](11-security-and-privacy.md)).
- Sem contas nem rede até o M6: o autor é o nome definido em Preferências e tudo fica no arquivo do projeto. Comentários de outras pessoas em tempo real não estão previstos (CLAUDE.md, regra 10).

### Grupo Modificar (todas as abas) [DECIDIDO]

Mover, rotacionar, copiar, escalar, espelhar, deslocar (offset), matriz linear, matriz polar, conectar, estender, concordância (fillet, arredondar cantos), chanfro, aparar, união, diferença e interseção. **Apagar e Alinhar saem da faixa** (decisão do autor em 2026-12-17): apagar fica na tecla Delete e no atalho DE/E, alinhar no atalho AL e no menu de contexto. Ferramentas da mesma família ficam num só botão, com as opções ao expandir:

| Botão | Opções ao expandir |
|---|---|
| Matriz | linear, polar |
| Aparar e estender | aparar, estender, conectar |
| Cantos | concordância (fillet), chanfro |
| Booleanas | união, diferença, interseção |

Os demais têm ícone próprio. Os agrupamentos e seus nomes são [PROPOSTO] (pedido do autor: unir o que faz sentido). Substitui a lista do item 2 da seção 2.1 e da seção 4.1.

**Booleanas atuam em áreas 2D** (regiões, hachuras, polilinhas fechadas) no MVP; booleanas de sólidos 3D ficam para depois [DECIDIDO]. [ABERTO] Faixa do roadmap das demais ferramentas novas do grupo. Booleanas e chanfro/concordância são operações geométricas: usar biblioteca, sem kernel próprio, com licença verificada.

### Vista 3D

- Barra própria e mínima: **fechar, expandir, sol, projeção/estilo** (esquerda) e **câmera**; **cubo de vistas** à direita. [DECIDIDO]
- **Projeção**: axonométrica ou perspectiva. **Estilo**: porcelana ou aramado. [PROPOSTO os nomes]
- **Sol**: ao clicar, editar pela própria cena (arrastar o sol na trajetória; girar o anel para definir o norte). [DECIDIDO mostrar como se edita] Sombras acompanham.
- **Câmera (foto)**: cria uma **vista duplicada** com a posição da câmera e o sol definidos; nela, sol e câmera continuam editáveis, sem alterar a original. [DECIDIDO]
- **Cubo de vistas**: indica onde está o norte e de que ângulo se vê, sem números. Faces nomeadas (Frente, Direita, Topo...); clicar numa face alinha a câmera. [PROPOSTO o clique]
- O **norte** é do projeto (do terreno), não de cada vista. **O usuário só define o norte** e o estudo solar funciona. [DECIDIDO]
- **Norte e escala nas plantas** [DECIDIDO]: ficam no canto inferior esquerdo da vista, em forma discreta e minimalista (seta fina pequena com "N" e a escala numérica, como "1:50", em texto pequeno cinza; sem escala gráfica na tela, que fica para a prancha), no mesmo peso visual dos ícones de snap e orto. Não são botões e não ficam na barra flutuante de cima. A escala muda nas propriedades da vista.
- **Estudo solar no MVP** (M2.7): sol na trajetória real, data e hora editáveis, sombras. [DECIDIDO]
- A altura do sol depende da latitude. Ela vem **sozinha** da cidade do projeto (Configurações do projeto); sem cidade, usa um padrão do país (ex.: Brasília). O usuário pode corrigir, mas não precisa. [PROPOSTO]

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
| **Esquadrias e mobiliário** | Ao mover, mostram a posição prévia e as **distâncias até as paredes ou os cantos**. **Tab** inverte o lado (dobradiça da porta) ou gira o objeto 90°. **1º clique** fixa a posição. **2º clique** define a direção (sentido de abertura, direção do móvel) e confirma. Depois de inserir, volta ao Selecionar (ADR-053); Enter repete a ferramenta. |
| **Mover, copiar, girar** | Primeiro clique define o **ponto base** (ou o **centro**, no girar). Depois, o objeto acompanha o cursor com a posição original esmaecida, linha guia entre base e destino e campos de distância e ângulo (só ângulo no girar). Clique confirma; Esc cancela. Aplicável aos demais comandos do grupo Modificar [PROPOSTO]. |

**Estilo das guias (refinado):** linhas finas; a guia de alinhamento atravessa toda a área de desenho, tracejada e fraca, e fica sólida quando trava (90° ou alinhado). O ângulo aparece como um setor preenchido bem leve no vértice, sem rótulo; o valor fica no campo. Pontos de apoio são pontos pequenos. Cotas temporárias têm traços curtos nas pontas e o texto acompanha a linha. Os campos junto ao cursor mostram **ícone** (comprimento, ângulo) em vez de texto, com o nome no tooltip.

**Tamanho do próprio objeto:** esquadrias e mobiliário (e o objeto que está sendo movido ou girado) mostram a própria dimensão em **cinza, mais discreta**, separada das distâncias em vermelho. Na porta, largura e folgas ficam na mesma linha de cota. [PROPOSTO: estender a outros objetos com dimensão fixa, como louças e blocos]

**Parede já existente, selecionada:** o painel mostra posição (início e fim em X e Y), comprimento, espessura, altura, alinhamento, tipo, base e topo, visibilidade. Na tela aparecem **cotas em vermelho escuro**: comprimento, distância até as paredes vizinhas dos dois lados e folgas nas pontas, além das linhas de alinhamento tracejadas. Clicar em outra parede troca a seleção.

**Propriedades durante a ferramenta:** o painel já mostra as propriedades do que será criado (ex.: espessura, altura, alinhamento e tipo da parede), editáveis antes e depois de criar.

**Esc termina a sequência** (parede, cota em cadeia, polilinha), mantém o que foi criado **e volta ao Selecionar**; uma inserção terminada (porta, janela, móvel, mover...) também volta ao Selecionar (ADR-053, substitui "um segundo Esc sai da ferramenta"). **Enter** confirma o valor digitado e segue para o próximo ponto. [DECIDIDO] [ABERTO] Ordem de prioridade das guias quando várias coincidem (ortogonal, alinhamento com pontos existentes, grade).

### Atalhos de teclado [DECIDIDO o padrão; PROPOSTO a tabela]

Padrão do Revit e do AutoCAD, para quem vem de um ou de outro não reaprender. Todos são personalizáveis em Preferências > Atalhos.

**Como funcionam as letras:** o que se digita vai para a barra de comandos, com sugestões. **Espaço ou Enter** executa (como no AutoCAD). Se a sequência já for única (nenhum outro atalho começa com ela), executa na hora, sem Enter (como no Revit). Espaço ou Enter com a barra vazia **repete o último comando**.

| Ação | Atalhos (Revit · AutoCAD) |
|---|---|
| Novo, Abrir, Salvar, Salvar como | Ctrl+N, Ctrl+O, Ctrl+S, Ctrl+Shift+S |
| Imprimir / exportar PDF | Ctrl+P |
| Desfazer, Refazer | Ctrl+Z; Ctrl+Y ou Ctrl+Shift+Z |
| Copiar, recortar, colar, selecionar tudo | Ctrl+C, Ctrl+X, Ctrl+V, Ctrl+A |
| Apagar | Delete · DE · E |
| Cancelar / terminar sequência | Esc |
| Parede, Porta, Janela, Componente | WA, DR, WN, CM |
| Piso, Ambiente | SB, RM |
| Linha, Polilinha, Arco, Círculo, Retângulo | LI · L, PL, A, C, REC |
| Hachura, Texto, Cota, Etiqueta | H, TX · T, DI · DLI, TG |
| Mover, Copiar, Rotacionar, Espelhar | MV · M, CO · CP, RO, MM · MI |
| Escalar, Deslocar (offset), Matriz | RE · SC, OF · O, AR |
| Aparar, Estender, Concordância, Chanfro | TR, EX, F, CHA |
| Alinhar, Dividir | AL, SL |
| Snap, Orto, Grade | F3, F8, F7 |
| Zoom extensão / tudo | ZE · ZA; duplo clique no botão do meio |
| Navegar | rolagem = zoom (vistas 2D não têm botões − e +); botão do meio = arrastar; Shift + botão do meio = orbitar (3D) |
| Navegar no 3D (M7) | Orbitar: setas ou WASD deslocam e giram, + e − aproximam, duplo clique do meio enquadra. Caminhar (botão na barra da vista 3D): WASD ou setas andam, arrastar olha em volta, Shift corre, Q e E mudam a altura do olho, roda muda a velocidade, Esc volta a orbitar (doc 14, seção 3) |
| Trocar de vista (aba) | Ctrl+Tab |
| Ocultar, isolar, restaurar temporário | HH, HI, HR |
| Visibilidade da vista | VV (abre a visibilidade nas Propriedades da vista) |
| Ajuda | F1 |

**Atalhos sempre ativos [DECIDIDO pelo autor, 2026-12-24; M5C.2]:** Ctrl+Z, Ctrl+Y, Ctrl+C, Ctrl+X, Ctrl+V, Ctrl+D, Ctrl+A, Delete e Esc valem no desenho, nas vistas 2D, no 3D e nas pranchas, também logo depois de editar um campo das Propriedades (o campo devolve o foco ao confirmar). Dentro de um campo de texto em edição, o campo usa os seus próprios atalhos.

**Barra da vista 3D [PROPOSTO, ADR-056 e ADR-057; M5C]:** ganha o botão Plano de corte (direção, alça arrastável, distância digitada, "Salvar como corte") e o seletor de estilo (Padrão, Maquete papel, Maquete madeira, Realista; o Aramado sai no M10.14); o render fotorrealista sai em Arquivo › Exportar.

**Escala gráfica [PROPOSTO, ADR-058; M5C.11]:** elemento selecionável; nas Propriedades, forma gráfica ou numérica ("1:50") e a escala, numa lista das escalas usuais.

**Tab:** dentro de uma ferramenta, alterna campos ou inverte/gira o objeto (seção acima); fora dela, alterna entre objetos sobrepostos sob o cursor, como no Revit. [PROPOSTO]

#### Como ficou no M1 (pontos reversíveis, o autor confirma) [PROPOSTO]

- **Valores digitados:** `1200` é comprimento na direção do cursor (vírgula ou ponto decimal); `1200<90` é polar, em graus; `300;400` é deslocamento relativo ao último ponto. O separador do par é `;` para a vírgula continuar sendo o decimal do pt-BR.
- **Teclado sem botão (por enquanto):** Estender (EX), Apagar (Delete, DE, E) e Calibrar imagem (CAL), até a coluna Modificar desenhar os menus de família.
- **Seleção por janela:** dois cliques (o primeiro no vazio começa, o segundo fecha); da esquerda para a direita, janela; da direita para a esquerda, cruzamento; Shift soma ou tira.
- **Cotas:** texto em mm inteiros; texto padrão com 125 mm de altura no modelo.
- **Arquivo:** Importar DXF…, Importar imagem de base…, Exportar DXF… e Exportar PDF… no menu Arquivo. O resultado aparece por alguns segundos na linha de dica.
- **Imagem de base:** entra com 1 pixel = 10 mm, esmaecida sob o desenho; o contorno serve para seleção e snap e não sai no DXF nem no PDF.
- **PDF da vista:** A3, desenho inteiro do pavimento na menor escala padrão que caiba, escala anotada no canto (ADR-046).

## 2.3 Seleção, edição e pintura no 3D (M10, 2026-12-29)

Pedido do autor em 2026-12-29; decisões nas ADR-068, ADR-069 e ADR-071. [DECIDIDO] = pedido do autor; [PROPOSTO] = interpretação a confirmar. Onde conflitar com as seções anteriores, vale esta.

### Planta
- **Selecionar parado não desenha guias nem marcas de snap.** Elas aparecem ao desenhar, mover ou arrastar uma alça. [DECIDIDO]
- **Piso:** sem destaque ao passar o mouse; um clique seleciona o piso inteiro; dois cliques entram nele. Os outros elementos mantêm o destaque. [DECIDIDO]
- **Hachura de piso** só em área molhada. [DECIDIDO] A marca fica nas Propriedades do ambiente: Automático, Sim, Não. [PROPOSTO]
- **Vão da porta** com a cor do piso. [DECIDIDO]

### Cliques no 3D

| Ferramenta | Passar o mouse | Um clique | Dois cliques | Esc |
|---|---|---|---|---|
| Selecionar | contorno do que será escolhido | seleciona o elemento, ou o bloco inteiro | entra no bloco | limpa a seleção; depois sai do bloco |
| Mover | contorno; depois da base, prévia do movimento | base, depois destino | - | cancela |
| Materiais | prévia do material na face | pinta a face | entra no bloco | volta ao Selecionar |

- Arrastar no vazio com o botão esquerdo continua orbitando. Arrastar um elemento já selecionado, com Selecionar ou Mover ativo, move. [PROPOSTO, implementado no M10]
- **Eixos do Mover:** seta para a direita trava X, para a esquerda Y, para cima Z; a mesma seta solta. Enquanto o Mover espera o destino, as setas não deslocam a câmera. [PROPOSTO]

### Dentro do bloco
- Bloco no 3D: **pavimento tipo** e **grupo**. [DECIDIDO o pavimento tipo; PROPOSTO o grupo]
- Dentro dele, todo o resto fica esmaecido, inclusive as outras repetições, que ainda assim mostram a mudança na hora. [DECIDIDO] Opacidade de 12% (os 25% propostos deixavam o miolo do prédio visível demais). [PROPOSTO]
- Uma faixa embaixo, no centro da vista (o alto já tem a barra e as vistas salvas), diz o que está em edição e em quantos pavimentos, com o botão Sair. [PROPOSTO]

### Balde de tinta
- O cursor é um balde com a amostra do material escolhido. [DECIDIDO o ícone de tinta; PROPOSTA a amostra]
- Shift pinta todas as paredes do ambiente; Alt captura o material da face clicada; atalho B, como no SketchUp. [PROPOSTO]
- O Padrão, o Branco, o Brutalista, o Jardim, o Monocromático e as maquetes não mostram materiais. Ao pegar o balde num deles, a vista passa a uma exibição sombreada com as cores dos materiais e volta ao estilo anterior ao soltar a ferramenta. O Realista fica como está. [PROPOSTO]

### Estilos
- Menu: Padrão (cinza), Maquete de papel, Maquete de madeira, Branco, Brutalista, Jardim, Monocromático, Realista. Sai o Aramado e entra o Branco. O Padrão passa a ter contorno externo forte e linhas internas finas e suaves ([14](14-visualization-3d.md) seção 16). [DECIDIDO]

- **Brutalista**, **Jardim** e **Monocromático** também aparecem no estilo gráfico das vistas 2D (planta, corte e elevação). [DECIDIDO]
- **Corte:** Propriedades ganham Projeção (Ortogonal, Perspectiva); na perspectiva, a alça do ponto de fuga aparece com o corte aberto. Brutalista liga a perspectiva. [DECIDIDA a perspectiva; PROPOSTOS os controles]

- **Preto e branco**, só nas vistas 2D, toma o lugar do Apresentação. O Técnico continua o padrão. [DECIDIDO o estilo e o padrão; PROPOSTA a troca]
- **Suave**, também só nas vistas 2D, é um item novo no estilo gráfico da vista. [DECIDIDO o estilo; PROPOSTO o nome]
- **Sálvia**, também só nas vistas 2D, é outro item novo. [DECIDIDO o estilo; PROPOSTO o nome]
- **Pavimentos de baixo:** opção nas Propriedades da planta, em qualquer estilo; o Sálvia a liga ao ser escolhido. O que aparece por ela não recebe clique, destaque nem snap. [PROPOSTO]
- **Monocromático:** ao escolher o estilo, no menu do 3D ou nas Propriedades da vista, aparecem ali mesmo as amostras de cor, o seletor livre e a força do preenchimento. A troca vale para o projeto; "Cor só nesta vista" limita à vista aberta. [DECIDIDA a troca fácil; PROPOSTOS os controles]

- **Câmera de maquete:** botão na barra do 3D, só nas maquetes; lente longa, vista de cima, base inteira no quadro. [PROPOSTO, implementado no M10]
- **Ponto de fuga:** arrastar a alça redesenha o corte ao soltar, num único passo de desfazer; as setas movem 100 mm e dois cliques devolvem o padrão. [PROPOSTO, implementado no M10]
- **Fundo na impressão:** opção nas Propriedades da vista, nos estilos com fundo colorido; desligada, o PDF sai sem a cor de fundo. [PROPOSTO, implementado no M10]

### Figuras: vegetação e entourage [PROPOSTO, ADR-074; implementado no M10]
- A ferramenta Figuras ganha dois grupos: **Vegetação** (as plantas de hoje) e **Pessoas** (entourage; objetos ficam para depois).
- A planta colocada é uma só para todas as vistas; o estilo muda o desenho dela.
- O entourage aparece nos estilos ilustrados. A visibilidade da vista tem a categoria Entourage, e a figura selecionada tem a opção "Só nesta vista".

### Pavimento isolado
- No menu da vista 3D, grupo Pavimentos: Juntos, Explodidos, **Isolado** com a lista de níveis. [DECIDIDO o recurso; PROPOSTO o lugar]
- No Navegador, menu do pavimento: **Isolar no 3D** abre a vista em axonométrica, no ângulo isométrico, enquadrada, mantendo o estilo atual. [PROPOSTO]
- Uma etiqueta na vista mostra o nome do pavimento isolado e um × que volta a mostrar todos. [PROPOSTO]

## 2.4 Plano de corte e elementos ocultos (M11, 2026-12-31; implementado em 2027-01-02)

Pedido do autor em 2026-12-31; decisões nas ADR-079 e ADR-080. Onde conflitar com as seções anteriores, vale esta.

### Plano de corte no 3D
- Aparência: contorno azul fino, preenchimento azul bem claro e translúcido, botão redondo com setas na borda. O corte fica preto. [DECIDIDO, pelas referências]
- Tudo do lado removido fica invisível. [DECIDIDO]
- Arrastar o botão move o plano; um clique seleciona o plano e abre as propriedades dele. [PROPOSTO]
- Com o plano selecionado: **Ocultar plano**. Ele some e continua cortando. [DECIDIDO]
- Os controles ficam nas propriedades da vista 3D, sem botão na barra. [DECIDIDO, aceitando a sugestão do autor] Seção "Plano de corte": ligar, direção, posição, inverter lado, mostrar plano, salvar como corte. [PROPOSTO]
- Com o plano oculto, a seção diz "Cortando · plano oculto", para ninguém procurar por que falta metade do modelo. [PROPOSTO]

### Ocultar elementos na vista

Como o Revit faz ([mostrar e reexibir ocultos](https://help.autodesk.com/view/RVT/2024/ENU/?guid=GUID-B61C4920-0F8D-4243-9AD5-C75EC5BF0C53), [ocultação temporária](https://knowledge.autodesk.com/support/revit/learn-explore/caas/CloudHelp/cloudhelp/2018/ENU/Revit-DocumentPresent/files/GUID-A5E51D5E-8E18-4834-8A2F-8B4E3E6379A1-htm.html)): ocultar na vista é permanente e vale só para ela. Um botão de lâmpada na barra da vista liga o modo de revelar: a área ganha uma borda colorida, os ocultos aparecem em cor e o resto em meio-tom. Ali se seleciona um oculto e se manda reexibir. Existe ainda uma ocultação temporária, que não imprime e se perde ao fechar.

| | Revit | Aqui |
|---|---|---|
| Ocultar | menu de contexto, por elemento, categoria ou filtro | menu de contexto e atalho, por elemento [DECIDIDO]; categoria continua nas propriedades da vista |
| Revelar | lâmpada na barra da vista | linha pequena nas propriedades da vista: "Ocultos: 3" e um olho [DECIDIDO o lugar] |
| Aparência | borda e ocultos em cor, resto em meio-tom | ocultos na cor de destaque, resto meio transparente [DECIDIDO]; borda fina na mesma cor [PROPOSTO] |
| Dentro do modo | só reexibir | reexibir e também ocultar outros [DECIDIDO] |
| Ocultação temporária | sim | fica fora, para manter simples [PROPOSTO] |

- No modo, a seleção mostra um botão só: **Reexibir** ou **Ocultar**, conforme o elemento. Esc sai do modo. [PROPOSTO]
- Atalhos: EH oculta, EU reexibe, RH mostra os ocultos. [PROPOSTO]
- A água entra pelo botão **Piscina**, ao lado de Terreno. [PROPOSTO]

## 3. Painel direito (substituído pelo item 1 da seção 2.1; conteúdo mantido)

- **Propriedades**: sem seleção, mostra as propriedades da **vista** (nível, escala, estilo gráfico, fase, visibilidade); com seleção, mostra tipo e parâmetros do elemento (instância e tipo), com edição direta e campos numéricos. Múltiplos selecionados mostram só o comum.
- **Projeto** (navegador): árvore de Níveis, Vistas (plantas, forros, cortes, elevações, 3D), Pranchas, Tabelas, Tipos (paredes, portas...), Fases. Duplo clique abre a vista; arrastar vista para prancha.
- **Biblioteca**: componentes (esquadrias, mobília, louças), materiais, texturas, símbolos, estilos; busca e favoritos; arrastar para a área de trabalho.
- **Normas**: ficha contextual do ambiente/elemento selecionado, referências, "o que pesquisar", ficha do terreno.

## 4. Inventário de botões por aba

> Os agrupamentos e as remoções da seção 2.2 (ADR-030) prevalecem sobre este inventário e sobre a proposta B (4.1).

Marcação: **(V1)** entra na V1; sem marca é MVP. Cada botão tem ícone, rótulo (pt-BR), atalho e tooltip.

### Arquivo (menu)
Novo (a partir de template: Interiores, Reforma, Residencial, Comercial) · Abrir · Recentes · Salvar · Salvar como · **Salvar versão...** · **Histórico de versões** · **Salvar cópia limpa** · Importar (menu único de formatos, ADR-036: DXF, Imagem, glTF/OBJ, SKP se o teste passar) · Exportar (menu único: PDF, DXF, PNG, JPEG, glTF/OBJ; SKP e tabelas na V1) · Imprimir · **Configurações do projeto** (unidades, jurisdição, idioma dos documentos, fases, níveis) · Preferências (idioma, tema, atalhos, autosave, privacidade/telemetria) · Atalhos de teclado · Sobre · Ajuda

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
Parede · Piso · Forro · Telhado · Escada ▾ (Escada, Rampa) · Guarda-corpo · Estrutura ▾ (Pilar, Viga) (V1) | Porta · Janela · Vão | Ambiente · Nível (mesmo grupo; Eixo fica no menu Linha da aba Vistas) | Importar (antes "Componente"; inserir objeto da biblioteca ou de arquivo) · Mobiliário · Marcenaria ▾ (mesmo grupo) [DECIDIDO 2026-12-17: Componente passa a se chamar Importar] [DECIDIDO 2026-12-17: sem separador entre Ambiente e Nível nem entre Mobiliário e Marcenaria]

15 botões. Mudanças: Rampa entra em Escada (mesma família, circulação vertical); Pilar e Viga entram em Estrutura; Mobiliário entra em Componente; "Pé-direito/alturas" sai da faixa (é propriedade do nível, fica nas Propriedades); tipo/espessura da parede vai para a barra de opções.

### Aba **Desenho 2D**
Linha · Polilinha · Retângulo ▾ (Retângulo, Polígono) · Círculo ▾ (Círculo, Elipse (V1)) · Arco · Spline (V1) | Hachura | Criar bloco · Inserir bloco | Camadas (importar base fica em Arquivo › Importar)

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
Nova prancha · Inserir vista · Escala do viewport ▾ | Carimbo ▾ (Escolher template, Campos, Editor (V1)) | Grade · Revisões (V1) | Exportar PDF ▾ (Prancha, Conjunto) (imprimir fica em Arquivo)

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

## 6. Design system [DECIDIDO na Fase 4, 2026-12-21]

A referência visual é a prancha **"Fundação do design v1.0"** do canvas de design, derivada da tela A6 desktop, opção F2. Ela fixa a anatomia da tela, cores (acento #2f3638, guia #9F2A2E, texto secundário #6c7473), tipografia Inter, espaçamento, raios, elevação, estados e as três famílias de ícones (Clay 3D até Marcenaria, 2D colorido no restante, linha monocromática). Em conflito entre este documento e a prancha, vale a prancha.

**Biblioteca de ícones no app [DECIDIDO 2026-12-22]:** os ícones vêm só da prancha **"Barra, menus e ícones · biblioteca"** do canvas de design: 140 ícones, um SVG por ícone, numa pasta por seção da prancha (`apps/desktop/src/renderer/icons/library/`: building, draw, modify, file, view3d, symbols, guides, status). Os 114 ícones 2D são vetoriais. Os 26 ícones clay 3D existem no design só como imagem (sprite PNG, células de 288 px); o SVG deles leva a célula em resolução cheia. Um clay vetorial exigiria redesenhar os ícones no canvas. Ícone novo entra primeiro na prancha e depois é exportado. A fonte **Inter** (OFL-1.1, pacote `@fontsource/inter`) vai embutida no app, sem rede.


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
