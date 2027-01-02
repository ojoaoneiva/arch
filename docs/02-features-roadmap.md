# 02 - Funcionalidades e roadmap

Complexidade: B baixa, M média, A alta. Risco: onde pode dar errado. "Dep." é o que precisa existir antes.

## Faixas [DECIDIDO a estrutura; o conteúdo de cada faixa é PROPOSTO]

- **MVP** (reescopo, [ADR-029](decisions.md)): **software funcionando** com **desenho 2D e 3D paramétrico**, **marcenaria paramétrica e modular** (o usuário define valores e o app gera detalhamentos 2D e 3D) e **templates de vista e prancha** (filtros, estilos, carimbo). Esse é o núcleo do produto. Foco nas ferramentas essenciais de cada aba:
  - Arquitetura: Selecionar, Parede, Porta, Janela, Piso, Forro, Telhado, Estrutura, Ambiente, Nível, Materiais, Mobiliário, Marcenaria, Modificar.
  - Desenho: Texto, Cota, Símbolos, Corte, Elevação, Figuras (antes "Ambientação"), Chamada, Camadas, Hachura, Modificar.
  - Vistas: Estilo, Visibilidade, Prancha, Carimbo, Escala, Detalhe, PDF, Impressão, Medir.
- **V1**: completar com os ícones que faltam (ver "Fora do MVP" abaixo) e **comercialização** (conta, licença, pagamento: M6). Lançamento comercial = V1.
- **V2**: **IA com normas** (consulta e análise assistidas), mais o que já estava na V2. Exige ADR própria de privacidade (envio de dados à rede só com consentimento explícito).
- **Futuro**: ambicioso, avaliado depois. Nada foi removido por ser difícil; está só sequenciado.

### Fora do MVP, entra na V1 [PROPOSTO, confirmar]

Itens da ribbon que não estavam na lista de foco e ficam para completar na V1: Vão, Eixo, Rampa, Escada completa (L, U), Componente personalizado, Terreno topográfico (ADR-028), Ficha do terreno, Tabelas e quantitativos, Cota de nível avançada, Etiqueta ▾ avançada, Fase, Detalhe de modelo, Base/PDF como base, Região, Polilinha avançada e demais ferramentas de Desenho 2D além das essenciais. Ferramentas básicas de linha, polilinha, retângulo, círculo e arco continuam no MVP porque Desenho 2D precisa delas.

### Mínimo vendável (marcos internos) [PROPOSTO]

Para reduzir o risco de lançar tudo de uma vez, o trabalho é cortado em marcos. Cada marco é utilizável por você e por testadores:

Subentregas detalhadas, em ordem, em [12-implementation-plan.md](12-implementation-plan.md); datas previstas e reais em [13-schedule.md](13-schedule.md).

| Marco | Entrega | Critério de "pronto" |
|---|---|---|
| M0 | Spikes técnicos + fundação (repositório, `core`, arquivo SQLite, i18n, casca desktop, esqueleto andante) | Abrir o app, desenhar uma linha, desfazer, salvar, reabrir, com CI e segurança do Electron em teste |
| M1 | Núcleo 2D: ferramentas, snaps, modificar, DXF/PDF | Desenhar uma planta 2D e exportar DXF e PDF |
| M2 | BIM básico: níveis, paredes, aberturas, lajes, ambientes, 3D, fases | Modelar uma casa simples e ver planta + 3D sincronizados |
| M3 | Documentação: cortes, elevações, estilos, cotas, pranchas (quantitativos na V1, ADR-038) | Gerar um conjunto de pranchas PDF de um projeto real |
| M4 | **Fim do MVP**: marcenaria paramétrica modular (detalhamento 2D + 3D), templates de vista/prancha, biblioteca base, SketchUp (importar e exportar), polimento, beta fechado | Usável por um testador externo sem ajuda; um móvel parametrizado vira prancha de marcenaria |
| M5 | V1: ícones faltantes (terreno, tabelas, escadas completas etc.), humanizado, i18n extra | Versão candidata a lançamento |
| M7 | Visualização 3D avançada (antes do M6, como M5B e M5C): caminhar com colisão, transições, viewport realista em tempo real, dia e noite, clima, vento, biblioteca de ativos e materiais, render Rascunho a Ultra ([14](14-visualization-3d.md), ADR-060 e ADR-061) | Caminhar pelo projeto modelo sem atravessar paredes, no estilo realista, de dia e à noite, e renderizar nas quatro predefinições |
| M8 | Biblioteca de conteúdo e realismo visual (antes do M6): 147 materiais PBR, 121 modelos 3D e 7 espécies geradas (vegetação, mobiliário, iluminação, decoração, paisagismo, urbanos), todos CC0, MIT ou próprios e embutidos; painel com pesquisa, favoritos e prévia; importação de GLB e de materiais; cenas de demonstração ([14](14-visualization-3d.md) seção 6, ADR-062 e ADR-063) | Montar um interior e um jardim só com a biblioteca e vê-los no viewport realista e no render |
| M9 | Vegetação tropical e iluminação natural (POC): folhas translúcidas e copas com volume, luz do dia por HDRI CC0, plantio por área com espécies misturadas, cena de validação "jardim tropical" ([12](12-implementation-plan.md) M9, ADR-064) | Abrir o jardim tropical de manhã e ao meio-dia e ver as copas com volume e brilho contra o sol |
| M10 | Refinamento (antes do M6): planta sem guias no Selecionar e hachura só em área molhada; selecionar, mover, modificar e pintar no 3D; entrar no pavimento tipo com dois cliques; maquete de papel com terreno em placas de isopor; estilo Branco; Padrão cinza refinado; estilo Brutalista em 3D, corte e planta, com corte em perspectiva; estilo Jardim com vegetação ilustrada e entourage; estilo Monocromático com cor trocável; estilos Preto e branco, Suave e Sálvia em planta e corte; pavimentos de baixo apagados na planta; pavimento isolado em isométrica. Em dois blocos ([12](12-implementation-plan.md) M10, ADR-068 a ADR-078) | Entrar no pavimento tipo pelo 3D, pintar uma parede e ver todos os pavimentos mudarem; maquete de papel aprovada ao lado da referência |
| M11 | 3D e render (antes do M6): plano de corte ocultável, ocultar elementos por vista, luz artificial com foco, céu de fim de tarde, reflexos, piscina com água em movimento, casa de validação ([12](12-implementation-plan.md) M11, ADR-079 a ADR-083) | As cinco câmeras da casa aprovadas pelo autor ao lado das referências |
| M12 | Projeto executivo (antes do M6): filtros por planta, anotação por vista, chamadas, forro, elétrica e luminotécnica completas, vistas internas, detalhes, marcenaria completa. Em dois blocos ([12](12-implementation-plan.md) M12, [07](07-domain.md), ADR-084 a ADR-086) | As cinco pranchas de referência refeitas no software, em PDF A2 |
| M13 | Vegetação em série no Blender (antes do M6): método único, do estudo da espécie ao app, com três níveis de detalhe; espécies escolhidas pelo autor ([12](12-implementation-plan.md) M13, ADR-087) | Espécie nova feita só pelo doc 05, dentro das metas; 300 árvores misturadas a 45 fps ou mais na qualidade média |
| M6 | **Comercialização**: contas, licença, pagamento, landing, instalador assinado, LGPD | Assinar, instalar e usar funciona ponta a ponta |

Ponto de atenção: o intervalo entre M4 e M5 é o momento natural de colocar usuários reais para testar. Mesmo com o lançamento conjunto decidido, recomendo beta fechado em M4. Contas, licença e pagamento só entram no M6, por decisão do autor.

### Candidatos a corte se o prazo apertar [PROPOSTO, nada foi cortado]

Escopo MVP + V1 é grande para um desenvolvedor. Ordem sugerida de adiamento, do menos ao mais doloroso:

1. Estilo "Apresentação" e idiomas EN/ES: V1 para V2.
2. Verificação de inconsistências e gestão de projeto: V1 para V2.
3. ~~Exportar para SKP~~ **Removido da lista**: importar e exportar SKP estão no MVP (ADR-037).
4. Elevações com remoção **exata** de linhas ocultas: no MVP, versão simplificada.
5. Coberturas e rampas: MVP para V1 (o foco inicial é interiores e reforma).
6. ~~Marcenaria paramétrica: V1 para V2~~ **Removido da lista**: marcenaria é núcleo do MVP (ADR-029), não pode ser cortada.
7. Novos candidatos, por o MVP ter mudado: escadas retas para a V1; estilos além de "Executivo" e "Técnico"; Estrutura reduzida a pilar e viga simples.

## Catálogo

### CAD 2D

| Funcionalidade | Faixa | Compl. | Dep. | Risco |
|---|---|---|---|---|
| Linha, polilinha, retângulo, círculo, arco | MVP | B | Núcleo de comandos | - |
| Mover, copiar, girar, espelhar, escalar, deslocar (offset), aparar, estender | MVP | M | Geometria 2D (Clipper2) | Casos de borda |
| Snaps/inferências (ponto final, médio, interseção, perpendicular, eixos) | MVP | M | Geometria | Faz ou quebra a sensação de uso |
| Entrada numérica direta e barra de comandos (estilo AutoCAD, aliases) | MVP | M | Comandos | - |
| Camadas, grupos, blocos | MVP | M | Modelo | - |
| Cotas (linear, alinhada, angular, raio), textos, hachuras | MVP | M | Vistas | Cotas associativas |
| Símbolos e detalhes 2D reutilizáveis | MVP | M | Biblioteca | - |
| Importar/exportar DXF | MVP | M | DXF lib | Fidelidade de cotas/hachuras |
| Importar imagem como base (underlay) com calibração de escala | MVP | B | - | - |
| Importar PDF como base com calibração de escala | V1 | M | pdf.js | - |
| Exportar PDF vetorial | MVP | M | Pranchas | Escala exata |

### BIM e 3D

| Funcionalidade | Faixa | Compl. | Dep. | Risco |
|---|---|---|---|---|
| Níveis (pavimentos) | MVP | B | Modelo | - |
| Paredes paramétricas (tipos com camadas, junções automáticas) | MVP | A | Clipper2, Manifold | **Alto**: junções |
| Portas e janelas paramétricas hospedadas em parede | MVP | M | Paredes | - |
| Lajes, pisos, forros | MVP | M | Clipper2 | - |
| Ambientes (detecção automática, área, nome, acabamento) | MVP | M | Paredes | Detecção de contorno |
| Escada reta simples | MVP (candidata a corte) | M | Parâmetros | - |
| Escadas (L, U) e rampas | V1 | M | Parâmetros | - |
| Coberturas simples (uma/duas águas) | MVP | M | Geometria | - |
| Coberturas complexas (múltiplas águas, mansarda) | V2 | A | Straight skeleton | Alto |
| Modelagem livre (push/pull, grupos, componentes) em versão básica | V1 (ADR-048) | A | Malha editável | **Alto** |
| Modelagem livre completa (siga-me, intersecção, suavização) | V1 / V2 | A | | |
| Materiais (cor + textura), câmeras/cenas salvas, sombra simples | MVP | M | Three.js | - |
| Componentes paramétricos personalizados (editor limitado) | V1 | A | Motor de parâmetros | |
| Sincronização 2D/3D (vistas derivadas do modelo) | MVP | A | Núcleo | **Alto**: ver [05](05-geometry-and-rendering.md) |

### Documentação técnica

| Funcionalidade | Faixa | Compl. | Dep. | Risco |
|---|---|---|---|---|
| Planta baixa, planta de forro (tipo de planta escolhido nas propriedades da vista) | MVP | M | Vistas | - |
| Cortes e elevações derivados do modelo | MVP | A | Manifold slice/project | **Alto**: linhas ocultas |
| Fases: existente / demolir / novo (MVP); plantas de demolição/construção (V1, ADR-049) | MVP / V1 | M | Modelo | - |
| Pranchas: carimbo, viewports com escala, múltiplas folhas | MVP | M | PDF | - |
| Legendas, etiquetas (tags) de ambiente/porta, norte, escala gráfica | MVP | M | Anotações | - |
| Legenda numerada de ambientes gerada do modelo | MVP | B | Ambientes | - |
| Cotas em cadeia, chamadas (leaders) e bolhas de detalhe | MVP | M | Anotações | Layout automático |
| Axonométrica explodida por pavimentos | V1 | M | Vista 3D | Candidata a corte |
| Estilos gráficos / plantas inteligentes (técnico, executivo) | MVP | M | Vistas | - |
| Estilos humanizado e apresentação (pisos texturizados, mobília em vista superior) | V1 | M | Render de componente | - |
| Estilo conceitual (traço manual) | V2 | M | | |
| Editor de carimbo/templates de prancha | V1 | M | | - |
| Revisões e histórico de prancha | V1 | B | | - |
| Quadros de áreas, esquadrias, acabamentos | MVP | M | Schedules | - |

> Revisão do design (ADR-030): revisões valem para o projeto inteiro (ícone ao lado de Salvar), não só para pranchas; a grade de prancha foi removida. Faixas (ADR-032): estudo solar na vista 3D e foto que duplica a vista no MVP; carimbo padrão com logo no MVP; desenhar divisões do carimbo na V1.

### Biblioteca e marcenaria

| Funcionalidade | Faixa | Compl. | Dep. | Risco |
|---|---|---|---|---|
| Biblioteca base (esquadrias, louças, mobília básica, texturas) | MVP | M | Licenças dos ativos | **Conteúdo** |
| Pacotes de conteúdo atualizáveis | V1 | M | Backend | - |
| **Marcenaria paramétrica modular**: o usuário define valores (dimensões, módulos, portas, prateleiras, gavetas) e o app gera detalhamento 2D (vistas cotadas, isométrica) e 3D | **MVP (núcleo)** | A | Motor de parâmetros (M2.3), vistas derivadas (M3) | **Escopo**: manter módulos simples primeiro |
| **Templates de vista e de prancha** (filtros de visibilidade, estilo, escala, carimbo; incluindo prancha de marcenaria) | **MVP (núcleo)** | M | Vistas, pranchas | - |
| Marcenaria avançada (lista de corte, ferragens, plano de corte, exportação para fábrica) | V2 | A | Marcenaria simples | |

### Interoperabilidade

| Funcionalidade | Faixa | Compl. | Dep. | Risco |
|---|---|---|---|---|
| DXF import/export | MVP | M | | Fidelidade |
| PDF export | MVP | M | | |
| Imagens import (base) e export (PNG de vistas) | MVP | B | | |
| glTF/OBJ import para biblioteca | MVP | B | Three.js loaders | - |
| SketchUp (SKP) import/export | Importação e exportação no MVP (ADR-037) | A | OpenSKP (MIT); SDK Trimble como plano B (ADR-040) | Biblioteca nova por engenharia reversa; arquivos grandes |
| DWG direto | Futuro | A | ODA (comercial) | Licença |
| IFC | Futuro | A | web-ifc | Baixa demanda do público |

### Normas, terreno, quantitativos

| Funcionalidade | Faixa | Compl. | Dep. | Risco |
|---|---|---|---|---|
| Fichas contextuais de normas por ambiente/elemento (base curada) | V2, junto da IA com normas (ADR-029) | M | Pacote de regras | **Conteúdo** e responsabilidade |
| IA com normas (consulta e análise assistidas) | V2 | A | Fichas, camada de comandos, ADR de privacidade | Envio de dados à rede; custo; responsabilidade |
| Ficha de terreno manual (TO, CA, TP, recuos) com verificação | V1 | M | Modelo | Regras de área computável variam |
| Terreno: limite do lote + superfície topográfica por curvas de nível/pontos cotados (ADR-028, adiado para V1 pela ADR-029) | V1 | A | Geometria (triangulação), DXF | **Escopo e prazo**; licença da biblioteca |
| Terreno: corte/aterro, paisagismo | V2+ | A | Terreno | - |
| Lista "o que falta pesquisar e onde" por projeto | V2 | B | Pacote de regras | - |
| Tabelas de quantitativos exportáveis (CSV/XLSX), preços preenchidos pelo usuário | V1 | M | Schedules | - |
| Importar tabelas de preços (ex.: SINAPI) | V2 | M | | Direitos/atualização |
| Verificação de inconsistências (geometria, documentação incompleta) | V1 | M | Regras próprias | - |

### Plataforma e negócio

| Funcionalidade | Faixa | Compl. | Dep. | Risco |
|---|---|---|---|---|
| Instalador Windows assinado + auto-update (M6) | Lançamento | M | Certificado | Custo |
| Conta, licença com ativação online e tolerância offline (M6) | Lançamento | M | Backend | - |
| Assinatura e pagamento (M6) | Lançamento | M | Provedor | - |
| i18n pronta (pt-BR apenas) | MVP | M | | Disciplina |
| Idiomas adicionais (EN, ES) | V1 | B | i18n | Tradução |
| Versões nomeadas do projeto, recuperação após falha | MVP | M | Formato | - |
| Gestão do projeto (relatórios, revisões) | V1 | B | | - |
| Compartilhar arquivo + comentários assíncronos | V2 | M | Backend | - |
| Backup opcional em nuvem | V2 | M | Backend | Custo |
| macOS | V2 | M | | Testes, notarização |
| App mobile/tablet de levantamento | Futuro | A | Formato de arquivo | |
| IA com normas (ver Normas) e IA de comandos/análise, BYOK opcional | V2 (normas) / Futuro (demais) | A | Camada de comandos | Custo |
| Zoneamento municipal estruturado | Futuro | A | Dados | 5.570 municípios |
| Colaboração em tempo real | Futuro | A | Modelo | |
| Orçamento com bases de preço | V2 | M | | |
| Renderização avançada: render fotorrealista (path tracing, luz física, reflexos) | V1 (ADR-049) | A | Vista 3D, materiais | Licença e CSP da biblioteca |
| API/plug-ins | Futuro | A | | |
