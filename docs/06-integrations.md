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

## SketchUp (V1) [PROPOSTO]

- **SDK oficial da Trimble**: biblioteca nativa em C, gratuita, Windows e macOS. Termos de uso e redistribuição a verificar antes de começar. [VERIFICAR]
- Rodará em um **processo auxiliar** (executável pequeno) chamado pelo app: isola falhas e licença.
- **Importar SKP -> componente**: grupos/componentes, malhas, materiais e texturas, unidade de origem. Vira `ComponentInstance` ou `GenericSolid`, **não** vira paredes inteligentes. Aproveitável como mobília e objetos.
- **Exportar para SKP**: modelo -> malhas agrupadas por categoria/tipo, com materiais. Via única; não há ida e volta editável.
- Compatibilidade de versões do SKP: o SDK lê formatos recentes e permite escolher a versão de saída. [VERIFICAR]
- Rota alternativa no MVP: importar glTF/OBJ e exportar glTF/OBJ para uso no SketchUp. Confirmar quais formatos cada versão do SketchUp lê/escreve. [VERIFICAR]
- Aviso de conteúdo: modelos do 3D Warehouse têm termos próprios; não distribuímos nem incluímos esse conteúdo na biblioteca.

## PDF e imagens

- **Exportar PDF vetorial** de pranchas (MVP): escala exata, texto como texto, linhas com espessura real. Alimentado pela lista de primitivas 2D ([05](05-geometry-and-rendering.md)). Fallback raster para estilos com texturas pesadas.
- **PNG** das vistas e da 3D (MVP).
- **Importar PDF e imagens como base (underlay)**: com calibração de escala (clicar dois pontos e informar a distância). PDF via pdf.js (V1); imagens (MVP).

## glTF / OBJ (MVP)

Importar para a biblioteca de componentes (com escala/unidade e materiais). Exportar a cena 3D.

## IFC [DECIDIDO: não planejado]

O público-alvo quase não usa. O modelo usa categorias compatíveis com IFC (parede, laje, porta...) para manter a exportação barata no futuro (candidata: web-ifc).

## Princípios gerais de importação

- Todo parser externo roda em **worker ou processo auxiliar**, com limites de tamanho e tempo.
- Arquivo importado nunca altera o modelo sem passar por comando (desfazer funciona).
- Relatório de importação: o que foi convertido, aproximado ou ignorado.
- Corpus de teste com arquivos reais de cada origem (AutoCAD, SketchUp, versões diferentes).
