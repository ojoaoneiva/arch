# 00 - Glossário

Convenção: o nome no código é sempre em inglês. A interface usa o termo PT-BR via i18n.

| PT-BR | EN | Nome no código | Observação |
|---|---|---|---|
| Projeto | Project | `Project` | Um arquivo de projeto |
| Nível / pavimento | Level | `Level` | Altura de referência; elementos pertencem a um nível |
| Parede | Wall | `Wall` | Paramétrica: eixo + tipo + altura |
| Laje / piso | Slab / Floor | `Slab` | Contorno + tipo (camadas) |
| Forro | Ceiling | `Ceiling` | |
| Cobertura / telhado | Roof | `Roof` | |
| Escada | Stair | `Stair` | |
| Vegetação (árvore, arbusto) | Vegetation | `vegetation` | Espécie, altura, copa e semente; árvore gerada no render realista (M5C.17) |
| Entourage (pessoas, pássaros, objetos de cena) | Entourage | `entourage` | Figuras que dão escala ao desenho; não são projeto nem entram em quantitativos (M10.27, ADR-074, proposto) |
| Piscina / espelho d'água | Pool / reflecting pool | `pool` | Contorno, profundidade e água editável (M11, ADR-082, proposto) |
| Chamada | Leader / callout | `leader` | Linha com ponto e texto, presa a um elemento (M12, ADR-085, proposto) |
| Modelo de vista | View template | `ViewTemplate` | Regra por categoria: normal, meio-tom ou oculto (M12, ADR-084, proposto) |
| Vista interna | Interior elevation | `ElevationView` | Elevação de uma parede do ambiente, com marcador de até quatro direções (M12) |
| Render realista / fotorrealista | Realistic / photoreal render | `renderRealistic` / `renderPhotoreal` | Rápido (rasterizado) ou por path tracing (ADR-059, ADR-056) |
| Rampa | Ramp | `Ramp` | |
| Porta / janela (esquadria) | Door / Window | `Door`, `Window` | Hospedadas em parede |
| Ambiente | Room | `Room` | Área fechada, com nome e acabamentos |
| Tipo | Type | `ElementType` | Parâmetros compartilhados entre instâncias |
| Instância | Instance | `Element` | Posição + sobrescritas |
| Componente | Component | `Component` | Objeto reutilizável (mobília, esquadria, módulo) |
| Objeto genérico | Generic solid | `GenericSolid` | Modelagem livre (malha editável) |
| Marcenaria | Joinery / cabinetry | `Cabinet` | V1 |
| Vista | View | `View` | Consulta sobre o modelo: planta, corte, elevação, 3D |
| Planta baixa | Floor plan | `PlanView` | |
| Planta de forro | Reflected ceiling plan | `CeilingPlanView` | |
| Corte | Section | `SectionView` | |
| Elevação / fachada | Elevation | `ElevationView` | |
| Prancha | Sheet | `Sheet` | Folha com viewports e carimbo |
| Carimbo / legenda de prancha | Title block | `TitleBlock` | |
| Viewport | Viewport | `Viewport` | Vista posicionada em prancha com escala |
| Estilo gráfico | Graphic style | `GraphicStyle` | Espessuras, cores, hachuras, fundos aplicados a uma vista |
| Fase (existente/demolir/novo) | Phase | `Phase` | Base de plantas de demolição e construção |
| Quantitativo / tabela | Schedule / takeoff | `Schedule` | |
| Cota | Dimension | `Dimension` | |
| Hachura | Hatch | `Hatch` | |
| Bloco | Block | `Block` | Termo CAD; no BIM, usar `Component` |
| Camada (CAD) | Layer | `Layer` | Visibilidade e organização 2D |
| Jurisdição | Jurisdiction | `Jurisdiction` | País/região com regras próprias |
| Pacote de regras | Rule pack | `RulePack` | Dados de normas por jurisdição |
| Taxa de ocupação (TO) | Lot coverage | `lotCoverage` | |
| Coeficiente de aproveitamento (CA) | Floor area ratio (FAR) | `floorAreaRatio` | |
| Taxa de permeabilidade (TP) | Permeability ratio | `permeabilityRatio` | |
| Recuo | Setback | `setback` | |
| Comando | Command | `Command` | Toda alteração do modelo passa por um comando |
| Spike | Spike | - | Teste técnico descartável para reduzir risco |
| ADR | Architecture Decision Record | - | Registro de decisão em [decisions.md](decisions.md) |
