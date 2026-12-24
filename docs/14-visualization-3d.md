# 14 - Visualização 3D avançada e render arquitetônico (M7)

Documento do marco M7 (pedido do autor em 2026-12-24). Decisões nas [ADR-060](decisions.md) (arquitetura) e [ADR-061](decisions.md) (biblioteca de ativos). Subentregas e estado em [12](12-implementation-plan.md) seção M7. Complementa [05](05-geometry-and-rendering.md) (pipeline do modelo à tela) e [08](08-ux-ui.md) (controles e atalhos).

## 1. Diagnóstico da implementação existente [DECIDIDO, auditoria de 2026-12-24]

### O que existe e funciona (preservar)
- **Pipeline derivado correto** (regras 1 e 3): `views` deriva `Solid[]` do modelo (`deriveSolids`), e o 3D só desenha. Planta, cortes, quantitativos e 3D vêm do mesmo modelo; editar uma parede atualiza o 3D sem lógica duplicada.
- **Vista 3D de trabalho** (`render3d/src/webgl/`): `WebGLRenderer` desenhando só quando algo muda; estilos técnicos (cinza, maquetes, arame, sombreado), arestas de feição, plano de corte com tampa por estêncil, seleção por raio, cubo de vistas, perspectiva e ortográfica, sol pela posição solar real (data, hora, latitude, norte).
- **Render realista** (`realistic/`, ADR-059): céu físico, PMREM, sombra suave, GTAO, bloom, texturas PBR procedurais, árvores ez-tree instanciadas, grama. Bom resultado, mas é uma foto: roda uma vez, fora da tela.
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
| Orbitar (padrão) | esquerdo gira, meio ou direito desloca, roda aproxima no cursor | setas ou WASD deslocam, + e − aproximam, F enquadra |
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
- **Dia e noite** (`environment/`): hora de 0 a 24 h e mês. Abaixo de −6° de altura solar é noite: céu escuro, luz da lua fraca e fria, e **luz artificial**: as luminárias do modelo (dispositivos do sistema "lighting") viram luzes pontuais (as 12 mais próximas da câmera) e o vidro das janelas brilha quente. Crepúsculo esquenta e reduz o sol aos poucos.
- **Clima**: limpo, parcialmente nublado, nublado, neblina e chuva. Cada um muda a cena de verdade:
  - nuvens do céu (cobertura e densidade);
  - intensidade e dureza da sombra do sol (nublado: sol fraco, luz quase toda do céu);
  - névoa (neblina fecha para dezenas de metros);
  - chuva: gotas instanciadas em volta da câmera e superfícies molhadas (mais escuras e menos rugosas, então refletem o céu).
- **Vento** de 0 a 1: balanço da copa das árvores e da grama no shader (deslocamento pelo tempo com fase por instância), mais forte no topo.
- **Transições suaves**: mudar hora, clima ou vento interpola os parâmetros em cerca de 1,2 s; o PMREM do céu é refeito no máximo a cada 250 ms durante a transição.
- **Profundidade de campo**: só no render (B), quando pedido; no viewport atrapalha a navegação.

## 5. Materiais [DECIDIDO]

- **Biblioteca** (`realistic/material-library.ts`): o acabamento do ambiente (biblioteca de revestimentos, `finish-materials.ts`) passa ao `Solid` (`finish`) e vira uma receita PBR: porcelanato e cerâmica com juntas no tamanho da peça, espinha de peixe, cimento queimado, pintura lisa e texturizada, concreto, madeira, pedra, metal, tecido, vidro e vegetação.
- **Mapas**: cor, rugosidade e normal procedurais (seção do [05](05-geometry-and-rendering.md)); escala real em metros e orientação pela projeção caixa; repetição pela peça. Resolução pelo nível de qualidade (256, 512 ou 1024 px).
- **Deslocamento (displacement)**: não viável sem tesselação na GPU nem malhas densas; o relevo sai do mapa de normal. Registrado como limite.

## 6. Biblioteca de ativos [DECIDIDO na ADR-061]

- **Registro** (`assets/asset-registry.ts`): cada ativo tem id, categoria (árvore, palmeira, arbusto, gramado, flor, ornamental, pedra, mobiliário externo, urbano), chave de nome (i18n), licença (nome, fonte, autor, endereço), tipo (gerado ou glTF embutido), tamanho padrão e níveis de detalhe. Novo ativo = nova entrada no registro; o motor não muda.
- **Elemento do modelo**: `site-asset` no `core` (posição, rotação, ativo, altura, semente), com símbolo por categoria em planta, volume simples no 3D de trabalho e o ativo real no viewport ao vivo e no render. Palmeira entra como espécie de vegetação.
- **Fontes**:
  - geradores próprios (palmeira, pedras, flores, arbustos, banco, poste, balizador, floreira), sem arquivo para licenciar;
  - ez-tree para árvores (MIT, ADR-059);
  - **Poly Haven (CC0)** para modelos glTF embutidos no pacote, quando o tamanho compensa (1k: 1 a 7 MB por modelo; árvores do Poly Haven passam de 60 MB e ficam de fora);
  - Sketchfab e BlenderKit não são embutidos (licença por modelo ou sem redistribuição, ADR-059); o usuário importa os seus.
- **Desempenho**: cada forma é instanciada (`InstancedMesh`); dois níveis de detalhe por distância; carregamento depois dos sólidos.

## 7. Render arquitetônico (B) [DECIDIDO]

| Predefinição | Saída | Sombra | AO | Quadros acumulados | Uso |
|---|---|---|---|---|---|
| Rascunho (Draft) | 1200 × 900 | 2048 px | não | 1 | conferir enquadramento |
| Padrão (Standard) | 1600 × 1200 | 4096 px | sim | 4 | apresentação rápida |
| Alto (High) | 2400 × 1800 | 4096 px | sim | 16 | prancha |
| Ultra | 3200 × 2400 | máximo da GPU | sim | 48 | impressão |
| Fotorrealista | 1200 × 900 | traçado | traçado | 96 amostras | luz física (WebGPU) |

- **Acumulação**: cada quadro desloca a câmera menos de um pixel (antisserrilhado real) e sorteia a direção do sol dentro do disco solar (sombra macia com penumbra correta, mais larga longe do objeto). A média dos quadros sai em PNG. Não é filtro: é amostragem.
- Exposição, hora, clima e vento são os do viewport; o que se vê é o que se renderiza.

## 8. Desempenho [DECIDIDO]

- **Laço sob demanda**: o viewport ao vivo só desenha quando a câmera se move, o ambiente está em transição, chove ou venta.
- **Menos draw calls**: sólidos unidos por material (um mesh por material) com mapa triângulo → elemento para a seleção.
- **Carregamento progressivo**: sólidos primeiro (quadro em menos de 1 s), depois árvores, grama e ativos.
- **Níveis de qualidade** baixo, médio, alto e automático. O automático lê o adaptador (WebGPU ou WebGL 2, tamanho máximo de textura) e a medição dos primeiros quadros.
- **Resolução dinâmica**: se o quadro passa de 33 ms, a escala de pixels cai até 0,5; volta a subir quando sobra tempo; parada, a imagem sai na resolução cheia.
- **Memória da GPU**: geometrias, texturas e materiais descartados ao trocar a cena; texturas por qualidade; cache de formas de árvore por espécie e semente.
- **Perda de contexto**: `onDeviceLost` refaz o motor; sem WebGPU nem WebGL 2, o estilo realista cai para o viewport de trabalho com aviso.
- **Sem carregar o que não se usa**: ez-tree e glTF só quando a cena os pede.

## 9. Critérios de aceite

- Caminhar pelo projeto modelo sem atravessar paredes, subindo a escada, passando pelas portas; voltar a orbitar com Esc.
- Cubo de vistas e vistas salvas com transição; teclado funcionando na órbita.
- Estilo Realista no viewport com céu, sombras, texturas de acabamento e árvores reais, navegável.
- Hora de 0 a 24 h com noite iluminada pelas luminárias; clima e vento mudando a cena.
- Render nas quatro predefinições, com o tempo de cada uma registrado.
- Ativos do paisagismo colocados pela ferramenta, com propriedades, em planta e no 3D.
- Nenhum erro de console ou de WebGL no e2e; testes unitários das partes puras; `verify:pr` verde.

## 10. Testes

- Unitários: colisão (bloqueio, deslizamento, piso, degrau), caminhada (teclas, velocidade, voo livre), transição (início, fim, suavização), ambiente (dia, crepúsculo, noite, clima), predefinições, biblioteca de materiais, registro de ativos, elemento `site-asset` (esquema, comandos, planta, sólidos).
- e2e: abrir o 3D, alternar Caminhar, mover com teclado, voltar; trocar para Realista; mudar hora e clima; sem erro no console.
- Capturas do app (fora do CI, a GPU não roda lá) comparadas pelo autor no PR.

## 11. Limites conhecidos

- Sem iluminação global dinâmica no viewport (só no path tracing).
- Reflexos por mapa de ambiente (céu), não traçados: o espelho não reflete o interior.
- Deslocamento real de superfície não existe (normal map no lugar).
- GPU fora do CI: as partes de GPU são verificadas por captura manual.
- Importação de GLB do usuário: pendente (precisa de parser próprio em worker, entrada hostil, doc 11).

## 12. Próximos passos

Ver estado no [12](12-implementation-plan.md), seção M7. Depois do M7: importação GLB do usuário, pessoas e carros, água, reflexos em tela (SSR), HDRI de cidade, vídeo de percurso.
