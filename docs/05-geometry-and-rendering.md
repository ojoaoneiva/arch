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
| Vegetação do render realista | @dgreenheck/ez-tree 1.1.0 (casca: Poly Haven e TextureCan, CC0; folhas: do próprio projeto, MIT) | MIT (verificado 2026-12-24) | Árvores geradas por espécie e semente; texturas dentro do pacote como `data:`, só importa `three`, sem rede nem `eval`; carregado sob demanda; versão fixada; M5C.17, ADR-059 |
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
| ambientCG (ambientcg.com) | CC0 1.0 | 2026-12-25 | Materiais PBR | 103 materiais |
| Poly Haven (polyhaven.com) | CC0 1.0 | 2026-12-25 | Materiais PBR e modelos | 37 materiais, 113 modelos |
| ez-tree (@dgreenheck/ez-tree) | MIT; casca CC0 (Poly Haven, TextureCan) | 2026-12-24 | Espécies geradas | 7 espécies |
| Próprio (`tooling/content/generators`) | do projeto | 2026-12-25 | Palmeiras, folhagens, cerca viva, buxinho; vidros, espelho | 8 modelos, 7 materiais |
| Sketchfab | por modelo (CC BY exige atribuição) | 2026-12-25 | **Não embutido** | 0 |
| BlenderKit | proíbe redistribuir | 2026-12-24 | **Não embutido** | 0 |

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
- **Vegetação (M5C.17):** o elemento guarda espécie, altura, copa e semente. Como aparece em cada vista:
  - **Planta:** copa ondulada em lobos, tronco e traços.
  - **3D de trabalho:** prisma de tronco e elipsoide de copa.
  - **Render realista:** árvores do ez-tree. Cada forma (predefinição e semente) cresce uma vez por render e é desenhada em instâncias. Cada cópia gira pelo ângulo de ouro e estica para a altura e a copa, sem passar de 40 % mais larga ou 30 % mais estreita que a forma.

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
