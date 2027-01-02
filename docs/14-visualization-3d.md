# 14 - Visualização 3D avançada e render arquitetônico (M7)

Documento do marco M7 (pedido do autor em 2026-12-24). Decisões nas [ADR-060](decisions.md) (arquitetura) e [ADR-061](decisions.md) (biblioteca de ativos). Subentregas e estado em [12](12-implementation-plan.md) seção M7. Complementa [05](05-geometry-and-rendering.md) (pipeline do modelo à tela) e [08](08-ux-ui.md) (controles e atalhos).

## 1. Diagnóstico da implementação existente [DECIDIDO, auditoria de 2026-12-24]

### O que existe e funciona (preservar)
- **Pipeline derivado correto** (regras 1 e 3): `views` deriva `Solid[]` do modelo (`deriveSolids`), e o 3D só desenha. Planta, cortes, quantitativos e 3D vêm do mesmo modelo; editar uma parede atualiza o 3D sem lógica duplicada.
- **Vista 3D de trabalho** (`render3d/src/webgl/`): `WebGLRenderer` desenhando só quando algo muda; estilos técnicos (cinza, maquetes, arame, sombreado), arestas de feição, plano de corte com tampa por estêncil, seleção por raio, cubo de vistas, perspectiva e ortográfica, sol pela posição solar real (data, hora, latitude, norte).
- **Render realista** (`realistic/`, ADR-059): céu físico, PMREM, sombra suave, GTAO, bloom, texturas PBR procedurais, grama (as árvores ez-tree saíram na ADR-065). Bom resultado, mas é uma foto: roda uma vez, fora da tela.
- **Fotorrealista** (path tracing, WebGPU).

### Por que o 3D parece pobre
1. **O estilo "realista" do viewport não é o render realista.** É `MeshStandardMaterial` com `RoomEnvironment`, cor chapada, sem textura, sem céu, sem AO, sem névoa. A qualidade só aparece na foto.
2. **Vegetação no viewport é tronco e elipsoide**; árvores reais só no render.
3. **Acabamentos não chegam ao material**: o piso de porcelanato e o espinha de peixe viram uma cor só (o `Solid` só carrega `color`).
4. **Uma malha por sólido**: centenas de draw calls; a cena é refeita inteira a cada edição.

### Limites de navegação
- Só `OrbitControls` (girar, deslocar, zoom no cursor). Sem caminhar, sem primeira pessoa, sem teclado, sem controle de velocidade ou altura.
- A câmera atravessa paredes e lajes.
- Predefinições do cubo de vistas saltam sem transição.

### Limites de ambiente
- Hora do sol só de 6 h a 18 h na interface (o esquema aceita 0 a 24); sem noite, sem clima, sem vento, sem luz artificial.

### Integração 2D/3D/propriedades
- Boa: seleção única entre planta e 3D (M5C.3), propriedades de qualquer lado, edição reflete no 3D.
- Falta: acabamento (piso, parede) como material no 3D; ativos externos (paisagismo, mobiliário urbano) como elementos do modelo.

### Dá para chegar perto de Lumion, Twinmotion, SketchUp?
- **SketchUp (navegação e leitura do modelo): sim**, com orbitar, caminhar com colisão e transições.
- **Lumion e Twinmotion: em parte.** Eles usam motores nativos (DirectX/Vulkan), iluminação global em tempo real, bibliotecas de dezenas de GB e equipes grandes. No Electron, com three.js e WebGPU, dá para ter: céu físico e iluminação por imagem, sombras suaves, AO em tela, névoa, chuva, vento na vegetação, noite com luzes artificiais e acumulação de quadros para antisserrilhado e sombra macia. **Não dá** (sem prometer): iluminação global dinâmica completa, reflexos traçados em tempo real, folhagem com milhões de folhas a 60 quadros por segundo em GPU integrada. A iluminação global física fica no path tracing (fotorrealista), que é offline.
- Conclusão: **manter** a arquitetura e evoluir; nada precisa ser descartado.

## 2. Arquitetura [DECIDIDO na ADR-060]

```
core (modelo)  ──deriveSolids──▶  Solid[] (views)  ──┬──▶ A. Viewport de trabalho (WebGL)      estilos técnicos, corte, edição
                                                     │
vegetação, ativos ──placements──▶ instâncias ────────┼──▶ A. Viewport ao vivo (WebGPU/WebGL2)  estilo realista, navegação, clima
                                                     │
ambiente (hora, mês, clima, vento) ─────────────────┴──▶ B. Render arquitetônico              predefinições Draft..Ultra, path tracing
```

- **Sem React Three Fiber, Drei nem postprocessing (pmndrs).** A cena é derivada do modelo, não estado React; o renderer imperativo é testado e pequeno; o `postprocessing` só funciona em WebGL e conflita com o pipeline TSL do `WebGPURenderer`; os ajudantes que a Drei daria (céu, controles, instâncias) já estão nos addons do three.js. Nenhuma dependência nova para o motor.
- **Dois sistemas independentes e integrados**, no pacote `render3d`:
  - **A. Visualização em tempo real**: o viewport de trabalho (WebGL, estilos técnicos) e o **viewport ao vivo** (`render3d/src/live/`, estilo realista). O ao vivo reaproveita o conteúdo do render realista (materiais, céu, árvores, grama) num laço de quadros que só roda enquanto há movimento ou animação.
  - **B. Render arquitetônico** (`render3d/src/realistic/`): o mesmo conteúdo em alta resolução, com acumulação de quadros, e o path tracing como nível máximo.
- **Partes puras e testáveis** separadas da GPU:
  - `navigation/`: mundo de colisão, caminhada, transições de câmera e teclado da órbita, em milímetros com Z para cima, iguais para os dois motores;
  - `environment/`: hora, sol, clima e vento → parâmetros de luz, céu, névoa e chuva;
  - `realistic/render-presets.ts`, `realistic/material-library.ts`, `assets/asset-registry.ts`.
- **Desktop**: o estilo "Realista" troca o canvas de trabalho pelo canvas ao vivo; corte e estilos técnicos continuam no de trabalho.

## 3. Navegação (prioridade) [DECIDIDO]

| Modo | Mouse | Teclado |
|---|---|---|
| Orbitar (padrão) | esquerdo gira, meio ou direito desloca, roda aproxima no cursor, duplo clique do meio enquadra | setas ou WASD deslocam e giram, + e − aproximam |
| Caminhar | arrastar com o esquerdo olha em volta (sem captura do ponteiro: a permissão é negada no Electron), roda muda a velocidade | WASD ou setas andam, Shift corre (×3), Q e E descem e sobem, Esc volta a orbitar |
| Voo livre (dentro de Caminhar) | igual | igual, sem gravidade nem colisão |

- **Entrar em Caminhar**: o olho vai para o ponto que a órbita mirava, sobre o piso mais próximo + altura do olho (1,60 m), olhando na direção horizontal em que já estava.
- **Colisão** (`collision-world.ts`): os triângulos dos sólidos são separados em **piso** (normal para cima, nz > 0,5) e **obstáculo** (quase verticais) e guardados numa grade de 1 m em planta. Andar é testar o raio do deslocamento (Möller–Trumbore) em três alturas (joelho, peito, cabeça) contra os obstáculos da grade; se bate, a câmera **desliza** ao longo da parede (projeta o passo na direção tangente). Folhas de porta não contam, então se passa pelos vãos. A gravidade põe o olho sobre o piso mais alto abaixo dele, subindo degraus de até 35 cm (escadas e rampas funcionam).
- **Velocidade**: 1,4 m/s caminhando; roda do mouse multiplica de 0,25× a 8×. **Altura do olho** ajustável (1,0 a 2,0 m).
- **Transições** (`camera-tween.ts`): cubo de vistas, enquadrar e vistas salvas interpolam olho e alvo em 600 ms com suavização (ease in-out); um clique durante a transição a interrompe.
- O canvas recebe foco (tabIndex) e consome as teclas de navegação, para não disparar atalhos do desenho.

## 4. Qualidade visual e ambiente [DECIDIDO]

- **Luz natural**: sol direcional pela posição solar real; céu físico (Rayleigh, Mie) que também ilumina por PMREM; exposição ajustável.
- **Sombras** dinâmicas com mapa ajustado ao modelo; **AO** em tela (GTAO) no nível alto; névoa de distância.
- **Dia e noite** (`environment/`): hora de 0 a 24 h e mês. O sol esquenta e enfraquece perto do horizonte. Depois do pôr do sol, o céu físico (que só modela luz do sol espalhada) fica quase preto; por isso o céu ganha um **brilho próprio** (`night-sky.ts`), azul-escuro e mais claro no horizonte, mais forte na **hora azul** (sol cerca de 2° abaixo do horizonte), que ilumina o modelo por inteiro através do mapa de ambiente. À noite: luz da lua fraca e fria do lado oposto, exposição maior (o olho se adapta), névoa da cor do horizonte e **luz artificial**: as luminárias do modelo (dispositivos do sistema "lighting") viram luzes pontuais (as 12 mais próximas da câmera) e o vidro das janelas brilha quente.
- **Clima**: limpo, parcialmente nublado, nublado, neblina e chuva. Cada um muda a cena de verdade:
  - nuvens do céu (cobertura e densidade);
  - intensidade e dureza da sombra do sol (nublado: sol fraco, luz quase toda do céu);
  - névoa (neblina fecha para dezenas de metros);
  - chuva: gotas instanciadas em volta da câmera e superfícies molhadas (mais escuras e menos rugosas, então refletem o céu).
- **Vento** de 0 a 1: balanço da copa das árvores e da grama no shader (deslocamento pelo tempo com fase por instância), mais forte no topo.
- **Transições suaves**: mudar hora, clima ou vento interpola os parâmetros em cerca de 1,2 s; o PMREM do céu é refeito no máximo a cada 250 ms durante a transição.
- **Profundidade de campo**: só no render (B), quando pedido; no viewport atrapalha a navegação. PENDENTE.

## 5. Materiais [DECIDIDO; implementado em 2026-12-24 e completado pelo M8 em 2026-12-25]

- **Biblioteca** (`realistic/material-library.ts`): o acabamento do ambiente (`finish-materials.ts`) passa ao `Solid` (`finish`: padrão, brilho e relevo) e vira uma receita PBR **derivada dos dados do acabamento**, sem tabela por nome. Assim, um acabamento novo no catálogo já ganha material:
  - peças (porcelanato, cerâmica) do tamanho da peça, com junta de 3 mm rebaixada e esmalte quase uniforme; cada textura cobre um número inteiro de peças (cerca de 1,2 m), então a junta repete sem emenda;
  - espinha de peixe como réguas da largura e do comprimento do acabamento, com juntas desencontradas (o zigue-zague em si não é desenhado: limite da máscara de juntas);
  - brilho (`sheen`): fosco (pintura), acetinado (madeira, cimento queimado), brilhante (esmaltado; reflete céu e ambiente, sem virar espelho);
  - relevo (`relief`): textura sentida na pintura texturizada.
- **Mapas**: cor, rugosidade e normal procedurais de 256 px (seção do [05](05-geometry-and-rendering.md)), escala real em metros. Os pixels de cada receita saem **uma vez por sessão** (cache), porque o viewport refaz os materiais a cada corte ou troca de qualidade.
- **Chuva e noite** mudam os materiais: molhado escurece e fica brilhante; à noite o vidro brilha quente, aceso por dentro.
- **Materiais da biblioteca (M8)**: os 147 materiais da seção 6 entram nos mesmos campos de acabamento. Com mapas, o material usa cor, normal e ORM do arquivo (rugosidade e metal pelo mapa quando ele os tem); sem mapa, a receita procedural acima. Escala real pelo tamanho do catálogo (metros por cópia da textura). Vidros e espelho usam transmissão e reflexo físicos.
- **Pendente**: resolução de textura por nível de qualidade (procedurais em 256 px fixos; da biblioteca, a resolução do arquivo).
- **Deslocamento (displacement)**: inviável sem tesselação na GPU nem malhas densas; o relevo sai do mapa de normal. Limite.

## 6. Biblioteca de conteúdo [DECIDIDO nas ADR-062 e ADR-063; implementado em 2026-12-25 (M8)]

A ADR-061 previa um registro dentro do `render3d` e um elemento `site-asset`. O M8 fez a biblioteca como **dados**: um pacote só de catálogo e arquivos, e um elemento do modelo que aponta para uma entrada dele.

### 6.1 Inventário (catálogo de 2026-12-25; atualizado em 2026-12-27: 164 entradas, 150 materiais e 14 modelos, 53,9 MiB)

| Tipo | Quantidade | Fontes e licença | Tamanho |
|---|---|---|---|
| Materiais PBR | 147 em 14 categorias: madeira 10, piso de madeira 12, concreto 7, cimento queimado 6, pedra 9, mármore 8, granito 7, porcelanato 10, cerâmica 11, metal 10, vidro 7 (com espelho), pintura 14, tecido 15, outros acabamentos 21 | 103 ambientCG e 37 Poly Haven (CC0); 7 próprios (vidros, espelho); 6 cores de pintura reaproveitam a textura de uma pintura CC0 | 30,6 MiB |
| Modelos 3D | 121 modelos, 263 variantes: árvores 9, palmeiras 3, plantas 10, arbustos 5, flores 7, gramados 5, mobiliário 32, iluminação 12, decoração 16, paisagismo 13, urbanos 9 | 113 Poly Haven (CC0); 8 gerados pelo pipeline (próprios): coqueiro, palmeira-imperial, areca, monstera, dois filodendros, cerca viva, buxinho | 91,2 MiB |
| Vegetação (ADR-065, 2026-12-25) | 1 modelo, 3 variantes: coqueiro jovem, alto e touceira; as 40 plantas do Poly Haven, os geradores antigos e as 7 espécies do ez-tree saíram | própria (imagens do autor) | 1,6 MiB |
| Vegetação em cartões (ADR-066, 2026-12-26) | saiu em 2026-12-27 (ADR-067) | — | — |
| Vegetação própria (ADR-067, 2026-12-27) | 14 modelos, 42 variantes: palmeiras 4 (coqueiro, *Beccariophoenix*, areca-bambu, licuala), árvores 5 (fícus, tipuana, oliveira, carvalho, pândano), arbustos 2 (dracena-vermelha, buxinho), plantas 3 (bananeira, bromélia guzmânia, orelha-de-cordeiro) | própria: imagens do autor geradas no Gemini (`tooling/content/inputs/`); VERIFICAR os termos do Gemini | cerca de 24 MB |
| Plantas do Blender (ADR-087, 2027-01-02) | 3 modelos, 3 níveis cada: coqueiro alto, árvore tropical, bananeira alta. Método das próximas plantas ([05](05-geometry-and-rendering.md)) | própria; folhas da árvore do LeafSet022 (ambientCG, CC0) e casca do coqueiro do palm_tree_bark (Poly Haven, CC0) | 2,7 MB |
| Modelos do Poly Haven (M8) | saíram em 2026-12-27 (ADR-067): mobiliário, iluminação, decoração, paisagismo e urbanos | — | — |
| Forrações do terreno (ADR-066) | 3 materiais `ground-cover`: grama-bermuda, grama alta, musgo | assados dos escaneamentos CC0 do Poly Haven | 1,1 MiB |

**Vegetação (até 2026-12-24; hoje vale a linha da ADR-067 acima):** 39 modelos e 7 espécies, todos com geometria real (tronco, galhos, folhas ou folíolos com recorte por alfa), materiais PBR e vento na GPU. Nenhuma árvore é imagem. O Poly Haven não tem palmeiras, monsteras nem filodendros: o pipeline os gera (tronco com anéis em textura própria, frondes com raque e folíolos, folhas recortadas com nervuras), com três tamanhos por espécie.

**Mapas:** 141 materiais com mapa normal, 140 com ORM (oclusão no canal vermelho, rugosidade no verde, metal no azul, como o glTF) e 140 com altura. Cor e normal até 1024 px; ORM e altura em 512 px (relevo fino: normal em 512).

**Total embutido:** 121,8 MiB (miniaturas incluídas, 247 de 275 entradas; as 28 sem miniatura são as geradas, que mostram cor ou a prévia 3D).

### 6.2 Arquitetura

- `packages/content`: `catalog.json` (validado por Zod ao carregar), `search.ts` (prefixo de palavra, sem acento, por nome nos três idiomas e etiquetas) e os arquivos em `public/content/` (`models/`, `materials/<id>/`, `thumbs/`), servidos pelo protocolo `app://` do próprio app.
- `tooling/content` (só na máquina do desenvolvedor): fontes curadas em `sources/`, download com lock de MD5, processamento e o catálogo. `pnpm content all` refaz tudo do cache (cerca de 5 min) e sai igual byte a byte.
- `core`: elemento `library-object` (modelo do catálogo ou anexo GLB do projeto, variante, posição, rotação, espelho, escala, elevação, semente); campos de acabamento aceitam ids do catálogo e `asset:<id>` (materiais do projeto); ambiente ganha `ceilingMaterial`.
- `views`: planta pelo contorno real de cada variante (copa com raios para vegetação, preenchimento para objetos, traço fino acima do plano de corte), sólido de volume simples para o 3D de trabalho, e `libraryPlacements` (o que os motores realistas desenham, por nível e fase). Luminárias da biblioteca entram como luzes à noite.
- `render3d`: `library/model-instances.ts` (puro: transformações, variação, nível de detalhe), `library/gpu/` (arquivos, conjunto de instâncias, materiais da biblioteca, prévia) e `library/project-materials.ts` (materiais importados).
- Editor: ferramenta Biblioteca, aba Biblioteca na barra lateral (seção, categoria, pesquisa, favoritos, grade de miniaturas, ficha e prévia 3D), campos de propriedades e importação.

### 6.3 Desenho em tempo real

- **Instâncias:** um `InstancedMesh` por modelo, variante, nível de detalhe e material; cem palmeiras iguais são poucas chamadas de desenho.
- **Nível de detalhe:** cada variante tem três níveis no arquivo (o orçamento de triângulos da categoria, depois 1/4 e 1/16). O nível sai da altura da cópia dividida pela distância à câmera: perto de 10% ou mais, o nível 0; até 3%, o nível 1; abaixo, o 2. Na qualidade baixa os degraus chegam antes. Recalcula quando o olho anda 25 cm.
- **Carregamento progressivo:** os modelos carregam do mais perto ao mais longe, três por vez; a cena aparece logo e se completa.
- **Memória:** cada arquivo é lido uma vez por sessão; até 24 modelos sem uso ficam guardados (os mais antigos saem primeiro) e as texturas são partilhadas.
- **Variação da vegetação:** a semente de cada planta escolhe a escala (85% a 115%), um giro extra pelo ângulo de ouro e um tom levemente diferente; a ferramenta espalha várias plantas num clique (espiral de girassol afrouxada pela semente), cada uma com variante e semente próprias.
- **Vento:** folhagem e copas balançam na GPU (`swaying`), mais forte nas pontas; o clima do M7 muda a força.

### 6.4 Importação (ADR-063)

- **GLB:** leitor próprio num worker (contêiner, schema, limites, sem `uri` externa, sem extensões que pedem WebAssembly); vira anexo do projeto e um `library-object`; desenhado pelo mesmo motor (instâncias e vento não se aplicam a ele).
- **Material:** imagem PNG ou JPEG como mapa de cor, com cor média para a planta; aparece nas listas de acabamento ao lado da biblioteca. O modelo já guarda mapa normal, de rugosidade e tamanho; a interface para escolhê-los fica para depois.

## 7. Render arquitetônico (B) [DECIDIDO; implementado em 2026-12-24]

| Predefinição | Saída | Sombra | Quadros acumulados | Tempo medido* |
|---|---|---|---|---|
| Rascunho (Draft) | 1200 × 900, superamostrado 2× | 2048 px | 1 | 5,7 s |
| Padrão (Standard) | 1600 × 1200 | 4096 px | 8 | 7,2 s |
| Alto (High) | 2400 × 1800 | 4096 px | 16 | 10,8 s |
| Ultra | 3200 × 2400 | 8192 px (4096 no WebGL 2) | 32 | não medido |
| Fotorrealista | 1200 × 900 | traçado | 96 amostras | luz física (WebGPU) |

\* Projeto modelo, Intel Iris Xe (GPU integrada), WebGPU, contando a preparação da cena. Todas as predefinições usam oclusão de ambiente (GTAO) e bloom.

- **Acumulação**: cada quadro desloca a câmera menos de um pixel (sequência de Halton, antisserrilhado real) e sorteia a direção do sol dentro do disco solar de 0,6° (sombra macia, com penumbra mais larga longe do objeto). A média dos quadros sai em PNG. Não é filtro: é amostragem.
- Hora, clima, vento e exposição são os da vista; as luminárias do modelo acendem à noite (até 24 luzes, as mais próximas da câmera).

## 8. Desempenho [DECIDIDO; implementado em 2026-12-24]

- **Laço sob demanda**: o viewport ao vivo só desenha quando a câmera se move, o ambiente está em transição, chove ou venta.
- **Menos draw calls**: sólidos unidos por material, com mapa triângulo → elemento para a seleção.
- **Shaders compilados antes** (`compileAsync`): a cena só aparece compilada, e as árvores só entram na cena depois de compiladas. Sem isso, a compilação síncrona de cada pipeline (céu com nuvens, GTAO, bloom, grama) travava a janela por dezenas de segundos numa GPU integrada no Windows. Medido no projeto modelo (Iris Xe): a janela continua respondendo durante a troca para Realista (pior atraso de cerca de 0,4 s); a vista fica pronta em cerca de 4 s.
- **Carregamento progressivo**: sólidos primeiro, árvores depois (crescidas uma de cada vez, com pausa entre elas).
- **Níveis de qualidade** baixo, médio, alto e automático:
  - baixo: sombra de 1024 px, sem grama nem pós-processamento;
  - médio: sombra de 2048 px, grama, sem pós-processamento;
  - alto: sombra de 4096 px, grama densa, GTAO e bloom.
  - O automático escolhe alto numa GPU dedicada com WebGPU, médio numa GPU integrada (pelo nome do adaptador) ou no WebGL 2, baixo em GPU pequena.
- **Resolução dinâmica**: com a câmera em movimento, três quadros acima de 33 ms baixam a escala de pixels em 15 %, até 0,5; uma sequência de quadros rápidos sobe de novo; parada, a imagem sai na escala cheia.
- **Memória da GPU**: geometrias, texturas e materiais descartados ao refazer a cena; formas de árvore e pixels de textura em cache.
- **Falha da GPU**: `onDeviceLost` ou falha ao iniciar avisa o app, que volta ao viewport de trabalho e registra no log local.
- **Sem carregar o que não se usa**: modelos da biblioteca carregados sob demanda (o ez-tree saiu na ADR-065).

## 9. Critérios de aceite

- Caminhar pelo projeto modelo sem atravessar paredes, subindo a escada, passando pelas portas; voltar a orbitar com Esc.
- Cubo de vistas e vistas salvas com transição; teclado funcionando na órbita.
- Estilo Realista no viewport com céu, sombras, texturas de acabamento e árvores reais, navegável.
- Hora de 0 a 24 h com noite iluminada pelas luminárias; clima e vento mudando a cena.
- Render nas quatro predefinições, com o tempo de cada uma registrado.
- Ativos do paisagismo colocados pela ferramenta, com propriedades, em planta e no 3D.
- Nenhum erro de console ou de WebGL no e2e; testes unitários das partes puras; `verify:pr` verde.

## 10. Testes

- Unitários: colisão (bloqueio, deslizamento, piso, degrau), caminhada (teclas, velocidade, voo livre), transição (início, fim, suavização), ambiente (dia, crepúsculo, noite, clima), predefinições, biblioteca de materiais.
- M8: catálogo (schema, arquivos existentes e tamanhos conferidos, licenças, nomes nos três idiomas, pesquisa), elemento `library-object` (validação, comandos, reflexo, desfazer), planta e sólidos, posições por nível e fase, instâncias (semente, variação, nível de detalhe, espelho), materiais do projeto, leitor GLB (contêiner, limites, `uri` externa, extensões, contorno), ferramenta Biblioteca (um e dois cliques, montagem, espalhar), painel (filtros, favoritos, ficha), importação e cenas de demonstração.
- e2e: abrir o 3D, alternar Caminhar, mover com teclado, voltar; trocar para Realista; mudar hora e clima; sem erro no console.
- Capturas do app (fora do CI, a GPU não roda lá) comparadas pelo autor no PR.

## 11. Limites conhecidos

- Sem iluminação global dinâmica no viewport (só no path tracing).
- Reflexos pelo mapa de ambiente (céu), não traçados: o espelho não reflete o interior.
- Não há deslocamento real de superfície (mapa de normal no lugar).
- O viewport ao vivo é só em perspectiva; a axonométrica fica no viewport de trabalho.
- Ao vivo não há tampa de corte (a seção mostra o miolo oco); o corte com tampa fica no viewport de trabalho.
- A primeira troca para Realista compila os shaders (alguns segundos numa GPU integrada); as seguintes reaproveitam o cache do driver.
- Céu noturno com brilho próprio (azul, mais claro no horizonte, mais forte na hora azul), sem estrelas nem lua desenhada.
- Luz externa: postes e balizadores da biblioteca acendem à noite; a luz de cada um é um ponto, sem fotometria real.
- Texturas procedurais de 256 px fixos; espinha de peixe desenhada como réguas desencontradas.
- GPU fora do CI: as partes de GPU são verificadas por captura manual (doc 13, relatório do bloco).
- Mapas de altura vão no pacote, mas não deslocam a superfície; o relevo vem do mapa de normal.
- Estilos de trabalho (sombreado, arestas) mostram os modelos da biblioteca como volume simples; o modelo real só no realista e no render.
- Materiais importados: só o mapa de cor pela interface. GLB importado: sem instâncias, sem vento e sem nível de detalhe.
- Sem Sketchfab e BlenderKit embutidos (licenças); sem pessoas e carros.

## 12. Próximos passos

Ver estado no [12](12-implementation-plan.md), seções M7 e M8. Pendentes: resolução de textura por qualidade; mapas normal e de rugosidade do material importado pela interface; malha real do GLB no 3D de trabalho; miniaturas renderizadas para as 28 entradas geradas. Depois do M8: pessoas e carros, água, reflexos em tela (SSR), HDRI de cidade, vídeo de percurso.

## 13. Maquete de papel fiel à referência (M10) [DECIDIDO o objetivo; IMPLEMENTADO no M10 bloco 2, ADR-070]

Referência do autor (2026-12-29): `Gemini_Generated_Image_09bd70fdab265a92` (864 × 1152). A imagem não está no repositório. Objetivo dele: "tente se aproximar ao máximo dessa imagem", com "terreno com curvas de nível e isopor realista" e materiais "como se fosse uma maquete física mesmo".

### 13.1 O que a referência mostra

| Parte | Observação |
|---|---|
| Fachada | grelha de papel-cartão branco, levemente quente, com faixas de nervuras verticais finas sob as lajes; quinas vivas, espessura do cartão visível |
| Esquadrias e interior | balsa clara, com veio fino; montantes atrás da grelha; escada, divisórias e pilares em balsa |
| Vidro | acrílico fino e transparente, quase sem cor, com reflexo discreto e linhas verticais |
| Cobertura | laje branca com platibanda e uma caixa de balsa |
| Base do edifício | placa branca lisa que nivela o terreno |
| Terreno | placas de isopor empilhadas, uma por curva, com degraus de borda reta e contorno ondulado; grão de pérolas visível; lateral espessa com as juntas das placas |
| Luz | uma fonte principal suave, do alto; sombra macia do edifício sobre o terreno, à esquerda; interior mais quente que o exterior |
| Fundo | preto liso, chão quase preto, sem horizonte |
| Câmera | vista de cima, lente longa, verticais quase retas, base inteira no quadro |

Cores médias medidas na imagem (já com a luz, então servem para comparar o resultado, não como cor do material): fundo `#060606`; chão `#0c0d0c`; isopor iluminado `#e2e2e1`; lateral do isopor na sombra `#5d5c5e`; base do edifício `#e6e4df`; caixa de balsa `#a38a6f`.

### 13.2 Terreno em placas
O terreno do modelo é uma malha de triângulos (TIN). Para virar uma pilha de placas:
1. Para cada cota de curva `h`, recortar cada triângulo pelo plano horizontal `z = h` e guardar a parte mais alta. É o mesmo cruzamento já usado para desenhar as curvas (`contours.ts`).
2. Unir essas partes vistas de cima (polygon-clipping, já no projeto). O resultado é a região onde o terreno passa de `h`: o formato da placa.
3. Suavizar o contorno, para a curva ficar ondulada e não quebrada nos triângulos; as bordas do lote continuam retas. A suavização não pode cruzar a placa de baixo.
4. Extrudar a placa para baixo com a espessura do intervalo das curvas (`interval` do terreno). As placas empilhadas formam os degraus.
5. Somar placas inteiras embaixo, para a base espessa, e recortar o contorno do edifício com uma folga, para a placa de base.

É uma derivação só para as maquetes: o modelo, a planta e os cortes não mudam (regras 1 e 3). Um terreno plano dá uma placa única, e intervalos pequenos demais têm limite de placas.

### 13.3 Materiais
- **Papel-cartão:** branco quente, fosco, grão fino e poeira de sombra nas quinas. A nervura vai nas faixas entre janelas, como relevo na textura.
- **Balsa:** veio fino ao longo da peça, com variação de tom entre peças. Usada em esquadrias, portas, escadas, móveis e divisórias internas.
- **Acrílico:** transparente, reflexo leve, borda um pouco mais clara.
- **Isopor:** pérolas de 2 a 5 mm na escala da maquete, em relevo e em leve variação de brilho; lateral com o corte e a junta entre placas.
- Texturas procedurais próprias, sem ativo externo. O tamanho do grão segue a **escala da maquete** (1:100 [PROPOSTO]): uma pérola de 3 mm equivale a 300 mm no modelo.
- Os materiais pintados no projeto não aparecem na maquete.

### 13.4 Luz, câmera e motor
- Uma luz grande e macia no alto, à direita, e um preenchimento fraco do lado oposto; oclusão de ambiente nos cantos; o interior recebe um tom quente leve.
- Fundo e chão pretos, sem céu nem grama. O sol da vista não muda esta luz.
- Botão "Câmera de maquete": lente longa, vista de cima, base inteira no quadro [PROPOSTO].
- Motor: o viewport ao vivo (seção 2), que já tem sombra suave, relevo e oclusão. O de trabalho não tem textura nem oclusão; fica como reserva e para o plano de corte.

### 13.5 Limites e aceite
- **O estilo muda materiais, luz e terreno, não a arquitetura.** A grelha da fachada da imagem só aparece em um projeto que a tenha; daí a cena de validação (M10.17).
- Sem iluminação global ao vivo (seção 11): a luz rebatida dentro do edifício é aproximada. O render em alta usa a mesma cena com mais amostras.
- Aceite: captura e referência lado a lado, conferindo degraus e grão do isopor, juntas da base, balsa distinta do cartão, vidro transparente, sombra macia e fundo preto. O autor aprova. Órbita acima de 30 fps no nível automático.

### 13.6 Próximos estilos [ABERTO]
O autor pode enviar outras imagens, para outros estilos de 3D (as primeiras estão na seção 14). Cada uma ganha aqui uma ficha como a 13.1 e um item no M10. Nada é implementado antes disso.

**Como ficou (2026-12-29):**
- Pérola do isopor de 200 mm no modelo (2 mm na maquete), no limite de baixo da faixa: com 300 mm o grão parecia pedrisco.
- A nervura vai em toda peça de estrutura deitada (vigas e faixas). As divisórias internas ficam em papel, porque o modelo não as distingue das outras paredes.
- O fundo não tem brilho, para não desenhar um horizonte. As plantas viram árvores de bolinhas de papel.
- Em axonométrica ou com plano de corte vale o motor de trabalho, com a paleta simples. O render em alta e o fotorrealista usam a cena realista, não a maquete.
- Órbita da cena de validação: 54 fps (mediana de 16,7 ms) no computador do autor.

## 14. Estilo Branco (M10.19) [DECIDIDO o estilo; IMPLEMENTADO no M10 bloco 2, ADR-071]

Pedido do autor em 2026-12-29: "um outro estilo de render com tons bem brancos igual essas imagens de referência". Ele mandou duas imagens, que não estão no repositório, e decidiu no mesmo dia: **um estilo só, baseado na isométrica** (a axonometria ilustrada de um pavimento). A outra, uma maquete branca fotografada, deixa de ser alvo.

### 14.1 O que a referência mostra

| Aspecto | Observação |
|---|---|
| Vista | axonométrica, sem cobertura |
| Volumes | um tom por direção de face; topo das paredes quase branco |
| Acento | muros externos em creme esverdeado; faixa verde-escura na base |
| Linhas | finas, cinza-claras |
| Sombra | chapada, cinza, borda nítida |
| Fundo | branco |
| Vegetação e figuras | silhuetas oliva; carros brancos; pessoa em oliva escuro |

Cores médias medidas (já com a luz, para comparar o resultado): fundo `#fefefe`; parede na luz `#f2f3ed`; parede na sombra `#c6c7c2`; muro externo `#e6e7d9` na luz e `#b9b9b1` na sombra; piso `#eceee6`; sombra no piso `#c6c7c0`; vegetação `#a9a997`.

### 14.2 Como implementar
- **Motor:** o viewport de trabalho, que já tem arestas, um tom por face e sombra. A aparência é a mesma na axonométrica e na perspectiva; escolher o estilo não muda a projeção da vista.
- **Paleta `WHITE`** em `style-palettes.ts`: paredes, lajes, forro e móveis em branco; piso um pouco mais escuro; esquadrias em cinza-claro; vidro translúcido; terreno em creme; vegetação em oliva acinzentado. As cores dos acabamentos não entram (`finishes: false`).
- **Faces e linhas:** um tom por direção de face como no Padrão, com faixa mais clara; arestas finas em cinza-claro; sombra chapada do sol da vista; juntas de piso em linha muito clara.
- **Muros externos e base:** creme esverdeado nas paredes externas e faixa verde-escura na borda da laje ou do terreno [PROPOSTO].
- **Vegetação:** os cartões de folha da biblioteca com cor única e recorte pelo alfa, sem textura nem luz de folha. No viewport de trabalho a planta é hoje um volume simples; passa a usar esses cartões neste estilo.
- **Plano de corte:** a tampa ganha cor por estilo; no Branco, cinza-claro.
- **Contraste:** brancos vizinhos precisam continuar legíveis. Conferir na captura que topo, luz e sombra de uma parede têm três tons distintos e que a seleção (M10.5) aparece.

### 14.3 Limites
- A biblioteca não tem pessoas nem carros (seção 11); as figuras da referência ficam para quando ela tiver.
- Cobogó, armários e esquadrias aparecem se estiverem modelados; o estilo não os cria.

**Como ficou (2026-12-29):**
- O creme só nos muros externos ficou fora: o modelo não diz qual parede é externa.
- Pessoas em silhueta branca; as plantas usam as figuras do M10.26 em oliva.

## 15. Pavimento isolado (M10.20) [DECIDIDO o recurso; IMPLEMENTADO no M10 bloco 1, ADR-071]

Pedido do autor em 2026-12-29: "uma visão isométrica de um pavimento tipo isolado, sem ter todos os outros".

- **Escolha:** a vista tem um modo de pavimentos: Juntos, Explodidos ou Isolado. Isolado e Explodidos se excluem.
- **O que aparece:** os elementos do nível escolhido, uma vez só, com as paredes na altura inteira [DECIDIDO], com a laje de piso, móveis, plantas e luminárias dele. Num nível repetido, os elementos vêm da origem da série.
- **O que some:** os outros níveis, o terreno (se for de outro nível), os forros e o material de forro dos ambientes. Escadas e elevadores que atravessam níveis são limitados ao pé-direito do pavimento por planos de recorte (ADR-057), sem alterar a geometria.
- **Câmera:** isométrica quer dizer projeção paralela com os três eixos igualmente inclinados. A câmera fica na diagonal da planta, 35,3° acima do horizonte. A vista "Isométrica" do cubo hoje usa 32,5° (`presetDirection`); passa ao ângulo exato, e o enquadramento considera só o pavimento.
- **Altura:** o pavimento fica na cota real, então cortes, sol e seleção continuam valendo. A sombra cai num chão logo abaixo da laje.
- **Edição:** o pavimento isolado já está "dentro do bloco" (M10.10): um clique seleciona o elemento, e pintar ou mover muda toda a série.
- **Guardar e exportar:** Câmera salva a vista com o pavimento; a imagem sai pela foto da vista (PNG). Vista 3D em prancha ainda não existe e fica fora deste item.

## 16. Padrão cinza refinado (M10.21) [DECIDIDO o resultado; IMPLEMENTADO no M10 bloco 1, ADR-072]

Pedido do autor em 2026-12-29, com duas imagens (fora do repositório): "tem um contorno externo mais forte e internamente as linhas são bem finas e cinzas e suaves [...] quero que modifique o default cinza pra ser exatamente assim". Substitui a aparência do Padrão definida no M5C.5.

### 16.1 O que as referências mostram

| Aspecto | Observação | Medida na imagem |
|---|---|---|
| Contorno externo | uma linha quase preta, contínua, só onde o edifício encontra o fundo; inclui a base | cerca de 2 px, `#2b2b2b` a `#3a3a3a` no centro |
| Linhas internas | muito finas, cinza, pouco mais escuras que a face | cerca de 1 px, `#848484` a `#9e9e9e`, sobre faces de `#a0a0a0` a `#b5b5b5` |
| Cobertura | a face mais clara, lisa | `#dedadb` e `#dfddd9` |
| Fachadas | cinza médio neutro; a voltada para a luz, mais clara | `#c5c1c1` na luz, `#b3afae` no outro lado |
| Vidro | cinza mais escuro, translúcido, deixa ver o interior | `#808080` a `#8c8c8c` |
| Sombra no chão | cinza-clara, chapada, borda nítida, sem linha em volta | `#bebcc1` e `#cccacb` |
| Sombra própria | suave, dentro dos vãos e sob as saliências | - |
| Fundo | quase branco | `#fbf8fb` e `#fcfcfc` |

### 16.2 O que muda no código
Hoje o passe de linhas (`edge-shaders.ts`) marca cada pixel como "linha" ou "não linha" e pinta todas com a mesma cor (`#111111`, 95 %). Num edifício visto de longe, as linhas das janelas se juntam em manchas pretas.

- **Três classes de linha**, decididas pelo que o passe já sabe de cada pixel:
  1. **Contorno:** de um lado há modelo e do outro só fundo. Cerca de 2 px, `#2b2b2b`.
  2. **Salto de profundidade interno:** um volume na frente de outro. Hoje sai igual ao contorno; passa a fino e cinza, um pouco mais escuro que a classe 3.
  3. **Quina e troca de material:** cerca de 1 px, cinza suave.
- **Linha interna relativa à face:** em vez de uma cor fixa, escurece a face em cerca de 15 % [HIPÓTESE, calibrar na captura]. Assim a linha é suave tanto na cobertura clara quanto na fachada.
- **Terreno:** o contorno forte vale para o edifício contra o fundo **e contra o terreno**; o limite do terreno leva linha fina. Nas referências não há terreno [PROPOSTO].
- **Suavização:** as linhas de hoje são serrilhadas. Calcular o passe em resolução maior e reduzir, ou medir a cobertura da linha no pixel. A espessura é em pixels da tela, corrigida pela densidade do monitor.
- **De longe:** quando as linhas internas ficam mais próximas que alguns pixels, elas enfraquecem até sumir; o contorno permanece.
- **Tons:** ajustar a paleta `GREY` e as luzes até a cobertura, as duas fachadas e o vidro baterem com a tabela. O vidro passa a escurecer o que está atrás.
- **Sombra:** a do chão com cor e borda da tabela, na direção do sol da vista; dentro dos vãos, oclusão leve para dar profundidade.
- `StyleLook.edges` passa a descrever as três classes. O estilo Branco (seção 14) usa o mesmo passe com valores próprios; as maquetes ficam como estão.

### 16.3 Aceite
- Captura do projeto modelo no mesmo ângulo das referências, lado a lado no PR; o autor aprova.
- Tons médios de cobertura, fachadas, vidro, sombra e fundo a no máximo 6 níveis (de 0 a 255) dos valores da tabela.
- Teste das classes de linha: contorno escuro só na borda com o fundo ou o terreno; nenhuma linha interna mais escura que `#707070`.
- Paredes do mesmo material continuam sem linha no encontro (M5C.4). A seleção (M10.5) e a tampa do corte continuam legíveis.
- Sem perda perceptível na órbita: o tempo de quadro no projeto modelo sobe no máximo 20 % em relação ao atual.

## 17. Estilo Brutalista: 3D, corte e planta (M10.22 a M10.24) [DECIDIDO o estilo; IMPLEMENTADO no M10 bloco 2, ADR-073]

Pedido do autor em 2026-12-29: "crie um novo estilo pra 3d e corte e planta chamado brutalista [...] perceba a cor de fundo e de corte e linhas e todo o estilo. perceba que em corte tem uma perspectiva dentro dos andares cortados". São quatro imagens (fora do repositório): duas axonometrias de edifícios e dois cortes. Parecem gravura em preto sobre papel: **tom feito de linhas, não de cinza chapado**.

### 17.1 O que as referências mostram

| Parte | Observação | Medida na imagem |
|---|---|---|
| Fundo | papel creme com grão muito leve, igual nas quatro | `#f0ece0` (variação de cerca de 5 níveis) |
| Corte | preto cheio e contínuo: laje, parede e solo formam uma peça só, sem linha entre materiais | `#141312` |
| Contorno | preto, mais grosso que o resto, com leve irregularidade nas saliências | cerca de 2 px |
| Linhas internas | pretas e finas em toda quina, esquadria e junta | cerca de 1 px |
| Paredes | hachura de linhas verticais finas e juntas; o lado na sombra tem linhas mais densas | média `#b1aea5` na luz, `#9f9c95` na sombra |
| Tetos | hachura densa; no corte, as linhas correm para o ponto de fuga | média `#96938c` |
| Coberturas | cor do papel, com pontilhado esparso | `#f0ece1` |
| Vidro | quase preto, com montantes claros | - |
| Sombra no chão (3D) | traços pretos grossos e paralelos, borda desfiada; o piso aparece como linhas claras por cima | média `#4c4b47`, traços até `#0b0b0b` |
| Sombra sobre o edifício | cinza-escura, quase chapada | `#4a4945` |
| Sombra no chão (corte) | cinza muito clara, sem traços | `#d4d0c5` |
| Chão (3D) | grade de piso em linha fina, em volta do edifício, que termina no papel | - |
| Chão (corte) | linha preta forte no solo; atrás dela, linhas horizontais que rareiam até o horizonte; uma das imagens tem tracinhos inclinados sob a linha | - |
| Árvores e pessoas | desenho em linha cinza-clara; pessoas em silhueta pequena | média `#c0bdb4` |
| Mobiliário | cor do papel com contorno fino | - |
| Câmera | axonométrica no 3D; perspectiva de um ponto no corte | - |

Nenhuma das quatro é planta. A versão de planta (17.4) é uma proposta minha com as mesmas regras.

### 17.2 No 3D (M10.22)
- Novo estilo `brutalist` no viewport de trabalho, sobre o passe de linhas da seção 16: contorno, linha interna e quina, aqui todas pretas, variando só a espessura.
- **Hachura presa à superfície, não à tela:** as linhas usam as coordenadas da própria face (vertical nas paredes, na direção maior em pisos e tetos). Presas à tela, elas "nadariam" quando a câmera gira.
- **Densidade constante na tela:** quando o edifício se afasta, a hachura troca para um espaçamento maior, com transição suave; sem isso vira mancha ou ondulação (moiré).
- **Tom por luz:** a direção da face e a sombra escolhem entre três densidades: papel, hachura leve, hachura densa.
- **Sombra no chão:** traços paralelos a um eixo da planta, com espessura e ponta variadas por ruído fixo no terreno; a grade do piso aparece em claro por cima. A direção segue o sol da vista.
- **Papel:** cor e grão gerados no app, sem imagem externa. O grão fica fixo na tela.
- **Plano de corte:** tampa `#141312`, sem linha entre materiais. Os acabamentos pintados não aparecem neste estilo.
- **Vegetação:** cartões da biblioteca em linha cinza-clara. Pessoas e carros não existem na biblioteca (seção 11).

### 17.3 No corte, com perspectiva (M10.23)
**A ideia:** o corte é uma folha de vidro colada no plano cortado. O que está cortado fica nela em tamanho real, e o que está atrás é visto em perspectiva, encolhendo para um ponto de fuga. Por isso as lajes continuam em escala e podem ser cotadas, e os andares ganham profundidade.

**A conta:** hoje cada ponto vira (s, z) e a profundidade t atrás do plano. Com o observador a uma distância D à frente do plano e o ponto de fuga em (s₀, z₀), basta encolher em direção a ele:

```
k  = D / (D + t)          no plano cortado t = 0, então k = 1: tamanho real
s' = s₀ + (s − s₀) · k
z' = z₀ + (z − z₀) · k
t' = t · k                mantém retas e planos, e a ordem de quem está na frente
```

Essa transformação leva reta em reta e plano em plano. O cálculo de linhas ocultas que já existe (`section-hidden.ts`) continua valendo sobre os pontos transformados. Dois cuidados: recortar em t = 0 **antes** da conta e ajustar a folga de profundidade (`EPS`), porque t' fica comprimido ao longe.

- **Ponto de fuga:** nas referências, no meio do desenho e baixo: a cerca de 1/5 da altura do edifício (estimado a olho). Assim, os andares altos mostram o teto e o térreo mostra o piso. Padrão: esse ponto, com alça para arrastar na vista. [PROPOSTO]
- **Distância D:** padrão de 1,5 vez a maior dimensão do corte. Menor dá perspectiva mais forte. [HIPÓTESE, calibrar na captura]
- **Profundidade da vista:** a perspectiva pede ver até o fundo do edifício; o padrão neste estilo passa a ser o modelo inteiro.
- **Opção da vista:** Projeção Ortogonal ou Perspectiva, nas Propriedades do corte. Escolher Brutalista num corte liga a perspectiva; dá para desligar, e os outros estilos também podem usá-la. [PROPOSTO]
- **Linhas e corte** são vetoriais, na tela, na prancha e no PDF. **Hachuras, sombras e tons** vêm de uma imagem do motor 3D, com a mesma câmera, por baixo das linhas: refazer sombras em vetor seria um trabalho à parte. [PROPOSTO]
- **Preto contínuo:** as áreas cortadas são unidas antes de pintar, inclusive o terreno na parte do solo.
- **Cotas:** valem no plano cortado. Cota apoiada em algo atrás dele avisa que a medida está em perspectiva.
- **DXF:** sai a versão com linhas e corte, sem a imagem de tons.

### 17.4 Na planta e na elevação (M10.24) [PROPOSTO, sem referência do autor]
- **Planta:** fundo papel; paredes cortadas em `#141312` contínuo; portas, móveis e esquadrias em papel com linha preta fina; textos e cotas em preto. Hachura de piso só em área molhada (M10.3).
- **Planta, área externa:** grade de piso ou curvas de nível em linha fina.
- **Elevação:** ortogonal, com a hachura das paredes, o vidro quase preto e a linha de solo forte.
- **Tema completo por estilo:** hoje o estilo da vista só troca preenchimentos (`FILL_THEMES`), o fundo é fixo e as linhas não mudam. O tema passa a ter também fundo, cor de linha, cor de texto e espessuras.
- **PDF e pranchas ignoram o estilo hoje** (cores próprias em `export-drawing.ts` e `export-sheets.ts`). Passam a ler o mesmo tema. O fundo creme cobre só a área da vista na prancha, com opção de imprimir sem ele.

### 17.5 Aceite
- Quatro capturas lado a lado com as referências (3D axonométrico e corte, dois de cada), mais uma planta e uma elevação; o autor aprova.
- Fundo e corte a no máximo 3 níveis (de 0 a 255) de `#f0ece0` e `#141312`; paredes e tetos com tom médio a no máximo 10 níveis da tabela.
- Testes do corte: ponto no plano cortado não se move; ponto atrás se aproxima do ponto de fuga; retas continuam retas; com D muito grande, o resultado é igual ao corte ortogonal; nenhuma linha escondida aparece.
- Hachura estável ao orbitar, sem moiré, de perto e de longe.
- Corte do projeto modelo pronto em no máximo 2 vezes o tempo do corte ortogonal atual.
- As mesmas cores na tela, na prancha e no PDF.

**Como ficou (2026-12-29):**
- A imagem de tons sai do motor 3D com a mesma transformação das linhas, com 2.560 px na tela e 4.096 px no PDF; as linhas continuam vetoriais. O DXF sai sem ela.
- O chão atrás mostra a grade de piso em perspectiva até o fim do lote, no lugar das linhas que rareiam até o horizonte. Os tracinhos inclinados sob a linha de solo ficaram fora. O corte só tem cotas automáticas, todas no plano cortado, então o aviso de cota em perspectiva não foi preciso.
- O corte em perspectiva fica dentro de 2 vezes o tempo do ortogonal; há um teste de desempenho que confere isso.

## 18. Estilo Jardim: arquitetura branca e vegetação ilustrada (M10.25 a M10.27) [DECIDIDO o estilo; IMPLEMENTADO no M10 bloco 2; PROPOSTO o nome, ADR-074]

Pedido do autor em 2026-12-29: um estilo "tanto de planta quanto de perspectiva que deixa toda a arquitetura nesses tons brancos e adiciona a vegetação com esse estilo simplificado 3D e com esses tons de verde". Duas referências, fora do repositório. O autor perguntou se vegetação e pessoas 2D deveriam ser entourage, colocadas só em algumas vistas, ou as mesmas plantas do 3D realista com outro desenho. A resposta está em 18.2.

### 18.1 O que as referências mostram

| Parte | Referência A (jardins suspensos) | Referência B (conjunto de edifícios) |
|---|---|---|
| Arquitetura | branca e cinza muito clara (`#eeeeee`), linhas quase invisíveis, recua para o fundo | branca, linhas pretas finas, contorno um pouco mais forte |
| Vegetação | aquarela com contorno verde-escuro fino, folhas reconhecíveis por espécie | copas em manchas chapadas de 3 ou 4 tons, borda recortada, sem contorno; árvores leves com galhos finos e folhas soltas |
| Verdes | acinzentados: `#97a48a`, `#a8b69a`, `#bac9a5`, `#cfd6bd` | copa verde: `#6a7a55`, `#93a76e`, `#c3cc94`; copa oliva: `#5a5d54`, `#6e7844`, `#8d8538` |
| Acentos | flores em vermelho e amarelo, poucas | toldos amarelos |
| Chão | piso cinza-claro | manchas verdes sobrepostas; caminhos claros |
| Pessoas e objetos | pássaros em silhueta | pessoas em silhueta cinza, guarda-sóis, mesas e bancos em linha |
| Sombra | quase nenhuma | quase nenhuma |

O que une as duas: **a arquitetura some e o verde é a única cor**. A vegetação segue uma só regra, que junta as referências: manchas de poucos tons (B), com contorno verde fino só nas plantas pequenas e palmeiras (A).

### 18.2 Vegetação ou entourage? [PROPOSTO]

| | Vegetação | Entourage |
|---|---|---|
| O que é | as 14 espécies da biblioteca, já no modelo | pessoas; no futuro, pássaros, guarda-sóis, bicicletas, carros |
| Faz parte do projeto? | sim: tem espécie, porte e lugar | não: dá escala e vida ao desenho |
| Como entra | uma vez, pela ferramenta Figuras ou Biblioteca | uma vez, pela mesma ferramenta Figuras, em outro grupo |
| Onde aparece | em todas as vistas, com o desenho do estilo de cada uma | nos estilos ilustrados (Jardim, Branco, Brutalista, Monocromático, Preto e branco); oculta no Realista e nos técnicos, com opção por vista |
| Quantitativos | entra | não entra |

Motivo: uma árvore é decisão de projeto. Se fosse só um desenho colado na vista, seria preciso repeti-la em planta, corte e isométrica, e mudar uma não mudaria as outras. Com o mesmo elemento, trocar de Realista para Jardim muda só o desenho. A pessoa não é projeto, então fica separada e some onde atrapalha; mesmo assim tem um lugar no modelo, para aparecer coerente em planta, corte e isométrica.

Para compor uma imagem só, cada figura de entourage tem a opção **"Só nesta vista"**.

### 18.3 Figuras ilustradas das plantas (M10.26)
Hoje uma planta é um símbolo genérico em planta e uma caixa extrudada no corte e no 3D de trabalho. Cada variante ganha três desenhos: **de cima** (planta), **de lado** (corte e elevação) e **a 35°** (isométrica).

- **Origem:** gerados pelo pipeline de conteúdo (`tooling/content`) a partir dos modelos 3D que o autor já fez. Nada a redesenhar à mão: 14 espécies × 3 variantes × 3 ângulos = 126 desenhos.
- **Como, por partes:**
  1. fotografar o modelo no ângulo, separando folhas e tronco, com a luz do alto;
  2. reduzir a luz das folhas a 3 ou 4 faixas;
  3. juntar manchas pequenas e arredondar a borda, até a copa ler como tufos e não como folhas soltas;
  4. transformar cada faixa em polígono, guardando só o **número do tom**, não a cor.
- **Por que polígonos:** ficam nítidos em qualquer escala, saem vetoriais no PDF e trocam de cor com o estilo. O Branco (oliva) e o Brutalista (linha cinza) podem usar os mesmos desenhos com a própria paleta.
- **Reconhecer a espécie:** palmeiras, bananeira, licuala e rosetas mantêm as folhas grandes; árvores viram tufos. Se um desenho automático não convencer, o autor pode mandar um próprio.
- **No 3D:** o desenho fica num plano em pé, voltado para a câmera, e troca conforme a altura do olhar (de lado, 35°, de cima), com passagem suave. A isométrica usa o de 35° sem distorção. Ordem de frente e fundo pela posição do tronco.

### 18.4 O estilo (M10.25)
- **3D:** `garden` no viewport de trabalho: faces brancas quase sem diferença de tom (`#ffffff` a `#eeeeee`), linhas do passe da seção 16 finas e em cinza-escuro, contorno um pouco mais forte, sem sombra no chão (opção de sombra leve). Vidro branco translúcido. Vale na axonométrica e na perspectiva.
- **Planta, corte e elevação:** mesmo nome nos estilos 2D, com o tema completo do M10.24: fundo branco, parede cortada em cinza-claro com contorno fino, piso branco. A cor fica para a vegetação.
- **Terreno:** manchas de verde claro conforme a cobertura escolhida; caminhos e pisos em cinza muito claro.
- **Paleta:** duas famílias de verde, uma fria (A) e uma oliva (B), distribuídas por espécie, com pequena variação de tom por planta. Flores são o único acento.
- **Diferença para o Branco (seção 14):** o Branco modela volumes com luz, sombra e tons creme; o Jardim achata a arquitetura e põe a atenção no verde.

### 18.5 Entourage (M10.27)
- Elemento novo, `entourage`: figura, posição, altura em relação ao pavimento, giro, espelho, escala e "só nesta vista". Categoria de visibilidade própria. Comandos, desfazer e seleção como qualquer elemento.
- **Primeiro conjunto [DECIDIDO pelo autor, 2026-12-29]:** só pessoas, 8 figuras (em pé, andando, sentada, em dupla, criança). Pássaros, guarda-sóis, bicicletas e carros ficam para depois.
- **Origem dos desenhos [DECIDIDO]:** versões simples feitas por Claude em polígonos, inspiradas nas referências do autor, sem copiar o traço delas. Poucos pontos, sem rosto nem detalhe de roupa.
- **Dois ângulos por figura:** de lado (corte, elevação e 3D) e de cima (planta): cabeça, ombros e, se andando, o passo.
- **Aparência pelo estilo:** silhueta cinza no Jardim, branca com linha fina no Monocromático, linha fina no Brutalista e no Preto e branco.
- Trazer imagem própria (PNG ou SVG) como figura fica fora deste marco: é arquivo externo e exige o checklist de segurança (doc 11).

### 18.6 Aceite
- Uma isométrica, uma perspectiva e uma planta do projeto modelo com jardim, ao lado das referências; o autor aprova.
- A mesma árvore, sem mexer nela, aparece certa em planta, corte, isométrica e Realista.
- As 14 espécies são reconhecíveis lado a lado, em cada ângulo.
- Entourage não aparece em quantitativos nem nos estilos técnicos.
- Jardim tropical (cerca de 400 plantas) orbita acima de 30 fps neste estilo. No Realista ele fica hoje perto de 3 fps (M9.7).
- PDF da planta com vegetação vetorial.

**Como ficou (2026-12-29):**
- 126 desenhos em polígonos, 594 KiB no pacote, refeitos por `pnpm content`. No 3D cada planta é um cartão voltado para a câmera, que troca de desenho conforme a altura do olhar.
- Órbita com 468 elementos, quase todos plantas: 60 fps no computador do autor.

## 19. Estilo Monocromático: uma cor para tudo (M10.28) [DECIDIDO o estilo, o azul padrão e a troca de cor; IMPLEMENTADO no M10 bloco 2; PROPOSTO o nome, ADR-075]

Pedido do autor em 2026-12-29: um estilo "tanto pra cortes e isométrica quanto pra plantas, com linhas coloridas. O default vai ser esse tom de azul nas linhas, mas posso facilmente no mesmo estilo mudar a cor geral". Três referências, fora do repositório: um conjunto em azul e um edifício em rosa, em detalhe e em axonometria explodida.

### 19.1 O que as referências mostram

| Parte | Azul (padrão) | Rosa |
|---|---|---|
| Fundo | branco | branco |
| Linhas | escuras e nítidas, `#173289` no ponto mais forte | pouco mais escuras que as faces, `#b57b93` |
| Faces claras (piso, topo) | `#e7edf9` e `#d2ddf5` | `#eddce4` e `#f3dde7` |
| Faces médias | mais linha que tom | `#d1abbc` |
| Faces escuras | `#7d94c6` | `#c695aa` |
| Sombra | quase nenhuma; leve degradê nos encontros | translúcida, um tom mais escuro; degradê leve nas paredes |
| Pessoas e árvores | silhuetas em azul muito claro | pessoas brancas com linha fina; árvores em cinza-claro |
| Explodida | - | pavimentos separados, ligados por linhas verticais finas nos cantos |

As duas são o mesmo estilo com outra cor e outra **força de preenchimento**: no azul a linha domina, no rosa a face domina. Nenhuma das três é corte ou planta; essa parte (19.3) é proposta minha.

### 19.2 Como uma cor gera o estilo
Tudo sai da **cor base** misturada com branco. As porcentagens foram estimadas das medidas acima:

| Uso | Preenchimento leve (padrão, como o azul) | Preenchimento cheio (como o rosa) |
|---|---|---|
| Linha e texto | 100 % da cor | 100 % |
| Topo e piso | 10 % | 24 % |
| Face na luz | 20 % | 62 % |
| Face na sombra | 55 % | 77 % |

- **Cor base padrão:** `#173289`.
- **Dois controles:** a cor (amostras prontas e seletor livre) e a força do preenchimento, de leve a cheio.
- **Cor clara demais:** se a linha ficar ilegível sobre o branco, ela é escurecida sozinha, mantendo o matiz, até um contraste mínimo de 3:1 [PROPOSTO]. A cor escolhida continua valendo nas faces.
- **Seleção e hover** usam a cor de seleção do app; se ela for parecida com a base, o contorno da seleção ganha uma borda branca.

### 19.3 Em cada vista
- **3D** (axonométrica e perspectiva): `monochrome` no viewport de trabalho, com o passe de linhas da seção 16 na cor base, um tom por direção de face e oclusão leve nos encontros. Os acabamentos pintados não aparecem.
- **Pavimentos explodidos:** linhas verticais finas ligam os cantos de um pavimento ao seguinte. Neste estilo vêm ligadas; nos outros, é uma opção da vista.
- **Corte e elevação:** o que é cortado sai cheio na cor base; o que se vê atrás, em tons claros com linha fina. Aceita a perspectiva do M10.23.
- **Planta:** paredes cortadas cheias na cor base; móveis e esquadrias em branco com linha na cor; textos, cotas e hachura de área molhada na mesma cor.
- **Vegetação e entourage:** as figuras do M10.26 e do M10.27, com os tons da cor base.
- **PDF e pranchas:** pelo tema completo do M10.24, com as mesmas cores da tela.

### 19.4 Onde a cor fica guardada [PROPOSTO]
- **No projeto:** trocar a cor muda de uma vez todas as vistas neste estilo.
- **Na vista, se quiser:** a opção "Cor só nesta vista" dá outra cor a uma vista, como o azul e o rosa das referências lado a lado.
- As duas trocas entram no desfazer. A cor é validada como hexadecimal de seis dígitos.

### 19.5 Limites e aceite
- As linhas das telhas da referência azul só aparecem se a cobertura tiver esse desenho no modelo.
- Aceite: isométrica em azul leve e explodida em rosa cheio ao lado das referências, mais um corte e uma planta; o autor aprova.
- Testes: a cor base gera os tons da tabela; cor muito clara mantém o contraste da linha; trocar a cor do projeto atualiza todas as vistas, menos as que têm cor própria; mesma cor na tela, na prancha e no PDF; arquivo antigo abre com o azul padrão.
- Trocar a cor não refaz a geometria: a vista responde na hora.

**Como ficou (2026-12-29):**
- As linhas de ligação vêm ligadas neste estilo e são opção da vista nos outros.

## 20. Estilo Preto e branco: planta e corte (M10.29) [DECIDIDO o estilo; IMPLEMENTADO no M10 bloco 2; PROPOSTO o nome, ADR-076]

Pedido do autor em 2026-12-29: "novo estilo de planta e corte com fundo branco e linhas pretas e cortado preto. mais simples esse estilo. o estilo da planta atual é o default". Só para vistas 2D: não entra no menu do 3D. O **Técnico** continua sendo o padrão das vistas novas.

### 20.1 O que as referências mostram
Duas plantas, fora do repositório: a de um conjunto (página de livro) e a de uma casa térrea. Nenhuma é corte.

| Parte | Observação |
|---|---|
| Fundo | branco puro, `#ffffff` |
| Cortado | preto cheio, `#000000`, sem camadas nem linha entre materiais |
| Esquadrias e portas | linha fina |
| Móveis | linha fina; na casa, cinza bem claro, para a parede dominar; no conjunto, preta |
| Projeções (beiral, pavimento de cima) | tracejado fino |
| Pisos | sem hachura dentro de casa; réguas muito claras no deck |
| Vegetação | no conjunto, desenho em linha preta visto de cima, com folhas reconhecíveis |
| Pessoas | no conjunto, vistas de cima, em linha fina |
| Cor | só a água da piscina, `#7fbfff` |
| Textos | poucos, pequenos, em preto; na casa, ambientes numerados com legenda |

### 20.2 Regras do estilo
- **Planta:** corte preto cheio, linhas em preto fino, móveis em cinza-claro. Vegetação em linha preta, com as figuras de cima do M10.26 usadas só pelo contorno e pelas folhas principais. Pessoas vistas de cima (M10.27).
- **Corte:** preto cheio contínuo no que é cortado, inclusive o solo; atrás, só linhas finas, mais claras com a distância; sem tom, hachura ou sombra. Ortogonal por padrão; aceita a perspectiva do M10.23.
- **Elevação:** só linhas, com a linha de solo grossa.
- **Hachura de piso:** só em área molhada, em cinza-claro (M10.3).
- **Sem cor**, inclusive em cotas e anotações. O azul da água fica para quando existir um elemento de água no modelo, que hoje não há.
- **Impressão:** vetorial, só preto e cinzas, pelo tema completo do M10.24.

### 20.3 Relação com o estilo Apresentação
O estilo **Apresentação**, que já existe, também corta em preto, mas com fundos creme. Para não ter dois quase iguais, ele **passa a ser** o Preto e branco: muda o nome na tela e as cores, e o valor salvo continua `presentation`. Vistas antigas abrem sem migração, já com a aparência nova. [PROPOSTO]

### 20.4 Diferença para os outros
Brutalista tem papel creme, hachuras e sombras; Monocromático usa tons de uma cor; Preto e branco só tem linha e preto cheio. É o mais leve de desenhar e o mais limpo de imprimir.

### 20.5 Aceite
- Planta e corte do projeto modelo ao lado das referências; o autor aprova.
- Testes: só preto, branco e cinzas na tela e no PDF; paredes de tipos diferentes que se encontram formam uma mancha só; vista salva como `presentation` abre; vista nova continua no Técnico.

### 20.6 Fora deste marco
**Ambientes numerados com legenda** aparecem numa das referências. O ambiente já tem número; falta a legenda automática, prevista no [07](07-domain.md) como referência de estilo. Entra se o autor pedir.

**Como ficou (2026-12-29):**
- Vistas salvas como `presentation` abrem já com a aparência nova.

## 21. Estilo Suave: planta e corte (M10.30) [DECIDIDO o estilo; IMPLEMENTADO no M10 bloco 2; PROPOSTO o nome, ADR-077]

Pedido do autor em 2026-12-29: "adicione um novo estilo de planta e cortes baseado nessa imagem". Só para vistas 2D. O **Técnico** continua o padrão.

### 21.1 O que a referência mostra
Uma planta de apartamento, fora do repositório. Cores medidas numa imagem pequena (461 × 505 px): os preenchimentos são confiáveis; linhas e textos aparecem mais claros do que são, pela suavização.

| Parte | Observação | Medida |
|---|---|---|
| Fundo externo | cinza bem claro, levemente quente | `#edebe9` |
| Piso interno | quase igual, um pouco mais claro; sem hachura, nem no banheiro | `#f0eeed` |
| Parede cortada | branca, sem camadas | `#ffffff` |
| Contorno da parede | cinza médio, a linha mais forte; contínuo nos encontros | cerca de `#959595` |
| Portas | folha em cinza médio, arco quase invisível | `#919191` e `#e3e1df` |
| Janelas | linhas finas em cinza médio, sem cor no vidro | `#8f8f8f` |
| Móveis e louças | preenchidos, quase brancos, com linha fina; a cama branca | `#f9f9f9`, linhas de `#919191` a `#dadada` |
| Textos | nome e área em duas linhas, à esquerda, sem serifa, sem moldura | `#777777` ou mais escuro |
| Cotas, sombras e cores | não há | |

### 21.2 Regras do estilo
- **Planta:** fundo, piso e parede com as cores da tabela. Três pesos de linha: contorno do cortado, folhas e esquadrias, móveis. O arco da porta usa o tom mais claro. O vão da porta tem a cor do piso (M10.2).
- **Contorno do cortado:** com preto cheio, paredes vizinhas se fundem sozinhas; com branco, cada parede mostraria a sua linha na junção. Por isso as peças cortadas são unidas num polígono só, e a linha acompanha apenas a borda dessa união. Vale também para o encontro de parede e laje no corte.
- **Corte:** peças cortadas em branco com o contorno cinza; o interior no tom do piso; o que está atrás em linha fina e clara, sem sombra. Solo cortado num cinza um pouco mais escuro que o fundo, para o edifício branco não se confundir com ele. Ortogonal por padrão; aceita a perspectiva do M10.23.
- **Elevação:** fachadas em branco sobre o fundo cinza, linhas finas, contorno e linha de solo no cinza médio.
- **Hachura de piso:** nenhuma, inclusive em área molhada; é exceção à regra do M10.3.
- **Textos e cotas:** em `#5f5f5f`, mais escuro que o medido, para continuar legível impresso. As cotas aparecem se a vista as tiver, em linha fina.
- **Vegetação e pessoas:** as figuras do M10.26 e do M10.27, quase brancas com linha fina cinza.
- **Impressão:** vetorial, pelo tema completo do M10.24. O fundo cinza cobre só a área da vista na prancha, com opção de imprimir sem ele, como no Brutalista. Sem o fundo, o contorno mantém a parede legível.

### 21.3 Diferença para os outros
No Preto e branco a parede cortada é o que mais pesa; no Suave ela é o que mais clareia, e o cinza fica no fundo. O Jardim corta em cinza-claro sobre branco e deixa a cor para a vegetação; o Suave não tem cor.

### 21.4 Aceite
- Planta do projeto modelo ao lado da referência; o corte, que não tem referência, é aprovado à parte pelo autor.
- Testes: as cores do tema na tela, na prancha e no PDF; paredes em L, T e X e o encontro de parede e laje sem linha interna; nenhuma hachura de piso; vista salva como `soft` abre; vistas existentes e o padrão não mudam.

**Como ficou (2026-12-29):**
- O contorno do cortado é a união das peças, também no encontro de parede e laje no corte.

## 22. Estilo Sálvia: planta e corte (M10.31 e M10.32) [DECIDIDO o estilo; IMPLEMENTADO no M10 bloco 2; PROPOSTO o nome, ADR-078]

Pedido do autor em 2026-12-29: "adicione um novo estilo de planta e cortes baseado nessa imagem". São três plantas, fora do repositório: um pavimento superior de uma casa, e o superior e o térreo de outra. Nenhuma é corte. Só para vistas 2D; o **Técnico** continua o padrão.

### 22.1 O que as referências mostram
Preenchimentos medidos nas imagens, iguais nas três. As linhas finas aparecem mais claras do que são, pela suavização.

| Parte | Observação | Medida |
|---|---|---|
| Terreno e fundo | cinza-esverdeado claro, um tom só | `#dcddd7` |
| Área construída | quase branca: pisos, varandas, escadas, lajes, caminhos | `#f5f4f0` |
| Parede cortada | contorno quase preto e fino; miolo claro em duas plantas, cinza na outra | contorno até `#2e2f2b`; miolo cinza cerca de `#a0a19d` |
| Móveis e armários | cinza médio chapado, linha fina; é o que marca os ambientes | `#c6c5c1` a `#d7d6d2` |
| Louças e bancadas | claras, em linha fina | |
| Portas e projeções | arco e tracejado finos, quase apagados | |
| Piso externo e deck | réguas em linha muito clara | `#ebeae6` |
| Coberturas de baixo | brancas, com telha ou réguas em linha clara | `#e9e8e4` |
| Vegetação | só linha cinza fina, vista de cima, espécies reconhecíveis (palmeira, arbusto, forração) | `#979890` no térreo |
| Vegetação vista do pavimento superior | a mesma, quase apagada | `#c7c8c1` a `#cfd0c9` |
| Piscina | única cor, verde-água | `#a6c0bf` |
| Textos | só o título, em maiúsculas, quase preto | `#121413` |

### 22.2 Regras do estilo
- **O contraste principal é construído contra terreno:** tudo o que é piso, laje ou caminho é quase branco; o que sobra é terreno.
- **Planta:** cortado claro com contorno quase preto, desenhado como uma forma só (mesma união do M10.30). Miolo branco por padrão; o cinza da primeira referência fica como ponto a confirmar. Móveis em cinza médio; louças claras.
- **Hachura de piso:** pela regra do M10.3, na linha mais clara. Para ver as réguas numa varanda, basta marcar o ambiente como área molhada.
- **Vegetação:** as figuras de cima do M10.26, só com as linhas, sem preenchimento. Pessoas (M10.27) do mesmo modo.
- **Corte, sem referência:** fundo cinza-esverdeado; interior quase branco; cortado claro com contorno quase preto; móveis em cinza médio; o que está atrás em linha fina cinza, sem sombra. O solo cortado é um tom mais escuro que o fundo. Ortogonal por padrão; aceita a perspectiva do M10.23.
- **Elevação, sem referência:** fachada quase branca sobre o fundo, linhas finas, linha de solo quase preta e vegetação em linha cinza.
- **Impressão:** vetorial, pelo tema completo do M10.24. O fundo cobre só a área da vista na prancha. Aqui a opção de imprimir sem ele tira o contraste entre construído e terreno, e a tela avisa.

### 22.3 Pavimentos de baixo na planta (M10.32)
É o que se veria olhando para baixo a partir do pavimento aberto. O desenho é feito **de baixo para cima, como folhas empilhadas**: cada pavimento pinta a sua área construída por cima do anterior, então só aparece o que não está coberto.

- **O que entra:** terreno, vegetação, varandas e pisos externos, muros e lajes de cobertura dos pavimentos inferiores.
- **O que não entra:** o interior dos pavimentos de baixo, mesmo sem laje modelada em cima. A área fechada aparece clara, só com o contorno.
- **Tom:** linhas entre `#c7c8c1` e `#cfd0c9`, bem abaixo das do pavimento aberto; sem textos, cotas ou símbolos.
- **Pavimentos repetidos** (ADR-055): a série é desenhada uma vez só, porque as cópias se cobrem.
- **Onde aparece:** tela, pranchas e PDF. Fica fora do DXF, que continua com o pavimento aberto.
- **Telhado:** o modelo só tem laje, sem águas nem telhas. A laje de cobertura recebe réguas em linha clara. Cumeeira e espigões, como na primeira referência, dependem de um elemento de telhado, fora deste marco.

### 22.4 Diferença para o Suave
Os dois têm fundo cinza e parede clara. No Suave tudo é leve: contorno cinza e móveis quase brancos, bom para apartamento. No Sálvia o contorno é quase preto, os móveis são cinza e o terreno participa do desenho, bom para casa com jardim.

### 22.5 Aceite
- Planta do térreo e do pavimento superior ao lado das referências, num projeto com terreno e vegetação; corte e elevação aprovados à parte pelo autor.
- Testes do estilo: cores do tema na tela, na prancha e no PDF; contorno sem linha interna nos encontros; vista salva como `sage` abre; vistas existentes e o padrão não mudam.
- Testes dos pavimentos de baixo: nada aparece sob a área construída do pavimento aberto; o interior de baixo não aparece; o clique e o snap ignoram o desenho; um pavimento tipo com muitas repetições desenha a série uma vez; opção desligada dá o mesmo resultado de hoje.

**Como ficou (2026-12-29):**
- Parede cortada em branco. Os pavimentos de baixo não recebem clique nem snap e não vão para o DXF.

## 23. Cena de fim de tarde: o que as referências mostram (M11) [DECIDIDO o objetivo, 2026-12-31]

Seis capturas de vídeo do autor, com pedaços de outras janelas e textos sobrepostos que não fazem parte da cena. Não vão para o repositório. Subentregas no [12](12-implementation-plan.md) M11.

| Câmera | O que mostra | O que copiar |
|---|---|---|
| F1 · Fachada | Pavilhão de vidro com cobertura plana, beiral largo de borda escura e forro claro iluminado; volume de dois pavimentos à esquerda; espelho d'água escuro na frente; piscina turquesa à direita | Interior aceso visto de fora; reflexo da fachada na água escura |
| F2 · Interior | Sofá claro, poltronas de madeira, luminária de piso em arco, tapete arredondado, mesa de madeira com cadeiras escuras, pendente linear, nicho em arco com prateleiras, cortina, piso de madeira clara | Layout, luz quente rebatida, reflexo fraco das lâmpadas no vidro |
| F3 · Canto de vidro, jardim | Vidro dos dois lados do canto, pilar escuro, quarto aceso ao fundo, bananeiras iluminadas de baixo | Transparência e reflexo ao mesmo tempo |
| F4 · Canto de vidro, piscina | O mesmo canto, com poltrona dentro e espreguiçadeira fora | Continuidade entre dentro e fora |
| F5 · Piscina | Água turquesa com pontos de luz submersos, deck claro, espreguiçadeira, muro, jardim com focos, céu rosado | Água, focos de jardim e céu |
| Apoio | Terraço de outro projeto, com vista da cidade | Só céu, deck com brilho e lanternas |

**Luz:** três famílias que contrastam. O céu, azul-violeta e fraco; o interior, âmbar (cerca de 2.700 a 3.000 K [HIPÓTESE, medir na imagem]); os focos do jardim, amarelados, estreitos e de baixo para cima. As copas ao fundo ficam quase pretas contra o céu.

**Vegetação do catálogo que mais se aproxima:** coqueiro (palmeiras altas), bananeira (as folhas largas iluminadas), areca e licuala (maciços), fícus e tipuana (copas do fundo), pândano (a árvore de galhos do terraço), dracena-vermelha e bromélia (bordas). Falta uma folhagem baixa e densa, como filodendro: compor com o que existe e escala reduzida.

## 24. Luz artificial (M11.6 e M11.7) [PROPOSTO, ADR-081; implementado, à espera da revisão do autor]

**Como ficou:** luzes agrupadas por região da tela (`ClusteredLighting`), até 40, 128 ou 256 conforme a qualidade. Com sombra: 0, 2 ou 6. O teto de 6 não é de desempenho: cada sombra é mais uma textura lida por todo material, e a GPU garante só 16 por material; acima disso ele some da imagem. Luminárias quentes são puxadas 42 % para o branco, como o balanço de branco de uma câmera; em 2.700 K puros a sala ficaria laranja ao lado do céu azul.

| Tipo | Parâmetros | Uso na cena |
|---|---|---|
| Spot | abertura (5° a 120°), suavidade da borda, intensidade em lúmens, temperatura (2.200 a 6.500 K) ou cor, direção, alcance, sombra | embutidos do forro, espetos de jardim, luz da piscina |
| Ponto | intensidade, temperatura ou cor, alcance | abajur, lanterna |
| Linha | comprimento ou caminho, intensidade por metro, temperatura ou cor | pendente linear, prateleiras, sanca |

**Por que a abertura muda o brilho.** Lúmens medem a luz total que sai da lâmpada; candelas medem a força numa direção. Num cone de abertura θ, a mesma luz se espalha por uma área de 2π(1 − cos(θ/2)). Fechar o cone concentra a luz: 500 lm dão cerca de 1.600 cd a 36° e cerca de 14.500 cd a 12°. O usuário mexe em lúmens e abertura, como na embalagem da lâmpada, e o app faz a conta.

- **Acender:** automático ao anoitecer (padrão), sempre ou desligada; por luz e por grupo. Intensidade geral no painel de ambiente.
- **Edição no 3D:** alça de direção e cone desenhado só com a luz selecionada.
- **Limites:** cada luz com sombra redesenha a cena do ponto de vista dela. Quantas cabem se mede na GPU do autor. A escolha considera distância, intensidade e o que está no quadro, com transição suave.
- **Fora:** arquivos fotométricos IES de fabricante, nesta entrega.

## 25. Céu, vidro, reflexos e luz rebatida (M11.8 a M11.11) [PROPOSTO, ADR-081; implementado, à espera da revisão do autor]

**Como ficou**, onde difere do plano abaixo:

- **Céu:** cores próprias no shader, sem HDRI novo.
- **Espelhos em rodízio:** um espelho desenha a cena inteira de novo e custa mais que a própria vista. Quando a máquina não acompanha, só um é refeito a cada dois quadros durante o movimento; com a câmera parada e só a água ondulando, nenhum. Ao parar, todos são atualizados.
- **Reflexo em tela:** não entrou.
- **Luz rebatida:** cada grupo de luminárias ganha uma luz fraca que sobe do piso. É barata e não depende da GPU, mas não faz sombra; por isso os móveis têm pouca sombra de contato ao vivo.

- **Céu:** HDRI CC0 de crepúsculo como fundo e como luz, pelo mesmo caminho do M9.3, com ajuste de cor e giro. Se nenhum servir, degradê próprio de três cores mais nuvens. A fonte e a licença entram no catálogo.
- **Reflexos, do mais fiel ao mais barato:**
  1. **Plano** (`ReflectorNode`): a cena é desenhada de novo, espelhada. Fiel, mas quase dobra o custo por plano. Fica para a água e para um ou dois planos de vidro em destaque.
  2. **Em tela** (`SSRNode`): reaproveita a imagem já desenhada. Barato, mas não reflete o que está fora do quadro. Piso, tampos e vidros secundários.
  3. **Mapa de ambiente**: só o céu, como hoje. Nível baixo e reserva.
- **Vidro:** reflete mais em ângulo rasante e mais quando o lado de quem olha está claro. O brilho artificial que o vidro ganha à noite (M7) sai onde houver luz real dentro.
- **Verificar no início:** os nós existem no three.js 0.188 do projeto, mas não achei documentação que garanta o reflexo em tela na reserva WebGL 2. Sem suporte, usa o mapa de ambiente.
- **Alcance honesto:** ao vivo não haverá luz física completa, sobretudo na luz rebatida e em vidro atrás de vidro. O render Fotorrealista traça os raios e é onde a comparação com a foto vale. Ele também precisa receber as luzes, a água e os blocos importados.

## 26. Água (M11.12 e M11.13) [PROPOSTO, ADR-082; implementado, à espera da revisão do autor]

| Controle | O que faz |
|---|---|
| Cor | tom da água; aparece mais onde é mais fundo |
| Transparência | até que profundidade se vê o fundo |
| Turbulência | altura das ondas, de lisa a agitada |
| Tamanho e velocidade das ondas | escala e ritmo; velocidade zero congela |
| Reflexo | força do espelho |
| Cáusticas | desenho de luz no fundo |

Os nomes seguem a ideia do Lumion (cor, altura de onda, cáusticas). Espuma fica de fora: não faz sentido em piscina.

- **Como funciona:** a superfície é um plano só. Dois mapas de ondas deslizam em direções diferentes e inclinam a luz, sem mover vértices; por isso é leve. O fundo é geometria real, com o revestimento escolhido.
- **Movimento:** o viewport ao vivo hoje só desenha quando algo muda. Com água visível, ele passa a desenhar em ritmo limitado (cerca de 30 quadros por segundo [HIPÓTESE]) e para quando a janela perde o foco, quando a água sai do quadro ou com "Pausar água".
- **Estilos técnicos e 2D:** água parada, no tom do estilo. No corte, linha d'água e fundo.
- **Render:** a fase da onda é fixa, para repetir a mesma imagem.

## 27. A casa e os blocos (M11.14 a M11.17)

- **Só o que as câmeras veem.** Fundo, lateral, área gourmet, varanda, piscina, espelho d'água, jardim e muro. O quarto ao fundo é um cômodo raso com cortina, luz e um móvel. Medidas estimadas pelas imagens [HIPÓTESE], com porta de 2,10 m, mesa de 0,75 m e poltrona como régua.
- **Blocos**, conferidos em 2027-01-02. Entraram as primeiras opções da tabela, o pendente linear e as espreguiçadeiras. O `sofa-martin` traz dois sofás, e só um é usado; a `luminaria-de-piso-solon` é reta, não em arco; o `voil` tem 2,60 m e não alcança o forro, então a cortina é a do app.

| Lugar | Primeira opção | Alternativa |
|---|---|---|
| Sofá claro | `sofa-martin` | `sofa-otto` |
| Poltronas de madeira | `poltrona-aracaju` | `poltrona-costela`, `potlrona-asa` |
| Mesa de jantar | `Mesa+de+Jantar+Retangular+Olímpia` | `mesa-de-jantas-jasper` |
| Cadeiras | `cadeira-martini` | conjuntos Maori e Almeria |
| Mesa de centro | `mesa-de-centro-fachadas` | - |
| Luminária em arco | `luminaria-de-piso-solon` | - |
| Tapete | `tapete-basel` | - |
| Vasos | `trio-de-vasos-garrafa` | - |

- **Onde fica o projeto:** os blocos são de terceiros, e a licença não foi verificada. Eles e qualquer arquivo que os contenha ficam fora do repositório e do instalador (ADR-083). O código versiona a casa sem os blocos; o projeto completo fica só na máquina do autor.
- **Medições:** primeira imagem, quadros por segundo na órbita, memória e tempo de cada render, com o jardim completo.
- **Aceite visual:** cada câmera ao lado da referência, com uma nota sobre céu, luz interna, focos, vidro, água, materiais e vegetação. Diferenças que sobrarem são descritas, não escondidas.
