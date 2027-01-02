# 04 - Modelo de dados BIM

Define o que é guardado, como muda e como é salvo. Detalhes de implementação ficam na Fase 5; aqui ficam as decisões estruturais.

## Convenções [PROPOSTO]

- **Unidade interna: milímetros**, ponto flutuante de 64 bits. Ângulos em radianos. Conversão só na exibição.
- Sistema de coordenadas destro, **Z para cima**; planta no plano XY.
- Tolerância geométrica global explícita (sugestão: 0,01 mm) usada em todas as comparações.
- Identificadores únicos estáveis (UUID) por elemento; nunca reutilizados.

## Entidades [PROPOSTO]

```
Project
 ├─ settings (unidades, jurisdição, idioma de documentos, fases)
 ├─ Levels
 ├─ Types      (WallType, SlabType, DoorType, WindowType, StairType, ...)  <- parâmetros compartilhados
 ├─ Elements   (Wall, Slab, Ceiling, Roof, Door, Window, Opening, Stair, Ramp, Room,
 │              Column/Beam*, Railing*, ComponentInstance, Cabinet*, GenericSolid)
 ├─ Materials, GraphicStyles
 ├─ Views      (Plan, CeilingPlan, Section, Elevation, 3D, Schedule)
 ├─ Annotations (Dimension, Text, Tag, Symbol, Legend, Hatch region, DetailLine, 2D CAD entities) - pertencem a uma Vista
 └─ Sheets     (TitleBlock, Viewports, Revisions*)
(* = V1 ou depois)
```

Princípios:

1. **Tipo vs instância** (como no Revit): editar o tipo "Porta 80x210" altera todas as instâncias; instâncias podem sobrescrever parâmetros pontuais. **Composição própria [PROPOSTO, ADR-035]**: a instância pode guardar uma cópia editada da composição do tipo (camadas da parede; folhas, aberturas e perfis da esquadria). Ela guarda a referência ao tipo de origem. "Salvar como tipo" promove a cópia a tipo novo; "Voltar ao tipo" apaga a cópia. Tudo isso por `Command` invertível. Quantitativos leem a composição efetiva (própria ou do tipo).
2. **A definição do elemento é paramétrica, não malha.** Parede = eixo (reta/arco) + tipo (camadas, espessura) + altura/nível base + fase. Porta = parede hospedeira + posição + tipo. A malha 3D e o contorno 2D são **derivados**.
3. **Exceção**: `GenericSolid` (modelagem livre) guarda a malha editável (estrutura half-edge) como definição, pois é a própria definição.
4. **Parâmetros tipados com unidade** (comprimento, ângulo, texto, inteiro, material, sim/não), com valor padrão e restrições.
5. **Relações explícitas**: hospedeiro (porta -> parede), nível, fase, ambiente (calculado). Relações são validadas pelo `core`.
6. **Anotações pertencem a vistas** (uma cota existe na planta A, não no modelo inteiro). Elementos 2D sem equivalente 3D (linhas de detalhe, DXF importado) são anotações de vista.
7. **Fases** (`Existing`, `Demolished`, `New`) são atributo de elemento; vistas de demolição/construção são **filtros** sobre fases. Importante para reformas, nosso público.
8. **Estilos gráficos** (espessura de linha por categoria, corte vs projeção, cores, hachuras por material, preenchimento de ambiente, fundo) são objetos do projeto aplicados a vistas. Plantas inteligentes = vistas + estilos; ver [07](07-domain.md).
9. **Cada tipo de elemento é uma definição registrada** (schema, parâmetros, geometria 3D, representação 2D, campos de propriedades e tabelas), conforme [03](03-architecture.md). Adicionar um tipo novo não exige alterar o núcleo.

**Campos do M11 [PROPOSTO, ADR-079 a 083]**, todos opcionais e sem migração:

- Elemento `pool`: contorno, profundidade, nível da água, borda, revestimento e aparência da água. O recorte do terreno e dos pisos é derivado.
- `device`: dados de luz (forma, abertura, borda, lúmens, temperatura ou cor, direção, alcance, quando acende, sombra). Ausentes, valem os do símbolo.
- `object3d.materials`: material do catálogo por grupo da malha importada, ou grupo oculto.
- Elementos ocultos: lista de ids na vista; a da planta do nível e a do 3D de trabalho ficam no projeto.
- Corte do 3D: plano visível e lado invertido.

**Pavimento tipo [PROPOSTO, ADR-055; M5C.8]:** um nível pode ter `repeats` (o nível de origem da série). Os elementos ficam só na origem; as repetições são derivadas em todas as vistas, no 3D e nos quantitativos. Editar em qualquer nível da série edita a origem; "Desligar da série" copia os elementos para o nível.

## Vistas, camadas e pranchas: o que o modelo guarda (ADR-030) [PROPOSTO]

- **Vista**: estilo gráfico, visibilidade por categoria, elementos ocultos nela, fase, modelo de vista aplicado, escala e nível de detalhe. Na vista 3D, também câmera (posição e projeção) e data/hora do sol.
- **Foto da vista 3D**: um comando que cria uma nova vista copiando esses valores; a partir daí as duas são independentes (desfazer remove a cópia).
- **Projeto**: norte (e, quando definidos, latitude e longitude).
- **Carimbo**: objeto editável (células e divisões, campos com variáveis, logo embutido no arquivo do projeto), com um padrão pré-configurado aplicado a cada prancha nova.
- **Revisões**: pertencem ao projeto, não só às pranchas. [ABERTO] relação com as versões nomeadas abaixo.
- **Implementado no M3 (ADR-050) [DECIDIDO]:** vistas (`View`: tipo planta, forro, corte ou elevação; modelo, estilo, escala, fases, categorias ocultas; linha e profundidade nos cortes) e pranchas (`Sheet`: número, nome, formato A0 a A4, revisão, data, vistas com o centro em mm de papel) são mapas do modelo, gravados nas tabelas `views` e `sheets` (schema 5). Os dados do carimbo (`ProjectInfo`) e a lista de revestimentos (`Finish`: código, tipo, descrição) ficam no projeto. Pontos elétricos e luminárias são o elemento `device` (sistema, símbolo, posição, rotação, altura, circuito, tensão, especificação).

- **Implementado no M4 (ADR-051, ADR-052) [DECIDIDO]:** marcenaria é o elemento `joinery` (posição, rotação, espelho, altura do piso, altura, profundidade, chapa, fundo, rodapé, altura de gaveta, material e a lista de módulos com largura, prateleiras, gavetas, portas e folhas); as chapas, a planta, o 3D e o plano de corte são derivados. A vista de detalhamento é o tipo `joinery`, que aponta para o elemento (`element`). Objetos importados do SketchUp são o elemento `object3d` (nome, anexo, posição, rotação, espelho, altura do piso, contorno e altura); os triângulos ficam num anexo `model/vnd.grafita.mesh` (formato binário "GMS1", validado na leitura). Sem migração: os dois são valores novos em campos que já existiam.
- **Implementado no M8 (ADR-062, ADR-063) [DECIDIDO]:** elemento `library-object` (modelo do catálogo de conteúdo ou anexo GLB do projeto, variante, posição, rotação, espelho, escala, elevação e semente da variação); anexo `model/gltf-binary`; `project.materials` (até 500 materiais importados: nome, anexos de cor, normal e rugosidade, tamanho em metros, rugosidade, metal e cor média), nomeados `asset:<id do anexo de cor>` nos campos de acabamento; ambiente com `ceilingMaterial`. Sem migração: tipo novo e campos opcionais.
- **Implementado no M10 (ADR-068 a ADR-078) [DECIDIDO]:** campos opcionais, sem novo `schemaVersion`; arquivos antigos abrem iguais.
  - Ambiente: `wetArea` (área molhada; ausente = pelo nome) e `wallMaterials` (id da parede → material), acima do `wallMaterial`.
  - Parede: `leftMaterial` e `rightMaterial`, os lados esquerdo e direito do eixo, fora dos ambientes; trocam ao espelhar.
  - Laje, piso, forro, pilar, fundação, mobiliário, porta e janela: `finish`, um material para o elemento.
  - Precedência numa parede: exceção no ambiente, `wallMaterial` do ambiente, lado da parede, cor do tipo. Apagar a parede tira as exceções dela no mesmo comando; desfazer devolve.
  - Vista 3D: `scene.level`, o pavimento isolado. Nível inexistente mostra todos.
  - Comando `element.lift-many` (`liftElements`): soma à altura própria de cada elemento, que a definição informa em `heightProp`. Porta ou janela movida sem a parede desliza por ela.
  - Projeto: `ink` (cor base `#rrggbb` e força do preenchimento do Monocromático); ausente = azul `#173289`, leve.
  - Vista 2D: `ink` (cor só nesta vista), `plainBackground` (imprime sem o fundo do estilo), `showBelow` (pavimentos de baixo), `people` (mostrar ou esconder pessoas) e `perspective` (`vanish`, ponto de fuga; `distance`, em mm). Sem `perspective`, o corte é ortogonal.
  - Vista 3D: `ink`, `people`, `links` (linhas entre pavimentos explodidos) e `lens` (abertura da lente, de 5 a 90 graus).
  - Estilos novos: `white`, `brutalist`, `garden` e `monochrome` no 3D; `soft`, `sage`, `brutalist`, `garden` e `monochrome` nas vistas 2D. `presentation` passa a ser o Preto e branco. Versões anteriores do app não abrem um arquivo que use um valor novo.
  - Elemento `entourage` (pessoas): figura, posição, giro, espelho, altura dos pés, escala e `onlyView` (só nesta vista). Fora dos quantitativos.

## Comandos, desfazer e versões [DECIDIDO a abordagem]

```ts
interface Command {
  type: string
  apply(model): ChangeSet        // devolve o que mudou
  invert(model, changes): Command // para desfazer
}
```

- Toda mudança é um comando; **transações** agrupam comandos (um arraste = uma entrada de desfazer).
- Pilha de desfazer/refazer ilimitada durante a sessão.
- **Versões nomeadas** ("Entrega 1", "Revisão cliente"): instantâneos completos e comprimidos dentro do mesmo arquivo, restauráveis. Estilo Revit simplificado, sem sincronização entre usuários.
- O log de comandos habilita no futuro auditoria, sincronização e (se algum dia) colaboração. Não será implementado agora, mas a arquitetura não impede.

## Formato de arquivo [DECIDIDO]

Referência: **Revit (.rvt) e Archicad (.pln) usam um único arquivo de projeto em formato binário próprio**, com cópia de trabalho, backups automáticos e recuperação. Copiamos esse modelo mental (o que o arquiteto já conhece), com tecnologia aberta e simples.

**Decisão: um único arquivo `.grafita` que é um banco SQLite.** (Extensão `.grafita`, ligada ao nome do produto, ADR-032.)

Por que SQLite (e não ZIP+JSON):
- **Um arquivo só**, portátil, igual à experiência do Revit/Archicad.
- **Gravações incrementais e atômicas** (transações): salvar projeto grande não reescreve tudo; falha no meio não corrompe.
- **Abre rápido** projetos grandes (carrega por vista/nível sob demanda).
- Domínio público, estável, com leitores em qualquer plataforma: serve ao futuro app de tablet/celular e a diagnóstico.
- Imagens, texturas e componentes importados ficam como blobs dentro do arquivo.

Estrutura lógica (tabelas, nomes ilustrativos):

```
meta            schemaVersion, appVersion, criado/alterado, configurações do projeto
elements        id, tipo, nível, dados (JSON validado por schema), revisão
types, views, sheets, materials, styles    mesma ideia
assets          id, nome, mime, blob (texturas, componentes, imagens base)
versions        id, nome, data, instantâneo comprimido (versões nomeadas)
```

Dados dos elementos ficam em JSON validado por Zod dentro de colunas; índices por tipo, nível e vista para consultar rápido.

### Salvar, cópia de trabalho e recuperação (modelo Revit simplificado)

1. **Abrir**: cria uma **cópia de trabalho** em pasta do app (apagada ao fechar, SEC-08). Todas as edições gravam nela, em transações.
2. **Falha ou queda de energia**: na próxima abertura o app oferece **recuperar** a cópia de trabalho. Autosave é "de graça".
3. **Salvar**: copia a cópia de trabalho para o arquivo do projeto de forma **atômica** (escreve em temporário e renomeia) e mantém **backups rotativos** (ex.: `projeto.grafita.bak1..3`).
4. **Fechar sem salvar**: descarta a cópia de trabalho, como no Revit.
5. **Salvar cópia limpa**: exporta sem histórico de versões, miniatura e metadados (ver [11](11-security-and-privacy.md), SEC-05). Implementado no M4.8 (ADR-052): arquivo novo só com o modelo atual, sem versões e sem anexos que nada usa, compactado; nunca por cima do projeto aberto.

### Regras

- `schemaVersion` obrigatório. Cadeia de **migrações** `vN -> vN+1`, com fixture de teste para cada versão publicada.
- Arquivo de versão mais nova que o app: abre em modo leitura ou recusa com mensagem clara, nunca corrompe.
- O arquivo é **entrada não confiável** (SEC-24): validado por schema, limites de tamanho, nada executável dentro.
- Só caminhos relativos e nenhum dado do sistema do usuário (SEC-05).
- Interface `ProjectStore` esconde o armazenamento (pacote `store`). Implementação desktop: **módulo SQLite embutido do Node (`node:sqlite`)**, escolhido no M0-B3: sem módulo nativo para recompilar no Electron e sem dependência nova; confirmado no M0-B6 (2026-12-22): o Electron 45.8.2 traz Node 24.24 e `node:sqlite` com SQLite 3.54.1 no processo principal. better-sqlite3 deixa de ser necessário. Navegador (SQLite WASM) para desenvolvimento/demo, depois.
- O formato é **documentado e estável**: ele é o ativo do usuário. Ferramenta de diagnóstico para exportar o conteúdo em JSON legível.
- Criptografia do arquivo por senha: V2, ver [11](11-security-and-privacy.md) seção G.

## Colaboração futura [DECIDIDO que não entra agora]

Fluxo estilo Revit simplificado, assíncrono: compartilhar arquivo e comentários na V2. IDs estáveis + log de comandos mantêm essa porta aberta.
