# 06 - Integrações e formatos

Direção geral [DECIDIDO]: troca com AutoCAD apenas em **2D (DXF)** e com SketchUp apenas em **3D (SKP/malhas)**. Revit e Archicad ficam de fora; IFC é possibilidade futura.

## DXF (MVP) [PROPOSTO]

Formato de texto documentado pela Autodesk; o AutoCAD abre e salva DXF.

**Exportar** plantas, cortes e elevações:
- Versão de saída: AutoCAD 2000 (R15) ASCII, a mais compatível [VERIFICAR com arquivos reais].
- Camadas mapeadas por categoria (paredes, esquadrias, cotas...) com tabela configurável; nomes de camada padrão em templates.
- Unidades via `$INSUNITS`; escala 1:1 em milímetros ou metros (configurável).
- Texto, cotas e hachuras exportados como entidades simples (texto, linhas, hachura) quando a cota nativa não for fiel.

**Importar**:
- Entidades suportadas: LINE, LWPOLYLINE, POLYLINE, ARC, CIRCLE, ELLIPSE, TEXT/MTEXT, INSERT/BLOCK, HATCH (básico), SPLINE (aproximada), camadas, tipos de linha.
- Cotas (DIMENSION) entram como geometria explodida + texto.
- Resultado: **base 2D (underlay)** em camadas, para decalcar e converter em paredes; não vira BIM automaticamente.
- Entradas inválidas ou gigantes: limite de tamanho, leitura em worker, erro amigável, nunca travar o app.
- Fontes SHX e referências externas (XREF) não são carregadas: substituição de fonte e aviso no relatório de importação (SEC-10).

Biblioteca JS de DXF: avaliar 2 ou 3 candidatas (leitura e escrita) no spike S4 usando **arquivos reais exportados do AutoCAD**.

## DWG [DECIDIDO: fora do escopo inicial]

Formato fechado. Leitura exige ODA (licença comercial paga) ou LibreDWG (GPL, não usar integrado). Caminho do usuário: "Salvar como DXF" no AutoCAD (gratuito e confiável). Reavaliar se muitos usuários pedirem; opções: licença ODA ou conversor externo, após ler os termos de redistribuição. [VERIFICAR]

## Menus únicos de Importar e Exportar [DECIDIDO, ADR-036]

- Um botão **Importar** e um **Exportar**, cada um com a lista de formatos e, abaixo, as opções do formato escolhido.
- A lista mostra **só os formatos que funcionam** na versão instalada; nada de "em breve".
- Cada formato é um importador/exportador **registrado** (como ferramentas e elementos), sem `switch` central.
- Arrastar um arquivo para a janela abre a importação do formato dele.
- MVP:
  - **Exportar:** PDF, DXF, PNG, JPEG, glTF/OBJ, SKP.
  - **Importar:** DXF, imagem (PNG, JPEG), glTF/OBJ, SKP.
- DWG e IFC não aparecem até existirem.

## SketchUp: importação e exportação no MVP pelo OpenSKP [DECIDIDO, ADR-037 e ADR-040]

O formato .skp é fechado e não documentado. Há duas formas de ler e gravar: o SDK oficial da Trimble ou uma biblioteca aberta feita por engenharia reversa.

- **Caminho principal: OpenSKP** (MIT, TypeScript, sem SDK; npm `openskp`).
  - Lê SketchUp 3 até 2020 (formato clássico) e 2021+ (formato novo). Confirmado com arquivos reais até o 2025; 2026 só com arquivos sintéticos. [VERIFICAR com arquivo real]
  - Grava no formato 2017 (abre em qualquer SketchUp 2017+) e no formato 2021+.
  - Lê geometria, componentes, grupos, camadas, materiais, texturas, textos, cotas, arcos e cenas; converte para glTF/OBJ.
  - Roda num **worker isolado** (SEC-21), com limite de tamanho, progresso e cancelamento. Referência de desempenho publicada: 18 MB em cerca de 4 s; 113 MB em cerca de 34 s com 8 a 16 GB de memória; 294 MB falha. O limite padrão fica bem abaixo disso. [VERIFICAR no M0-A4]
  - Fica atrás de um adaptador (`SkpReader`/`SkpWriter`), com **versão fixada**; trocar a biblioteca mexe só no adaptador.
  - Testada a cada atualização com um corpus de arquivos .skp reais (fora do git).
  - Exige Node >= 22.12: confirmar com a versão do Electron. [VERIFICAR]
- **Rota de segurança: glTF/OBJ**, sempre disponível para importar e exportar. Confirmar quais formatos cada versão do SketchUp lê/escreve. [VERIFICAR]
- **Plano B: SDK oficial da Trimble.** Não está disponível para download público; o acesso depende de pedido em https://developer.trimble.com/docs/sketchup/tools/sdk, sem prazo, e pode ser revogado. O autor pede acesso; nada espera por ele. Se usado, roda num processo auxiliar nativo (SEC-26).
- **Implementado no M4.11 (2026-12-23, ADR-052):** Arquivo > Importar SketchUp vira um objeto 3D (malha num anexo, contorno em planta calculado no worker), no lugar onde estava no arquivo; Arquivo > Exportar SketchUp grava o 3D do projeto (fases existente e nova) com um grupo e um material por categoria. Limites: 64 MiB por arquivo, 500 mil triângulos, 256 grupos. Falta o autor abrir no SketchUp um arquivo exportado e testar o corpus real (`skp/`).
- **Teste M0-A4 (feito em 2026-12-21, ADR-042):** um .skp real do SketchUp 2026 lido em 0,15 s e um .skp 2021+ gravado; mais versões e arquivos grandes no M4.11.
- **Importar SKP -> componente**: grupos/componentes, malhas, materiais e texturas, unidade de origem. Vira `ComponentInstance` ou `GenericSolid`, **não** vira paredes inteligentes. Aproveitável como mobília e objetos.
- **Exportar para SKP**: modelo -> malhas agrupadas por categoria/tipo, com materiais. Via única; não há ida e volta editável. Grupos viram componentes e algumas texturas especiais são aproximadas.
- **Jurídico:** engenharia reversa para interoperabilidade deve ser confirmada com advogado antes de vender (M6); marca SketchUp só de forma descritiva (R15). [VERIFICAR]
- Aviso de conteúdo: modelos do 3D Warehouse têm termos próprios; não distribuímos nem incluímos esse conteúdo na biblioteca.

## PDF e imagens

- **Exportar PDF vetorial** de pranchas (MVP): escala exata, texto como texto, linhas com espessura real. Alimentado pela lista de primitivas 2D ([05](05-geometry-and-rendering.md)). Fallback raster para estilos com texturas pesadas.
- **PNG** das vistas e da 3D (MVP).
- **Importar PDF e imagens como base (underlay)**: com calibração de escala (clicar dois pontos e informar a distância). PDF via pdf.js (V1); imagens (MVP).

## glTF / OBJ (MVP)

Importar para a biblioteca de componentes (com escala/unidade e materiais). Exportar a cena 3D.

**Implementado no M8 (ADR-063) [DECIDIDO]:** Arquivo › Importar modelo lê GLB (glTF binário) até 32 MiB por um leitor próprio em worker: contêiner, schema e limites conferidos; `uri` externa e extensões que pedem decodificador (Draco, meshopt, Basis) recusadas. O GLB fica no projeto como anexo e entra como objeto da biblioteca, com contorno em planta calculado das caixas dos acessores. glTF com arquivos separados e OBJ ainda não. Exportar glTF continua pendente.

## Objetos 3D importados em planta, corte e elevação [DECIDIDO, ADR-036]

Vale para SKP, glTF e OBJ.
- **Na importação:**
  - limites de tamanho e de número de triângulos;
  - simplificação automática da malha (decimação) para o 3D ficar leve;
  - conferência de escala e unidade.
- **Representação 2D (propriedade "Representação em planta"):**
  - **Contorno automático (padrão):** silhueta externa da projeção de cima, simplificada. É calculada uma vez num worker e guardada. Corte e elevação usam a projeção naquela direção.
  - **Retângulo envolvente:** usado automaticamente se o contorno falhar ou o objeto passar do limite.
  - **Símbolo 2D próprio** (bloco DXF ou desenho livre): V1.
- **Parâmetros:** o objeto importado é geometria fixa. Edita-se posição, rotação, escala (uniforme ou por eixo), material por grupo e "mostrar em". Parametrização de verdade fica nos elementos nativos (marcenaria, esquadrias).


## IFC [DECIDIDO: não planejado]

O público-alvo quase não usa. O modelo usa categorias compatíveis com IFC (parede, laje, porta...) para manter a exportação barata no futuro (candidata: web-ifc).

## Princípios gerais de importação

- Todo parser externo roda em **worker ou processo auxiliar**, com limites de tamanho e tempo.
- Arquivo importado nunca altera o modelo sem passar por comando (desfazer funciona).
- Relatório de importação: o que foi convertido, aproximado ou ignorado.
- Corpus de teste com arquivos reais de cada origem (AutoCAD, SketchUp, versões diferentes).
