# 05 - Geometria e renderização

Princípio [DECIDIDO]: **não construímos kernel geométrico**. Compomos bibliotecas existentes e escrevemos só a lógica arquitetônica por cima (paredes, junções, vistas, inferências).

## Bibliotecas candidatas [PROPOSTO; licenças VERIFICAR no momento de instalar]

| Necessidade | Candidata | Licença (conhecida) | Notas |
|---|---|---|---|
| Render 3D | three 0.188.0 (+ OrbitControls dos addons) | MIT (verificado 2026-12-22) | `render3d`; M2.7 |
| Booleanas e fatias 3D (furar parede, cortes) | Manifold (WASM) | Apache-2.0 | **Adiado (ADR-047)**: exigiria `wasm-unsafe-eval` na CSP. Aberturas 3D por trechos de extrusão |
| Operações 2D em polígonos (união, diferença) | polygon-clipping 0.15.7 (+ robust-predicates 3.0.3: Unlicense; splaytree 3.2.4: MIT) | MIT (verificado 2026-12-22) | No lugar do Clipper2, cujos ports JS são BSL-1.0 (ADR-047). Ambientes, mobiliário em planta |
| Triangulação de polígonos com furos | earcut 3.3.0 | ISC (verificado 2026-12-22) | Traz os próprios tipos |
| Triangulação de Delaunay (terreno, TIN) | delaunator 5.1.0 (+ robust-predicates 3.0.3: Unlicense) | ISC (verificado 2026-12-23) | `geometry/terrain`; M5.1, ADR-028. Traz os próprios tipos |
| Seleção rápida em 3D; aceleração do path tracer | three-mesh-bvh 0.10.1 | MIT (verificado 2026-12-24) | Versão fixada: o path tracer depende da API dela (M5C.7) |
| Render fotorrealista (path tracing) | three-gpu-pathtracer 0.0.31 (`/webgpu`; react e @react-three/fiber são opcionais e não entram) | MIT (verificado 2026-12-24) | Só WebGPU; nada de rede, `eval` ou worker no código usado; versão fixada; M5C.7, ADR-056 |
| ~~Vegetação do render realista~~ (removida, ADR-065) | ~~@dgreenheck/ez-tree 1.1.0~~ (casca: Poly Haven e TextureCan, CC0; folhas: do próprio projeto, MIT) | MIT (verificado 2026-12-24) | Árvores geradas por espécie e semente; texturas dentro do pacote como `data:`, só importa `three`, sem rede nem `eval`; carregado sob demanda; versão fixada; M5C.17, ADR-059 |
| Céu, pós-processamento do render realista | three 0.188.0 (addons `SkyMesh`, `GTAONode`, `BloomNode`; `WebGPURenderer` com WebGL 2 de reserva) | MIT (verificado 2026-12-22) | Sem dependência nova; M5C.16, ADR-059 |
| Pipeline de conteúdo: ler e gravar glTF (só desenvolvimento) | @gltf-transform/core e @gltf-transform/extensions 4.5.1 (+ property-graph: MIT; ktx-parse: MIT) | MIT (verificado 2026-12-25) | Só em `tooling/content`, fora do app; M8.1, ADR-062 |
| Pipeline de conteúdo: simplificar malhas (só desenvolvimento) | meshoptimizer 1.3.0 | MIT (verificado 2026-12-25) | Só o simplificador, em Node; os arquivos saem sem compressão meshopt (a CSP não roda WebAssembly) |
| Pipeline de conteúdo: imagens (só desenvolvimento) | @jsquash/webp 1.5.0, @jsquash/jpeg 1.6.0, @jsquash/png 3.1.1, @jsquash/resize 2.1.1 (libwebp: BSD-3; MozJPEG: BSD e IJG; oxipng e resize: MIT ou Apache-2.0) | Apache-2.0 (verificado 2026-12-25) | WebAssembly só em Node, no pipeline; o app só lê WebP pronto |
| Pipeline de conteúdo: ZIP das fontes (só desenvolvimento) | fflate 0.8.4 | MIT (verificado 2026-12-25) | Abre os ZIP do ambientCG no pipeline |
| Leitura DXF | dxf-parser 1.1.2 (+ loglevel 1.9.2) | MIT (verificado 2026-12-22) | Em worker; ADR-045 |
| Gravação DXF | @tarikjabiri/dxf 2.10.1 | MIT (verificado 2026-12-22) | AC1021, sem dependências; ADR-045 |
| SketchUp (ler e gravar) | openskp 1.11.0 (+ earcut 3: ISC; fflate 0.8: MIT; flatbuffers 25: Apache-2.0) | MIT (verificado 2026-12-23) | Só no worker do main, versão fixada; ADR-052 |
| Instalador de teste (só desenvolvimento) | electron-builder 26.18.0 | MIT (verificado 2026-12-23) | NSIS sem assinatura; Fuses no afterPack; ADR-052 |
| PDF vetorial | pdf-lib 1.17.1 (+ @pdf-lib/standard-fonts, @pdf-lib/upng: MIT; pako: MIT e Zlib; tslib: 0BSD) | MIT (verificado 2026-12-22) | Alimentado pela lista de primitivas 2D; sem metadados; ADR-046 |
| Leitura de PDF (base) | pdf.js | Apache-2.0 | V1 |
| Planilhas | exceljs | MIT | Quantitativos |
| Expressões de parâmetros | avaliador próprio pequeno ou mathjs | Apache-2.0 | Nunca `eval` |
| Straight skeleton (coberturas complexas) | a pesquisar | - | V2 |
| IFC (futuro) | web-ifc | MPL-2.0 | |
| CAD "pesado" (curvas NURBS) | OpenCascade.js | LGPL-2.1 | **Evitar no início**: tamanho e licença |

**A evitar por licença**: LibreDWG (GPL-3) integrado ao app, pois pode forçar abertura do código do produto.

Regra: **nenhuma dependência entra sem checar a licença** e registrar neste quadro.

### Ativos embutidos: registro de licenças [DECIDIDO, ADR-059 e ADR-062]

Cada entrada do catálogo (`packages/content/src/catalog.json`) guarda a própria fonte: nome, endereço, ativo, autores e licença. O painel Biblioteca mostra esses dados na ficha. O lock do pipeline (`tooling/content/lock.json`) guarda o MD5 de cada arquivo baixado.

| Fonte | Licença | Conferida em | Uso | Entradas |
|---|---|---|---|---|
| ambientCG (ambientcg.com) | CC0 1.0 | 2026-12-25 | Materiais PBR; folhas da árvore tropical (LeafSet022, conferida em 2027-01-02) | 103 materiais, 1 textura de modelo |
| Poly Haven (polyhaven.com) | CC0 1.0 | 2026-12-25 | Materiais PBR, modelos e HDRIs | 37 materiais, 82 modelos (sem vegetação desde a ADR-065), 2 HDRIs (spruit_sunrise, noon_grass, 1k EXR, SHA-256 em `packages/content/src/daylight.ts`) |
| ~~ez-tree (@dgreenheck/ez-tree)~~ | MIT | 2026-12-24 | Removido (ADR-065) | 0 |
| Poly Haven, palm_tree_bark | CC0 1.0 | 2027-01-02 | Casca do coqueiro alto (ADR-087) | 1 textura de modelo |
| Próprio, feito no Blender (`tooling/content/inputs/blender`) | do projeto | 2027-01-02 | Coqueiro alto, árvore tropical, bananeira alta (ADR-087) | 3 modelos |
| Próprio (`tooling/content/generators`) | do projeto | 2026-12-25 | Coqueiro por cartões (ADR-064, ADR-065); vidros, espelho | 1 modelo (3 variantes), 7 materiais |
| Sketchfab | por modelo (CC BY exige atribuição) | 2026-12-25 | **Não embutido** | 0 |
| BlenderKit | proíbe redistribuir | 2026-12-24 | **Não embutido** | 0 |
| Imagens próprias do autor (geradas no Gemini) | Própria (sem exclusividade; VERIFICAR os termos do Gemini) | 2026-12-25 | Em uso: frondes e tronco do coqueiro | 3 imagens |
| Stuffin3D (stuffin3d.com) | CC0 1.0 (página de licença do site) | 2026-12-25 | Candidato (sem palmeira confirmada) | 0 |
| OpenHDRI (openhdri.org) | CC0 | 2026-12-25 | Candidato a HDRIs | 0 |
| mint.dev | não verificado (domínio não resolve) | 2026-12-25 | **Não embutido** | 0 |

## Pipeline: do modelo à tela [PROPOSTO]

```
Modelo (paramétrico)
  ├─ geometry: sólido 3D por elemento (Manifold)  ──► render3d (Three.js)
  └─ views: desenho 2D = lista de primitivas      ──► render2d (tela)
                                                  ──► PDF (mesmo conteúdo, vetorial)
                                                  ──► DXF
```

**A lista de primitivas 2D é independente do renderer** (`DrawingPrimitive`: linha, polilinha, arco, texto, hachura, imagem, com camada, espessura, estilo). Assim, trocar a tecnologia de render 2D não afeta PDF, DXF nem as vistas.

### Paredes [DECIDIDO no M2, ADR-047]

1. Eixos que se encontram num ponto (tolerância 1 mm) formam um nó: as paredes são ordenadas por ângulo e cada par vizinho de faces se encontra num canto (mitra limitada a 6× a espessura). Uma ponta que encosta no meio de outra parede (T) é cortada na face do hospedeiro, que ganha uma lacuna nessa face.
2. Aberturas são intervalos ao longo do eixo: em planta, a parede é desenhada por trechos sólidos (preenchimento de corte e linhas de camada) e o vão recebe o símbolo da porta ou janela.
3. No 3D, cada trecho sólido é extrudado do contorno; em cada abertura, só a parte abaixo do peitoril e acima da verga (sem booleanas).
4. Risco principal: junções entre paredes de tipos/camadas diferentes.
5. Paredes em arco e aberturas de forma livre: V1 (M5.15, ADR-049).

### Vistas derivadas

| Vista | Método | Risco |
|---|---|---|
| Planta | Corte horizontal na altura configurada (ex.: 1,20 m): contornos cortados + elementos abaixo em projeção | Baixo |
| Corte | Fatia por plano vertical dos sólidos: partes cortadas (linha grossa/preenchimento) + elementos além do plano em projeção | Médio |
| Elevação | Projeção ortográfica dos sólidos; remoção de linhas ocultas | **Alto** |

Linhas ocultas em elevações: abordagem inicial por ordenação de profundidade de faces projetadas + bordas por elemento; refinar se necessário. Alternativa: técnica baseada em buffer de profundidade. Decidir no spike S2.

**Como ficou no M3 (ADR-050) [DECIDIDO]:** o corte usa um referencial da linha: `u` vai de a para b, a vista olha para a esquerda (`d = (-u.y, u.x)`), e cada ponto 3D vira (s, z) com profundidade t. Cada triângulo dos sólidos que cruza t = 0 dá um segmento; os segmentos de um mesmo elemento se encadeiam em anéis com preenchimento de corte. As arestas de feição (faces com normais a mais de 1°, ou bordas) entre t = 0 e a profundidade da vista são amostradas a cada 10 mm; uma amostra fica oculta se um triângulo mais próximo a cobre (folga de 2 mm) ou se cai dentro de um anel de corte. É aproximado, mas estável e testado; a técnica por buffer de profundidade fica como plano B se o desempenho pedir.

### Modelagem livre (push/pull) [PROPOSTO]

- Estrutura de malha com topologia (half-edge) em `geometry`, implementação própria enxuta; operações: selecionar face, extrudar/empurrar, mover vértice/aresta, mesclar faces coplanares, dividir face por linha.
- Booleanas entre sólidos via Manifold.
- Resultado vira `GenericSolid` (ver [04](04-bim-data-model.md)). Objetos livres entram em quantitativos como volume/área genérico.
- **Esta é a parte que nenhuma biblioteca entrega pronta**; era o maior esforço individual do MVP e foi para a V1 (ADR-048). Escopo inicial: face plana + extrusão/push-pull + mover + grupos.

### Inferências e snaps [PROPOSTO]

Motor compartilhado 2D/3D: ponto final, ponto médio, centro, interseção, perpendicular, paralelo, tangente, bloqueio de eixo (X/Y/Z), rastreamento a partir de ponto. Código próprio, funções puras, muito testado. É decisivo para a sensação de precisão.

### Vista 3D: estilos, arestas e plano de corte [PROPOSTO, ADR-056 e ADR-057; M5C]
- **Arestas:** as malhas do mesmo material e nível são unidas (vértices soldados na tolerância) antes de calcular as arestas de feição, as que separam faces não coplanares. Assim duas paredes de alvenaria que se encontram não mostram linha no encontro; a silhueta do conjunto sai com traço mais grosso.
- **Estilos:** padrão cinza (cor pela direção da normal, sem luz), maquete de papel e isopor, maquete de madeira, realista (PBR com sol, sombras suaves e oclusão de ambiente). Todos usam os mesmos sólidos derivados.
- **Plano de corte:** planos de recorte da GPU (sem booleana, ADR-047); tampa do que foi cortado por máscara de estêncil, em #505050; o resto clareia para branco. Direção longitudinal, transversal ou horizontal; a posição é estado da vista.
- **Seleção:** raio da câmera até o primeiro sólido visível (do lado não recortado), que devolve o elemento de origem.
- **Fotorrealista (M5C.7):** path tracing progressivo com three-gpu-pathtracer 0.0.31 (MIT, verificado 2026-12-24), que nesta versão só roda em WebGPU: um `WebGPURenderer` num canvas próprio, fora da tela, uma rodada de amostras por quadro (o app continua respondendo), progresso pela contagem média de amostras por pixel e cancelamento imediato. Materiais físicos do estilo realista, céu em gradiente como ambiente e o sol da vista. O plano de corte não recorta raios: o render deixa de fora o que fica inteiro do lado cortado. Saída: PNG 1200 × 900 (4:3), 96 amostras por pixel. Sem WebGPU (ou sem adaptador), avisa e não roda. CSP: os shaders são WGSL compilados pela GPU, sem `eval`.
- **Render realista (M5C.16, ADR-059):** o nível rápido, ao lado do fotorrealista. Leva segundos e roda em WebGPU ou WebGL 2. Como funciona, por partes:
  - **Eixos:** a cena realista fica em metros com Y para cima, os eixos que o céu, as árvores e os efeitos do three.js esperam. A conversão é (x, y, z) mm → (x, z, −y) / 1000: um quarto de volta em torno de X e uma escala, sem espelhar a planta.
  - **Coordenadas de textura:** os sólidos não têm. Cada triângulo as toma do plano para o qual mais olha (projeção "caixa"), em metros. Uma parede voltada para x usa (z, y); um piso usa (x, z). Os triângulos não compartilham vértices, então cada face guarda a própria normal.
  - **Texturas procedurais:** um campo de altura de ruído fractal (quatro oitavas de ruído de valor que se repete nas bordas) gera três mapas. A cor mistura dois cinzas pela altura, e o acabamento multiplica. A rugosidade segue a altura. A normal é a inclinação da altura por diferenças finitas. A madeira estica o ruído ao longo das tábuas e corta juntas desencontradas.
  - **Luz:**
    - céu físico `SkyMesh`: Rayleigh deixa o alto azul e o horizonte pálido, Mie faz o halo do sol, e há nuvens;
    - o mesmo céu, borrado em níveis de rugosidade (PMREM), ilumina tudo e é o que vidro e pisos refletem;
    - sol direcional com mapa de sombra de 4096 px ajustado ao modelo (sun-light.ts), mais quente quando baixo.
  - **Entorno:** gramado de 700 m de raio com névoa até o horizonte. Tufos de grama instanciados sobre as faces do terreno voltadas para cima, sorteados por área com gerador de semente fixa, fora das células de 1 m sob lajes, paredes e pilares.
  - **Pós-processamento:** uma passada grava profundidade e normais. O GTAO escurece cantos e juntas onde a luz do céu chega menos, e entra só na luz ambiente. Um bloom fraco realça o que passa do branco.
  - **Saída:** desenho no dobro do tamanho, reduzido para 1200×900 (cada pixel é a média de quatro), em PNG pelo diálogo da foto.
- **Vegetação (M5C.17; removida pela ADR-065, a vegetação agora é objeto de biblioteca do autor, inserido pela ferramenta Figuras):** o elemento guardava espécie, altura, copa e semente. Como aparece em cada vista:
  - **Planta:** copa ondulada em lobos, tronco e traços.
  - **3D de trabalho:** prisma de tronco e elipsoide de copa.
  - **Render realista:** árvores do ez-tree. Cada forma (predefinição e semente) cresce uma vez por render e é desenhada em instâncias. Cada cópia gira pelo ângulo de ouro e estica para a altura e a copa, sem passar de 40 % mais larga ou 30 % mais estreita que a forma.

### Árvores feitas no Blender: pipeline de referência [DECIDIDO pelo autor, 2027-01-02, ADR-087]

Método adotado para **toda planta nova**. O método por cartões gerados em código, na seção seguinte, fica só para as 14 espécies que já existem. Três plantas saíram daqui: coqueiro alto, árvore tropical e bananeira alta. A produção em série é o M13 do [12](12-implementation-plan.md).

**A ideia em três frases.** Modela-se uma planta pesada, com cada folha de verdade. Fotografam-se as folhas dela de cima, numa imagem com cor, recorte e relevo. Essa imagem vai em poucas folhas curvas, montadas sobre o mesmo esqueleto: a planta leve mantém o desenho da pesada com uma fração dos triângulos.

```
estudo da espécie → esqueleto → planta detalhada → foto das folhas → 3 níveis leves → acerto de tons
                                                                                          ↓
app ← conferência com 300 árvores ← catálogo, miniatura e símbolo ← <id>.glb (lod0, lod1, lod2)
```

**Metas de cada planta**
| Item | Perto (`lod0`) | Médio (`lod1`) | Longe (`lod2`) |
|---|---|---|---|
| Triângulos, palmeira e folha grande | até 6.500 | até 1.300 | até 250 |
| Triângulos, árvore de copa | até 13.000 | até 3.100 | até 400 |
| Atlas das folhas | 2048 px, um só para os três níveis | o mesmo | o mesmo |
| Arquivo no app | até 1,3 MB por planta, com os três níveis | | |
| Desempenho | 300 árvores na tela, 45 fps ou mais na qualidade média (Iris Xe) | | |

**Medido nas três primeiras**
| Planta | Detalhada | Perto | Médio | Longe | Arquivo no app |
|---|---|---|---|---|---|
| Coqueiro alto | 607 mil | 6.144 | 1.224 | 216 | 0,92 MB |
| Árvore tropical | 22,9 milhões | 12.888 | 3.040 | 400 | 1,31 MB |
| Bananeira alta | não registrado | 2.940 | 532 | 164 | 0,49 MB |

#### Etapa 1. Estudo e licença
- Anotar antes de modelar: altura, diâmetro do tronco, número de folhas, comprimento e ângulo por idade da folha, como ela cai, e o que a torna reconhecível (coroa do coqueiro, rasgos da bananeira, copa em massas da árvore).
- Imagem de terceiros (Maxtree e afins) serve só para estudar a forma. Nunca é textura, nunca entra no repositório.
- Textura só própria, CC0 ou desenhada por script. Registrar fonte e licença no PR e na ADR-087 ou na que a suceder.
- Escolher a origem da folha:

| Origem | Quando usar | Exemplo |
|---|---|---|
| Desenhada por script | folha comprida, de nervuras paralelas | folíolo do coqueiro, lâmina da bananeira |
| Escaneada CC0 | folha larga comum, de árvore de copa | árvore tropical (LeafSet022, ambientCG) |
| Foto do autor | tronco, casca, fibra e **medida de cor** | casca da árvore, tons do coqueiro |

#### Etapa 2. Planta detalhada
Feita só com o Python do próprio Blender, sem complemento nem dependência. Metros, Z para cima, base do tronco na origem, semente fixa.

- **Esqueleto primeiro.** As folhas dependem de linhas com posição, direção, lado e cima em cada ponto. Os níveis leves reutilizam essas linhas.
- **Palmeira:** tronco em tubo (8,6 m), mais largo no pé e com leve curva. 38 frondes em espiral de ângulo de ouro (137,5°), da mais velha embaixo à mais nova no meio. A idade (0 a 1) comanda tudo: inclinação de 5° a 116°, curvatura de 24° a 66°, comprimento de 2,3 a 4,6 m. As 4 mais velhas são secas. Cada fronde tem 112 pares de folíolos, dobrados em V, com ângulo, queda, giro e falhas sorteados.
- **Árvore de copa:** os galhos crescem por colonização do espaço: pontos espalhados em várias massas sobrepostas puxam as pontas, e cada ponto alcançado some. Dá copa irregular, com vãos. A grossura segue a regra de da Vinci (a soma das seções dos filhos vale a do pai). Cerca de 11.500 raminhos, repetidos de 30 modelos, pendem dos galhos finos. Raízes aparentes no pé.
- **Folha grande (bananeira):** cada meia lâmina é cortada em lóbulos nos rasgos, e cada lóbulo cai de um jeito. Quatro idades: nova, adulta, velha e seca. Uma lista diz azimute, inclinação, curvatura, comprimento e número de rasgos de cada folha.
- **Sinais de vida:** folha nova mais clara, velha amarelada, seca pendente, pontas queimadas, manchas, folíolos faltando. Nenhuma repetição à vista.

#### Etapa 3. Foto das folhas
A planta leve não é a pesada com menos triângulos: reduzir folha fina a destrói. As folhas detalhadas são deitadas no chão e fotografadas de cima.

- Câmera ortográfica, fundo transparente, 2048 px, 16 amostras, sem redução de ruído. Pixels não quadrados são aceitos, para aproveitar o atlas.
- Duas imagens: **cor** (sem luz, com as frestas escurecidas por oclusão elevada a 0,55) e **relevo** (a direção de cada ponto, com z mínimo de 0,25, salvo em 1024 px).
- O que vai em cada célula: a fronde esticada (palmeira: verde, amarelada, seca), a lâmina com rasgos (bananeira: 4 idades) ou o raminho com umas 17 brotações (árvore: 4 raminhos numa grade 2 × 2).
- **A cor da folha continua por baixo do recorte** (raios de 2, 8 e 32 px). Sem isso, a borda fica branca ou preta de longe.
- As células mais vistas ganham mais pixels: no coqueiro, 778 px para cada fronde verde e 492 px para a seca.

#### Etapa 4. Três níveis leves
Cada nível é desenhado para a sua distância. Nenhum sai de redução automática.

| | Perto | Médio | Longe |
|---|---|---|---|
| Fronde: linhas ao longo × divisões por lado | 9 × 2 | 5 × 1 | 3 × 1, uma sim, uma não, 45 % mais larga |
| Lâmina da bananeira | 13 × 3 | 7 × 1 | 4 × 1 |
| Cartões de raminho da árvore | 1.900 de 0,80 m | 520 de 1,25 m | 130 de 2,05 m |
| Lados do tronco do coqueiro | 12 | 7 | 4 |
| Galhos da árvore acima de (raio) | 2 cm | 3,4 cm | 7,5 cm |

- **Mesma semente da detalhada:** cada folha e cada coco caem no mesmo lugar, e a troca de nível não salta aos olhos.
- Menos folhas no nível distante pedem folhas maiores, para a copa manter o volume.
- **Cor por vértice** (`Tint`): tom de cada fronde, sombra no miolo da copa, escurecimento no pé do tronco. Não custa textura.
- **Normais da copa** nas árvores: apontam para fora da massa de folhas, e não do cartão, para a copa se iluminar como um volume.
- No máximo três materiais: folha (recorte, dupla face), casca, e talo ou fruto.

#### Etapa 5. Realismo: cor, brilho, sombra e nitidez
Esta etapa não muda nenhum triângulo. Foi o que fez o coqueiro deixar de parecer plástico:

| Causa | Correção |
|---|---|
| A visão ao vivo usa a normal da copa e ignora o mapa de relevo das folhas (`foliage-light.ts`) | O lado claro e o escuro da dobra são **pintados na cor**: fator 0,40 + 0,75 × (normal · luz), mínimo 0,35, com a luz em (0,30; 0,50; 0,81) |
| Cor lisa: desvio de 9 a 13 por fronde no vermelho e no verde, contra 20 a 24 numa foto | Um tom por folíolo (brilho ± 13 %, matiz ± 10 %, do oliva ao verde fundo), nervura clara mais larga, sulcos 28 % mais escuros, pontas queimadas a partir de 74 a 95 % do comprimento |
| Verde azulado e escuro (média 83, 104, 39) | **Média e desvio igualados aos de uma foto do autor**, célula por célula: verde (107, 122, 62), amarelada (120, 124, 55), seca (139, 111, 78). Só os números são usados, nunca a foto |
| Folha seca azulada depois do acerto | Na seca, o acerto é por proporção (potência 1,5), e não por soma |
| Brilho cinza uniforme | Rugosidade de 0,5 para 0,72; talo e frutos de 0,45 para 0,62 |
| Pouca luz atravessando a folha | O brilho contra o sol nasce da cor da folha: mais clara e amarela, ela acende mais, sem mudar o shader |
| Frondes todas iguais | Frondes amareladas entre as verdes: as velhas e uma em cada quatro |
| Textura borrada | 3 colunas em vez de 4 no mesmo atlas de 2048 px |
| De longe, os vãos entre folíolos fechavam e a fronde virava uma lâmina | **Alfa limitado a 0,82**: o corte em 0,5 não muda de perto, e as reduções da textura reabrem parte dos vãos |
| Folha seca, fina, sumia de longe | Alfa da seca borrado em 1 px e multiplicado por 2,4 |

- Sorteio de tom com **gerador próprio**: usar o do esqueleto mudaria a posição das folhas.
- Conferir o recorte por número: a área coberta nas reduções 1/8 e 1/16 da textura deve ficar entre 0,85 e 1,0 da área original.
- Rugosidades em uso: coqueiro 0,72, árvore 0,68, bananeira 0,38 (folha encerada), troncos 0,85 a 0,88.
- **Pendente:** a árvore tropical e a bananeira ainda não passaram por esta etapa (M13.3).

#### Etapa 6. Entrada no app
1. Exportar um `.glb` com três nós, `lod0`, `lod1` e `lod2`, uma malha por nó, cor por vértice ligada e texturas em WebP 92. O glTF só conhece cor, relevo e corte: a translucidez do Blender sai, e o app põe a dele.
2. Nome dos materiais: `<id>-frond` ou `<id>-leaves` nas folhas (é o nome que liga a luz das folhas), `<id>-bark`, `<id>-stem`.
3. Copiar para `tooling/content/inputs/blender/<id>.glb`. O arquivo de trabalho `.blend` fica fora do repositório.
4. Registrar em `tooling/content/sources/models-vegetation.ts`, na lista `AUTHORED`, com nome em PT, EN e ES e etiquetas.
5. Gerar o conteúdo: `node tooling/content/run.ts models --only <id>`, depois `figures --only <id>` (símbolo em planta) e `catalog`. O pipeline mantém os três níveis como vieram, sem reduzir (`authored-model.ts`).
6. Na visão ao vivo, a planta passa ao nível médio mais cedo: uma de 10 m, a 40 m. Renders mantêm o detalhe (`biasOf`, em `model-instances.ts`).

#### Etapa 7. Conferência
- [ ] Triângulos e tamanho do arquivo dentro das metas.
- [ ] Silhueta reconhecível nos três níveis; sem borda branca ou preta; sem fronde em lâmina cheia de longe.
- [ ] Média e desvio de cor próximos dos da referência.
- [ ] 300 cópias no app: vista do chão e do alto, qualidade média e alta. Medir com a janela à frente e o notebook frio: quadros de cerca de 1.016 ms indicam janela coberta, e a medição não vale.
- [ ] Contra o sol, a folha acende e não fica preta.
- [ ] Fontes e licenças registradas; nenhuma imagem de terceiros na textura.
- [ ] Testes de conteúdo e de biblioteca passando. O autor aprova olhando no app.

**Scripts.** Hoje ficam na máquina do autor, fora do repositório: um por planta detalhada (palmeira, árvore, bananeira), um de versões leves, um de exportação e um de funções comuns. O M13.1 os traz para `tooling/blender/`, separados por forma e com a espécie em parâmetros.

### Vegetação por cartões em código: método anterior [mantido só para as 14 espécies da ADR-067; substituído pela ADR-087 para plantas novas]

São 14 espécies e 42 variantes, feitas no pipeline a partir de imagens do autor (`tooling/content/generators/`). A ideia: **o detalhe vem da imagem, não dos triângulos.** Cada folha, fronde ou raminho é um cartão, uma tira estreita de triângulos com a foto inteira, recortada pelo alfa e curvada no espaço. Unidades do gerador: metros, Y para cima (glTF); o catálogo converte para milímetros. Desde 2026-12-27 (ADR-067) não há mais o método A (modelo CC0 convertido em cartões): ele saiu com os modelos do Poly Haven.

**1. Imagens de entrada** (`tooling/content/inputs/<planta>/`, origem própria, tabela no [14](14-visualization-3d.md)):
- Uma imagem por tipo de folha (ou raminho, ou fronde), inteira, **em fundo branco liso**, com a base embaixo e a ponta em cima. Sombra leve do papel é tolerada: o recorte a separa.
- Uma textura de casca **repetível** (as bordas se encaixam), em luz difusa.
- Geradas no Gemini a partir de descrições da espécie, sem enviar imagem de terceiros. Imagens com direitos de outros (Maxtree, Lumion e afins) servem só como referência visual de forma e tamanho, nunca como entrada nem entram no repositório.

**2. Recorte** (`scan-key.ts`, `scan-regions.ts`): o objetivo é **não sobrar nenhum resto do fundo branco**, nem na borda nem entre os folíolos.
- **Fundo:** a mediana dos pixels da borda da imagem (o papel nem sempre é branco puro).
- **Dois sinais por pixel:** o sombreamento k = brilho do pixel / brilho do fundo, e a diferença de cor para o fundo escurecido na mesma proporção, d = maior |pixel − fundo × k| entre os canais. Uma sombra do papel tem k menor que 1 e d perto de 0: só escurece, não muda de cor. Uma folha muda de cor (d alto) ou é muito escura.
- **Piso da sombra:** a partir da borda, inunda os pixels que parecem papel (d ≤ 12 e k ≥ 0,6). O piso é o 0,2º percentil de k desses pixels menos 0,04, limitado a [0,55; 0,7]. O teto de 0,7 mantém transparente o cinza das frestas sombreadas entre os folíolos.
- **Alfa** = o maior entre a rampa de d (de 12 a 28) e a rampa de quanto k fica abaixo do piso (0 a 0,1).
- **Limpeza:** ilhas menores que 0,04 % da imagem saem (poeira, restos de sombra). Furos são preenchidos quando pequenos (menos de 64 px), ou quando são sombra (k médio < 0,9 e menor que 1,35 × o k mediano da folha). Folhas inteiras sem recortes (nome `leaf-*`, `bract`, `petiole`, `prop-root`) têm todos os furos fechados. Depois, erosão de 1 px.
- **Sem franja:** todo pixel com alfa abaixo de 0,98, e todo pixel de furo preenchido, recebe a cor do pixel opaco mais próximo (busca em largura a partir de todos os opacos de uma vez). Assim os mipmaps não clareiam a borda e não aparece o branco do papel.
- O resultado vai para um cache (`.cache/content/keyed/`), com a versão do recorte no nome (`KEY_VERSION`).

**3. Atlas** (`scan-atlas.ts`): as imagens recortadas, cortadas com 4 px de margem, em prateleiras num quadrado de 2048 px (buxinho: 1024), todas na mesma escala, encontrada por bisseção; redução por média de caixa; sangria da cor de novo. A normal da casca sai do brilho (mais escuro = mais fundo), com borda repetida.

**4. Peças comuns** (`leaf-card.ts`, `plant-kit.ts`):
- `card`: cartão ao longo de um arco (azimute, elevação, comprimento, queda), com dobra em V e rolagem; folhas em pé usam a horizontal do primeiro trecho como lado.
- `fan`: leque em concha de 6 × 6 (folha palmada, licuala).
- `stripTube`: tubo com uma faixa do atlas ao longo dele (pecíolo, raiz-escora).
- Materiais: folha com recorte por alfa (MASK, corte 0,5), dupla face, rugosidade 0,6, nome `<planta>-leaves` ou `-frond`; casca com cor e normal, rugosidade 0,9.

**5. Geradores por forma:**
| Gerador | Forma | Espécies |
|---|---|---|
| `palms.ts` + `palm-species.ts` | estipe em tubo, copa de frondes em espiral de ângulo de ouro, saia de frondes secas | coqueiro, *Beccariophoenix*, areca-bambu (touceira de 8 a 18 estipes) |
| `licuala.ts` | tronco curto, pecíolos longos, uma folha em leque por pecíolo | licuala |
| `branching.ts` + `trees.ts` | copa elipsoide; três níveis de tubos (pernadas, galhos, ramos) numa espiral de ângulo de ouro, raios pela regra de da Vinci, torção (`gnarl`); cartões de raminho nas pontas, por peso (ramo 1, galho 0,4), de 30 % a 100 % do comprimento | fícus, tipuana, oliveira, carvalho |
| `rosette.ts` + `herbs.ts` | roseta de folhas em arco a partir de um ponto, com folhas secas pendentes ou no chão | bananeira, dracena, bromélia, orelha-de-cordeiro |
| `screwpine.ts` | tronco que se bifurca, raízes-escora, roseta de folhas em fita em cada ponta | pândano |
| `boxwood.ts` | superfície podada (bola, cone, bloco) com a textura de cerca viva, e raminhos quase rentes por cima | buxinho |

Na árvore, cada pernada sai a uma distância do centro da copa até a borda do elipsoide (o raio que vai do tronco à casca da copa), e os galhos repartem esse comprimento (`SHARE` 0,75, 0,8 e 0,95). Lados dos tubos: 7, 5 e 3; segmentos: 8, 6 e 4.

**6. Espécies** (variantes 1, 2 e 3; altura × maior largura do catálogo; triângulos no nível 0; arquivo com texturas):
| Espécie | Variantes | Altura × largura | Triângulos | Arquivo |
|---|---|---|---|---|
| Coqueiro | jovem, alto, touceira | 7,8 × 8,1 / 12,8 × 9,0 / 12,4 × 10,7 m | 3 844 / 3 956 / 9 068 | 1,5 MB |
| *Beccariophoenix* | jovem, média, alta | 3,7 × 5,4 / 8,6 × 7,5 / 11,3 × 7,7 m | 2 352 / 3 208 / 3 544 | 2,1 MB |
| Areca-bambu | touceira de 8, 13 e 18 estipes | 3,6 × 4,5 / 4,8 × 4,6 / 6,0 × 4,7 m | 9 920 / 16 624 / 23 216 | 2,0 MB |
| Licuala | 10, 13 e 16 folhas | 0,9 × 2,0 / 1,5 × 2,5 / 2,1 × 2,9 m | 1 072 / 1 384 / 1 696 | 1,1 MB |
| Fícus | jovem, adulto, velho (raízes aéreas) | 4,7 × 5,8 / 8,0 × 11,2 / 9,4 × 14,8 m | 5 340 / 12 560 / 18 160 | 3,0 MB |
| Tipuana | jovem, adulta, velha | 6,1 × 6,8 / 9,4 × 14,2 / 12,0 × 18,5 m | 5 780 / 12 480 / 18 440 | 3,1 MB |
| Oliveira | jovem, dois troncos, com azeitonas | 2,7 × 2,7 / 4,2 × 4,9 / 5,2 × 6,7 m | 3 264 / 9 344 / 11 328 | 1,8 MB |
| Carvalho | jovem, adulto (bolotas), velho | 7,2 × 6,5 / 12,0 × 13,4 / 14,5 × 17,8 m | 6 580 / 16 144 / 21 712 | 2,5 MB |
| Pândano | 2, 4 e 8 pontas | 2,5 × 3,2 / 3,3 × 3,5 / 4,3 × 4,3 m | 3 316 / 4 944 / 9 700 | 1,3 MB |
| Dracena-vermelha | verde, limão, vermelha | 1,4 × 1,4 / 2,0 × 1,4 / 2,5 × 1,5 m | 1 800 / 2 848 / 3 576 | 1,1 MB |
| Buxinho | bola, cone, bloco de cerca viva | 0,9 × 0,9 / 1,3 × 0,8 / 1,1 × 1,4 m | 1 360 / 1 656 / 2 210 | 1,2 MB |
| Bananeira | 1, 2 e 3 pseudocaules | 5,0 × 4,4 / 3,7 × 3,9 / 2,8 × 2,9 m | 772 / 1 280 / 1 716 | 0,8 MB |
| Bromélia guzmânia | 1, 2 e 3 rosetas com brácteas | 0,6 × 0,9 / 0,6 × 1,3 / 0,7 × 1,4 m | 848 / 1 696 / 2 544 | 0,2 MB |
| Orelha-de-cordeiro | tapetes de 9, 22 e 44 rosetas | 0,2 × 0,7 / 0,2 × 1,2 / 0,2 × 1,7 m | 1 320 / 3 192 / 6 420 | 0,4 MB |

Tamanhos tirados das alturas e copas típicas de cada espécie: VERIFICAR com fonte botânica antes de citá-los como referência. Os 14 modelos somam cerca de 24 MB.

**Coqueiro, em detalhe** (valores de referência para as palmeiras):

**3. Cartão** (`card`): 14 linhas ao longo da nervura × 4 colunas, cerca de 100 triângulos.
- A nervura (`rachis`) sai da copa por um azimute e uma elevação e cai como uma parábola: queda = curvatura × comprimento × s², com s de 0 (base) a 1 (ponta).
- **Dobra em V invertido:** cada lado desce fold × (0,6 + 0,8 s) × distância da nervura; a dobra cresce para a ponta. As normais seguem a dobra.
- Largura = comprimento × proporção da imagem × 0,75 (0,6 nas secas); rolagem aleatória de ±0,125 (±0,15 nas secas) para as frondes não ficarem iguais.

**4. Copa** (parâmetros do coqueiro):
| Parâmetro | Verdes | Secas (saia) |
|---|---|---|
| Distribuição | espiral de ângulo de ouro (137,5°) + até 0,15 rad de ruído | mesma espiral, defasada 1,1 rad |
| Elevação | da mais nova (0,95 rad, em pé) à mais velha (−0,7 rad, pendendo), + ±0,075 rad | −1,25 a −1,45 rad (junto ao tronco) |
| Comprimento | frondLength × (0,7 a 1,0 conforme a idade) × (0,9 a 1,1) | frondLength × (0,55 a 0,75) |
| Curvatura | 0,22 + 0,6 × idade | 0,05 |
| Dobra | 0,85 a 1,15 | 1,1 |
| Imagem | verde; amarelada em 35 % das que têm idade > 0,75 | seca |

Base da copa: tubo curto (8 lados) com a fibra do pecíolo da imagem seca, mais 7 cocos (tubos de 7 lados, raio 0,12 m) em espiral.

**5. Tronco** (`spine` e `tube`): 25 pontos, 10 lados, casca repetida a cada 0,7 m.
- Inclinação = lean × t^1,8 (curva mais no alto), na direção do azimute, mais uma ondulação de 4 % da altura.
- Raio: 0,13 + 0,05 × (1 − t) + 0,1 × e^(−18t), com a base alargada.

**6. Variantes do coqueiro** (`COCONUTS`; copa = frondes verdes, secas, frondLength em m):
| Variante | Altura | lean | Copa | Triângulos (nível 0) |
|---|---|---|---|---|
| Jovem | 4,2 m | 0,35 | 24, 4, 4,0 | 3 844 |
| Alto | 11 m | 0,8 | 20, 9, 4,4 | 3 956 |
| Touceira | 10,5 / 9,2 / 7,4 m | 2,2 / 1,0 / 1,6 | 16,6,4,2 / 16,5,4,0 / 14,5,3,6 | 9 068 |

**7. Materiais, pipeline e app:**
- Atlas até 2048 px nas palmeiras de frondes (`textureMax` da fonte); as outras ficam no padrão de 1024. Níveis de detalhe pelo pipeline: orçamento da categoria (árvore 60 mil, palmeira 30 mil, arbusto 20 mil, planta 16 mil), depois cerca de 1/4 e 1/16. Nenhuma espécie chega ao orçamento: o nível 0 é o modelo gerado.
- Miniatura de cada variante (`plant-thumbs.ts`): rasterizador próprio, vista ortográfica girada 30° e inclinada 12°, 256 px, em `content/thumbs/<id>-<n>.webp`. A ferramenta Figuras mostra essas miniaturas.
- **Translucidez:** no app, a luz das folhas (`foliage-light.ts`) vale para todo material recortado por alfa ou com nome de folha: wrap lighting 0,4 (ganho 0,5), transmissão 0,6 e luz por trás 1,5, tingidas pela cor da folha; normais da copa dobradas 45 % para fora. A casca, a cerca viva do buxinho e o tronco não recebem.
- **Medição no app** (2026-12-27, GPU integrada): jardim tropical, vista "Plantas da biblioteca" com as 13 espécies novas: primeira imagem em 4,9 s, órbita com mediana de 16,6 ms e p95 de 17 ms; render Rascunho em 8 s; sem erros no console. Exterior: órbita p95 de 33 ms.

**Para uma planta nova:**
1. Fazer as imagens (item 1) e gravá-las em `inputs/<planta>/`.
2. Escolher o gerador da forma (item 5), acrescentar a espécie e suas três variantes, registrar o gerador em `generators.ts` e a fonte em `sources/models-vegetation.ts`.
3. Rodar `node --max-old-space-size=12000 tooling/content/run.ts models --only <id>` e `node tooling/content/run.ts catalog`.
4. Conferir o recorte (fundo magenta e escuro, sem resto branco), a miniatura e a cena de validação, e registrar a origem na tabela do [14](14-visualization-3d.md).

**Próximo passo proposto: normal e translucidez da folha [PROPOSTO, só entra se a medição aprovar]:**
- **Um mapa a mais, combinado:** normal da folha nos canais R e G (o B se reconstrói), espessura no canal A (quanto a luz atravessa: fina na borda e entre as nervuras, grossa na nervura). Sai do próprio atlas: a normal pelo brilho, como na casca; a espessura pela distância à borda do recorte, mais escura na nervura. A `foliage-light` multiplica a transmissão pela espessura.
- **Custo estimado:** 1024 px, cerca de 300 KB no arquivo e 5 MB na GPU por espécie; uma leitura de textura a mais por pixel de folha.
- **Aceite**, na cena "jardim tropical", antes e depois, mesma câmera:
  - órbita com mediana igual (16,7 ms) e p95 no máximo 10 % pior;
  - primeira imagem no máximo 10 % mais lenta;
  - ganho visível nas frondes contra o sol e de perto, conferido pelo autor.
  Se não passar, fica de fora.
- **Descartado: atlas de 4096 px.** A memória de GPU vai de cerca de 22 MB para 89 MB por espécie (sem compressão KTX2, que precisaria de WebAssembly; a CSP não permite). O ganho só aparece em close, porque na distância de arquitetura a GPU já lê os mipmaps menores.

### Forrações do terreno: grama e musgo como material [PROPOSTO, ADR-066]

Uma grama em modelos ocuparia o terreno inteiro: 500 m² pediriam dezenas de milhões de folhas de grama. Da altura de uma pessoa, uma textura com relevo parece igual e custa **um material**. O pipeline fotografa de cima os tufos do escaneamento e forma **um quadrado que se repete sem emenda** (`cover-bake.ts`):

1. **Tufos:** cada nó do escaneamento, com o alfa. Ficam de fora os secos e deitados ("dead", "dry", "flattened") e os que a fonte manda pular (na bermuda, as hastes com sementes: um gramado aparado não as tem, e de cima as estrelas delas cobrem tudo).
2. **Espalhamento:** cópias em lugar, giro e tamanho (0,85 a 1,15) sorteados com semente fixa, desenhadas uma a uma até 99 % do quadrado ter grama, e depois um terço a mais, para dar profundidade. Uma cópia que cruza a borda é desenhada de novo no lado oposto, por isso não há emenda.
3. **Mapas**, desenhados a 2048 px e reduzidos:
   - cor a 1024 px: a cor da folha, mais escura no fundo da grama; onde nada cai, aparece o solo, na cor média das folhas × 0,42;
   - normal a 512 px: pela inclinação da altura entre vizinhos, com a altura suavizada em 5 × 5 px (a borda de uma folha é um degrau que a normal não representa), inclinação limitada a 0,7 e intensidade 0,5;
   - ORM a 512 px: oclusão pela altura (0,4 no chão, 1 no topo), rugosidade 0,88, sem metal.

| Forração | Origem | Quadrado | Arquivos | Tufos 3D por cima |
|---|---|---|---|---|
| Grama-bermuda (`lawn-bermuda`) | `grass_bermuda_01` | 0,8 m | cerca de 340 KiB | sim |
| Grama alta (`lawn-meadow`) | `grass_medium_01` | 1,6 m | cerca de 400 KiB | sim |
| Musgo (`moss`) | `moss_01` | 0,4 m | cerca de 385 KiB | não |

**No app:** o terreno ganha a propriedade opcional `cover` (o id de um material da biblioteca), no campo "Cobertura do terreno" do painel Propriedades. A lista mostra primeiro a grama padrão, depois as forrações (categoria nova `ground-cover`) e por fim os outros materiais (pedra, cascalho, piso). A vista 3D pinta o terreno com esse material, pelo mesmo caminho de um piso da biblioteca: as coordenadas de textura vêm da posição no mundo, então o quadrado se repete no tamanho real. Os tufos de grama procedurais do render (ADR-059) só nascem no terreno padrão ou numa forração marcada `tufts`; sobre musgo, pedra ou piso, não. Sem migração: projetos antigos não têm `cover` e continuam com a grama padrão.

**Pontos em aberto:** de longe, a repetição do quadrado aparece (falta variação em escala maior, como uma segunda leitura da textura em outra escala); os tufos 3D são mais escuros que a forração e não mudam de cor com ela.

## Render 2D: Three.js ortográfico [DECIDIDO, ADR-039]

Decidido sem spike: Three.js com câmera ortográfica, o mesmo motor do 3D. A tabela abaixo fica como registro das opções avaliadas.

| Opção | Prós | Contras |
|---|---|---|
| Konva (canvas 2D) | Simples, boa DX, já cogitada | Desempenho cai com dezenas de milhares de entidades; espessura de linha em pixels de tela exige trabalho |
| Three.js em câmera ortográfica | Um só motor para 2D e 3D, WebGL rápido | Texto, hachuras e linhas finas exigem trabalho |
| PixiJS (WebGL 2D) | Muito rápido, 2D nativo | Mais uma dependência |
| Canvas próprio | Controle total | Mais código |

Critérios dos benchmarks do M0-B10 (antes, do spike): 50 mil segmentos com zoom/pan a 60 fps; espessura constante na tela; hachuras; texto legível; hit-testing para seleção e snaps; custo de manter.

## Desempenho [HIPÓTESE; metas a validar]

- **Máquina de referência** [PROPOSTO]: notebook intermediário com GPU integrada, 8 GB de RAM e tela 1366x768 a 1920x1080, que é a realidade de muitos escritórios pequenos. Se roda bem nela, roda bem em máquinas melhores.
- Metas iniciais: projeto residencial médio (ordem de 10 mil elementos) abre em poucos segundos e responde a edições em menos de 100 ms, na máquina de referência.
- Táticas: workers para geometria, recomputo incremental, instanciamento (`InstancedMesh`) para componentes repetidos, BVH para seleção, nível de detalhe para componentes SKP pesados, malhas de preview durante arrasto.
- Orçamentos de desempenho viram testes automáticos (ver [09](09-quality-and-standards.md)).

### Orçamentos medidos no M0-B10 [DECIDIDO, 2026-12-22]

`pnpm bench` roda sozinho (`tooling/benchmarks`), no CI e no `pnpm verify`. Mediana de 5 execuções no notebook de desenvolvimento, que varia de 4 a 5 vezes entre rodadas (estado de energia); o orçamento é uma rede contra regressão (cerca de 3 vezes o pior valor; no CI, mais 3 vezes).

| Medida | Melhor | Pior | Orçamento |
|---|---|---|---|
| Reconstruir buffers de 50 mil segmentos (só após edição; pan e zoom só movem a câmera) | 20 ms | 25 ms | 60 ms |
| Derivar a planta de 50 mil elementos | 13 ms | 51 ms | 150 ms |
| Selecionar sob o cursor entre 50 mil segmentos | 9 ms | 17 ms | 50 ms |
| Adicionar 50 mil elementos em lote (importar, colar) | 0,4 s | 2,1 s | 6 s |
| Editar + desfazer num modelo de 10 mil elementos | 4 ms | 215 ms | 250 ms |
| Salvar projeto de 10 mil elementos | 0,2 s | 2,5 s | 6 s |
| Abrir e carregar projeto de 10 mil elementos | 0,1 s | 0,8 s | 4 s |

Regras que saíram das medições:
- **Operações em massa usam comandos em lote** (`addElements`, `removeElements`): o modelo é imutável e cada comando de um elemento copia o mapa de elementos; 50 mil comandos numa transação ficam quadráticos (minutos). Se o M1.6 (DXF) precisar de mais, avaliar mapa persistente (ADR).
- Vértices na GPU são relativos a uma **origem estável** (rebaseada só a mais de 1 km do centro), para manter precisão em float32 sem refazer buffers a cada pan.
- **60 fps com 50 mil segmentos, medido** no E2E `performance.e2e.ts` (M0-B8): mediana de 16,7 ms por quadro durante o zoom, ou seja um quadro a 60 Hz. O limite (20 ms) só é afirmado com GPU real; no CI, com GL por software, o teste mede e registra.
- O renderer tem **duas camadas**, desenho e pré-visualização da ferramenta: mover o cursor reenvia só a pré-visualização. Só o canvas assina a cena; o resto da interface não repinta a cada movimento.
