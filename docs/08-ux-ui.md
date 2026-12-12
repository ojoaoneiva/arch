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

## 3. Painel direito

- **Propriedades**: sem seleção, mostra as propriedades da **vista** (nível, escala, estilo gráfico, fase, visibilidade); com seleção, mostra tipo e parâmetros do elemento (instância e tipo), com edição direta e campos numéricos. Múltiplos selecionados mostram só o comum.
- **Projeto** (navegador): árvore de Níveis, Vistas (plantas, forros, cortes, elevações, 3D), Pranchas, Tabelas, Tipos (paredes, portas...), Fases. Duplo clique abre a vista; arrastar vista para prancha.
- **Biblioteca**: componentes (esquadrias, mobília, louças), materiais, texturas, símbolos, estilos; busca e favoritos; arrastar para a área de trabalho.
- **Normas**: ficha contextual do ambiente/elemento selecionado, referências, "o que pesquisar", ficha do terreno.

## 4. Inventário de botões por aba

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
