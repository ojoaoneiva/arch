# 07 - Domínio: documentação, normas, marcenaria, quantitativos, biblioteca

## Documentação técnica [PROPOSTO]

**Vistas**: planta baixa, planta de forro, cortes, elevações e 3D, todas derivadas do modelo. Planta de demolição e construção = vistas filtradas por **fase** (existente / demolir / novo), com estilo gráfico próprio (ex.: demolição tracejada, novo em traço cheio).

**Anotações**: cotas (linear, alinhada, angular, raio, nível/cota altimétrica), textos, etiquetas (tags) de ambiente (nome + área) e de esquadria, legendas, símbolos, norte, escala gráfica, marcadores de corte/elevação ligados à vista correspondente.

**Pranchas**: carimbo com variáveis (projeto, cliente, data, escala, revisão), viewports com escala por vista, múltiplas folhas, formatos A0 a A4 e personalizados. Exportação em PDF vetorial. Padrões de apresentação de desenho (formatos de folha, escalas, representação) seguem normas ABNT relacionadas [VERIFICAR quais e quais edições antes de embutir valores].

**Carimbo** (ADR-030): toda prancha nasce com um carimbo pré-configurado; o usuário o edita clicando nele (campos, divisões desenhadas, logo). Detalhes de interação em [08](08-ux-ui.md) seção 2.2.

**Cotas de nível** (ADR-030): ficam no mesmo botão das demais cotas. [VERIFICAR] representação em planta e em corte/elevação segundo a norma de representação, sem reproduzir texto de norma.

**Tabelas (schedules)**: ambientes e áreas, esquadrias, acabamentos, quantitativos; ver abaixo.

**Escala de anotação**: textos, cotas e símbolos têm tamanho definido em **milímetros de papel** (ex.: texto de 2,5 mm), não em milímetros do modelo; o app multiplica pela escala da vista, de modo que o texto sai com o mesmo tamanho em 1:50 e 1:100. Vale para tela e PDF.

**Fontes**: usar fontes de licença livre (ex.: família OFL) embutidas no app e no PDF, para o texto sair igual em qualquer máquina. As fontes SHX do AutoCAD são proprietárias: na importação de DXF são substituídas por uma fonte equivalente e o relatório de importação avisa.

**Templates de projeto**: arquivos `.grafita` marcados como modelo, contendo níveis, tipos de parede/porta, estilos gráficos, carimbos, camadas e fases padrão (Interiores, Reforma, Residencial, Comercial). O usuário cria os próprios. É o que torna o início rápido ("sem setup").

### Estilos gráficos / plantas inteligentes [PROPOSTO]

Um **estilo gráfico** define, por categoria de elemento e por situação (corte vs projeção): espessura e tipo de linha, cor, preenchimento/hachura (por material), preenchimento de ambientes, fundo, estilos de texto e cota.

Predefinições:

| Estilo | Faixa | Descrição |
|---|---|---|
| Técnico P&B | MVP | Linhas e hachuras padrão de projeto |
| Executivo | MVP | Mais detalhe, cotas completas, tags |
| Humanizado | V1 | Pisos com textura, mobília em vista superior (gerada automaticamente da vista de topo do componente 3D, em cache), sombra suave |
| Preto e branco (nome provisório) | M10 | Fundo branco, linhas pretas finas, cortado em preto cheio; tomou o lugar do Apresentação, com o mesmo valor salvo ([14](14-visualization-3d.md) seção 20, ADR-076) |
| Suave (nome provisório) | M10 | Fundo cinza bem claro, cortado em branco com contorno cinza, móveis quase brancos, sem hachura nem sombra ([14](14-visualization-3d.md) seção 21, ADR-077) |
| Sálvia (nome provisório) | M10 | Terreno cinza-esverdeado, construção quase branca, contorno do corte quase preto, móveis em cinza médio, pavimentos de baixo apagados ([14](14-visualization-3d.md) seção 22, ADR-078) |
| Brutalista | M10 | Papel creme, corte preto contínuo, tons em hachura de linhas, corte com perspectiva; também no 3D ([14](14-visualization-3d.md) seção 17, ADR-073) |
| Jardim (nome provisório) | M10 | Arquitetura branca com linha fina, vegetação ilustrada em verdes, entourage; também no 3D ([14](14-visualization-3d.md) seção 18, ADR-074) |
| Monocromático (nome provisório) | M10 | Linhas, faces e textos em tons de uma cor; azul por padrão, trocável no projeto ou na vista; também no 3D ([14](14-visualization-3d.md) seção 19, ADR-075) |
| Conceitual (traço à mão) | V2 | Linhas com variação |

Os estilos do M10 estão implementados desde 2026-12-29; os nomes provisórios esperam o autor.

O usuário pode duplicar e personalizar estilos e salvá-los em templates.

**Textos e penas por escala [PROPOSTO, ADR-058; valores VERIFICAR com o autor]:** textos com altura fixa no papel (2,5 mm textos e cotas; 3,5 mm nomes de ambiente e subtítulos; 5 mm títulos) e penas por categoria e escala conforme a tabela da ADR-058, aplicadas na tela, nas pranchas e no PDF.

### Referências de estilo do autor (Fase 4.0) [PROPOSTO]

Seis referências de documentação viram **modelos de estilo** a perseguir. O que cada uma exige do produto:

| Referência | Traços do estilo | O que exige |
|---|---|---|
| Planta técnica com tinta cobre | Paredes pretas, fundo quente com textura de piso (espinha de peixe), anotações e linhas de chamada em cobre, caixas de medidas | Hachuras/texturas por material, cor de anotação por estilo, chamadas (leaders) com ponto, rótulos em caixa |
| Planta térrea com legenda numerada | Paredes pretas grossas, mobília em traço fino, ambientes numerados, legenda bilíngue, escala gráfica, norte, marcadores de corte, piscina em azul | **Legenda numerada de ambientes gerada do modelo**, escala gráfica, destaque de cor por ambiente |
| Prancha executiva de marcenaria | Vistas internas cotadas em cadeias, chamadas em vermelho escuro, detalhes em círculo (lupas), isométrica, carimbo completo | Cotas em cadeia, chamadas com texto longo, bolhas de detalhe com escala própria, vista isométrica na prancha (V1 com marcenaria) |
| Diagrama de volumes | Lajes brancas em fundo preto, terreno em verde, contorno fino | Estilo de massa conceitual com fundo e cor por categoria |
| Planta de apresentação em negativo | Fundo cinza-azulado, traços brancos finos, hachuras em tons | Estilo com fundo escuro e linhas claras |
| Axonométrica explodida por pavimentos | Pavimentos separados verticalmente, legenda por nível | **Vista axonométrica explodida** (candidata V1) |

Consequências: o motor de estilos precisa cobrir **fundo, cor por categoria, texturas de piso, cor e fonte de anotação, estilo de chamada, e legendas automáticas** desde o início, e não só espessura de linha.

## Projeto executivo de referência (M12) [DECIDIDO o objetivo, 2026-12-31; não implementado]

Cinco pranchas de um apartamento, enviadas pelo autor, que servem de gabarito para os filtros do executivo. Folha A2, conferida pelas cotas nas escalas 1:50 e 1:25. Nomes, endereço, responsável e logo não entram aqui nem no repositório (ADR-086). Subentregas no [12](12-implementation-plan.md) M12.

### Pranchas

| Prancha | Vistas | Escala | Outros |
|---|---|---|---|
| E105 | Planta de revestimentos; planta baixa pós-reforma | 1:50 | tabela de revestimentos com metragem; legenda de etiquetas; aviso |
| E106 | Luminotécnica cotas; luminotécnica layout | 1:50 | duas observações |
| E107 | Planta de forro; planta elétrica | 1:50 | legendas elétrica e de forro |
| E108 | Planta da cozinha; vistas B1 a B6; detalhe da sanca invertida | 1:25; detalhe 1:10 | carimbo com escala "Como indicado" |
| E110 | Plantas do lavabo e do sanitário da suíte 1; vistas A1, A2, E1, E2 e E3; cinco detalhes | 1:25; detalhes 1:5 | cotas angulares nas vistas do lavabo |

Na E108, B1 mostra as frentes fechadas e B4 a mesma parede com o interior à mostra. B3 e B6 repetem o par do outro lado. Isso pede uma opção "esconder portas e frentes" na vista.

### Filtro de cada planta

**N** normal, **M** meio-tom, **–** oculto. Lido das pranchas; é o conteúdo dos modelos de vista do M12.1.

| Categoria | Revestimentos | Planta baixa | Forro | Elétrica | Lum. layout | Lum. cotas |
|---|---|---|---|---|---|---|
| Paredes, pilares, shafts | N | N | M | M | M | M |
| Portas e janelas | N | N | M | M | M | M |
| Códigos de esquadria | N | N | – | N | – | – |
| Nome e área do ambiente | N | N | N | N | N | N |
| Pé-direito e nível do piso | N | N | só pé-direito | N | só pé-direito | só pé-direito |
| Paginação do piso | N | M | – | M | – | – |
| Etiquetas de revestimento, rodapé, soleira, início do piso | N | – | – | – | – | – |
| Marcenaria e bancadas | M | M | – | – | – | – |
| Louças, metais, eletrodomésticos | – | M | – | – | – | – |
| Forro, sanca, cortineiro | – | – | N, em cores | – | M | M |
| Projeções (viga, forro) | N | N | – | N | – | – |
| Projeção do ar-condicionado cassete | – | – | M | M | – | – |
| Luminárias e fitas | – | – | M | – | N | N |
| Interruptores | – | – | – | N | N | N |
| Tomadas e demais pontos | – | – | – | N | – | – |
| Pontos de alimentação de luz | – | – | – | – | N | N |
| Cotas | N | N | N | N | poucas | N |
| Chamadas | poucas | especificações | comprimentos e áreas | alturas e cargas | especificações | só alimentação |

### Padrão gráfico
- Textos e chamadas em vermelho escuro; cotas em preto; elétrica e fitas de LED em azul; "a demolir" em vermelho.
- Chamada: ponto cheio na ponta, linha reta com uma quebra, texto alinhado em coluna fora do desenho.
- Cotas: ponto e traço nas pontas, metros com duas casas; nos detalhes, centímetros com uma casa.
- Vistas internas: cortado em preto cheio, marcenaria em cinzas conforme o acabamento, bancada com hachura inclinada, sombra leve, abertura em linha tracejada.
- Forro: tabica rosa, sanca amarelo claro, dois tipos de cortineiro em bege e marrom, rodateto ciano, MDF ripado, gesso pontilhado.
- Rodapés em linha grossa: magenta e azul, um por tipo.

### Ambientes lidos nas pranchas

| Ambiente | Área (m²) | Pé-direito (m) | Nível (m) |
|---|---|---|---|
| Suíte 1 | 10,33 | 2,50 | 0,00 |
| Sanitário da suíte 1 | 2,77 | 2,30 | -0,02 |
| Circulação | 1,49 | 2,50 | 0,00 |
| Suíte 2 | 8,32 | 2,50 | 0,00 |
| Sanitário da suíte 2 | 5,16 | 2,30; box 2,20 | -0,02; box 0,05 |
| Cozinha | 8,27 | 2,50; serviço 2,45 | -0,02 |
| Sala de estar e jantar | 19,46 | 2,50 | 0,00 |
| Varanda gourmet | 11,90 | 2,35 | 0,00 |
| Lavabo | 1,66 | 2,30 | -0,02 |
| Área técnica | 1,61 | 2,35 | -0,02 |

**Valores que não batem entre as pranchas** (o modelo terá um só; o autor decide): pé-direito da circulação, 2,50 na E105 e 2,55 na E106 e na E107; projeção do forro da cozinha, 2,45 na E105 e 2,47 na E107; lavabo, 2,30 no ambiente e 2,50 na nota do forro; cozinha, 8,27 m² no ambiente e 9,74 m² na nota do piso; sinal do nível do box da suíte 2, a conferir.

### O que o software já tem
Símbolos de tomada, interruptor, quadro, ar-condicionado, dados, TV, campainha, HDMI, spots, pendente, painel, arandela, trilho, fita e perfil; planta de forro básica; códigos de revestimento por ambiente e legenda com metragem; carimbo e PDF vetorial A2; fases; armário paramétrico com detalhamento. As lacunas estão nas subentregas do M12.

## Normas e referências [PROPOSTO; conteúdo VERIFICAR]

Objetivo: **lembrar e orientar**, nunca "aprovar". Sem IA, sem texto de normas reproduzido.

### Pacote de regras (`RulePack`)

Dados por jurisdição, versionados e entregues como conteúdo atualizável. Cada entrada:

```jsonc
{
  "id": "br.accessibility.ramp.max-slope",
  "subject": ["Ramp"],               // tipo de elemento ou ambiente
  "title": "Inclinação máxima de rampa",
  "value": { "type": "percent", "max": 8.33 },   // exemplo ilustrativo, VERIFICAR na fonte
  "condition": "…",                  // quando se aplica
  "reference": { "standard": "NBR 9050", "section": "…", "edition": "…" },
  "note": "Resumo em palavras próprias",
  "researchHint": "Conferir exigências do município e do corpo de bombeiros",
  "lastReviewed": "AAAA-MM-DD"
}
```

### Comportamento na interface

- Selecionar um ambiente (ex.: banheiro), rampa, escada ou porta mostra a **ficha contextual**: requisitos típicos, referência (norma e seção) e o que conferir.
- Verificações simples e **avisos suaves** (ex.: espelho e piso de escada fora de faixa usual), nunca bloqueio.
- Aviso permanente: o software apoia e não substitui o responsável técnico nem a aprovação do órgão competente.

### "O que falta pesquisar" por projeto

Lista gerada pelo tipo de projeto: plano diretor/zoneamento e código de obras do município, corpo de bombeiros, vigilância sanitária (comerciais), concessionárias, regras de condomínio, registro de responsabilidade técnica (RRT/ART). Cada item aponta onde buscar. [VERIFICAR itens por tipologia]

### Ficha do terreno (manual)

O usuário informa área do lote, zona, taxa de ocupação (TO), coeficiente de aproveitamento (CA), taxa de permeabilidade (TP), recuos e gabarito. O app calcula os valores do projeto e compara. **Quais áreas contam para CA/TO varia por município**: o usuário marca o que é computável (padrão sugerido simples). Resolve o problema dos 5.570 municípios sem base de dados municipal.

### Fontes e direitos autorais

- Normas ABNT são vendidas e protegidas: guardamos **valores, referência (norma/seção/edição) e resumos próprios**, não o texto.
- Legislação federal e muitas leis/decretos são públicos: link para a fonte oficial.
- Montagem do conteúdo: pesquisa manual e curada, com data de revisão, feita como parte do trabalho de conteúdo (não é código). Lista inicial de normas a pesquisar [VERIFICAR]: acessibilidade (NBR 9050), desempenho de edificações (NBR 15575), saídas de emergência (NBR 9077), representação de projetos (NBR 6492), elaboração de projetos de edificações (NBR 13532).

## Marcenaria paramétrica (MVP, ADR-029) [DECIDIDO no M4, ADR-051]

**Implementado no M4 (2026-12-23):** armário como trecho de módulos (elemento `joinery`), com chapas, planta, 3D, plano de corte e prancha de detalhamento gerados dos parâmetros; seis módulos prontos e cinco materiais na biblioteca. Ficam para depois: caixas de gaveta e ferragens no plano de corte, fita de borda, bolhas de detalhe e chamadas, módulos empilhados num só elemento. O texto abaixo é a definição original.

Versão simples, conforme definido: o usuário informa dimensões gerais, quantidade de módulos/vãos, portas (abrir/correr), prateleiras, gavetas, rodapé, espessura de chapa; o app gera:

- 3D (cada chapa como sólido), planta e elevação 2D, vistas de detalhe e isométrico padrão.
- Lista de peças (cortes), que alimenta quantitativos.
- O usuário pode **editar sobrescrevendo parâmetros** de módulos e peças.

Base técnica: o **motor de componentes paramétricos** do MVP (também usado por portas, janelas e escadas): definição JSON de parâmetros + expressões seguras + gerador de geometria em TypeScript. Marcenaria V1 é um conjunto de definições sobre esse motor. Marcenaria avançada (ferragens, plano de corte, exportação para fábrica) fica na V2.

## Quantitativos [DECIDIDO]

- Tabelas filtradas por categoria, tipo, nível e fase; agrupamento; colunas vindas de parâmetros e campos calculados (área, volume, comprimento, contagem); totais.
- Áreas líquidas (ex.: parede menos aberturas), áreas de ambientes, acabamentos por ambiente.
- Coluna de **preço unitário preenchida pelo usuário**, total calculado; exportar CSV/XLSX.
- Bases de preço (ex.: SINAPI) só na V2, após verificar termos de uso e formato.

## Biblioteca de componentes [PROPOSTO; conteúdo do M8 DECIDIDO]

- **MVP**: biblioteca base pequena e curada: esquadrias paramétricas, louças e metais, mobília básica, texturas de acabamentos. A maior parte é **paramétrica própria** (sem direitos de terceiros).
- Ativos prontos só com licença clara (domínio público/CC0 ou autoria própria). Cada ativo registra sua licença no manifesto do pacote. Fontes candidatas de conteúdo aberto: Poly Haven, ambientCG (texturas) [VERIFICAR termos].
- **Política de ativos [PROPOSTO, ADR-059; o autor revisa no PR]:**
  - Dentro do app só entram ativos CC0 ou MIT, embutidos no pacote e registrados no doc 05:
    - texturas procedurais próprias;
    - ~~árvores do ez-tree (MIT)~~ (removidas, ADR-065); vegetação só criada pelo autor (plantas novas no Blender, ADR-087).
  - Nada é baixado em tempo de uso.
  - Quixel Megascans/Fab, BlenderKit e Sketchfab ficam fora do pacote: as licenças deles não deixam claro, ou proíbem, a redistribuição dentro de outro produto.
  - O usuário pode importar o que tiver licenciado (glTF/SKP).
  - **Vegetação (ADR-065, ADR-067):** só plantas que o autor cria, de qualquer clima, com imagens próprias, CC0 ou desenhadas por script. Plantas novas seguem o pipeline do Blender ([05](05-geometry-and-rendering.md), ADR-087); já há três: coqueiro alto, árvore tropical e bananeira alta. As demais usam o método dos cartões. Inseridas pela ferramenta Figuras (miniatura por variante). Hoje, 14 espécies com 3 variantes cada: palmeiras (coqueiro, *Beccariophoenix*, areca-bambu, licuala), árvores (fícus, tipuana, oliveira, carvalho, pândano), arbustos (dracena-vermelha, buxinho) e plantas (bananeira, bromélia guzmânia, orelha-de-cordeiro). Os modelos do Poly Haven saíram em 2026-12-27, inclusive móveis e luminárias.
  - **Forrações do terreno (ADR-066):** grama-bermuda, grama alta e musgo como materiais da categoria `ground-cover`, escolhidos em "Cobertura do terreno" no terreno.
- **Biblioteca de conteúdo do M8 [DECIDIDO, ADR-062; modelos substituídos pela ADR-067: hoje só as 14 plantas do autor]:** 147 materiais PBR, 121 modelos 3D (vegetação, mobiliário, iluminação, decoração, paisagismo, urbanos) e 7 espécies geradas, todos CC0, MIT ou próprios, embutidos no app. Categorias, medidas e licenças no [14](14-visualization-3d.md) seção 6 e no [05](05-geometry-and-rendering.md). Espécies brasileiras: ipê-amarelo e ipê-roxo (floridos), coqueiro, palmeira-imperial, areca; jacarandá-mimoso do Poly Haven. Alturas de montagem padrão (VERIFICAR por projeto): tampo de mesa 750 mm, centro de peça de parede 1700 mm, forro 2600 mm.
- **V1**: pacotes de conteúdo entregues pelo servidor; catálogos de fornecedores nacionais somente com acordo formal.
- Usuário pode criar e salvar seus próprios componentes e importar glTF/OBJ/SKP.

### Mobiliário em planta: padrão gráfico [DECIDIDO 2026-12-22, referência do autor]

Referência: prancha "Biblioteca de blocos · mobiliário 2D (planta baixa)" enviada pelo autor. A imagem fica fora do repositório, porque a origem e os direitos são desconhecidos; ela serve de padrão visual, não de conteúdo. Os rótulos da imagem têm erros e não valem como nomes; os nomes seguem o [glossário](00-glossary.md).

- **Traço:** vista de cima fiel, em proporção real. O contorno vem em cinza-escuro fino; os detalhes internos (almofadas, travesseiros, lençol dobrado, assento de cadeira) vêm em traço ainda mais leve. Nada de preenchimento escuro: o fundo é branco, e há um cinza muito claro no estofado.
- **Textura:** os tampos de mesa e as camas levam veio de madeira suave, como hachura leve; os tampos de pedra e as bancadas ficam lisos.
- **Conjuntos:** a mesa vem com as cadeiras no mesmo bloco (4, 6 ou 8 lugares; retangular, redonda, quadrada ou oval). A cama vem com os criados-mudos. A estação de trabalho vem com a cadeira.
- **Escala [PROPOSTO]:** o mesmo bloco serve a 1:50 e 1:100. A 1:100, os detalhes internos mais finos somem pelo estilo gráfico da vista (M3.2), sem um segundo bloco.
- **Paramétrico onde faz sentido [PROPOSTO]:** sofá (2, 3 ou 4 lugares, de canto), mesa (lugares e formato), cama (solteiro, casal, queen, king) e armário (largura) são um elemento com parâmetros, não um bloco por tamanho.
- **2D e 3D da mesma definição [DECIDIDO 2026-12-22, autor]:** todo bloco de mobiliário da biblioteca é uma família paramétrica. A definição descreve as peças em milímetros (tampo, pés, assento, encosto, colchão, cuba). Dela saem o símbolo da planta, no padrão gráfico acima, e o volume 3D, no padrão da vista 3D: um cinza por direção e aresta preta fina. Mudar um parâmetro muda os dois. Detalhes que só existem na planta, como o cabideiro do guarda-roupa ou a dobra do lençol, ficam como linhas de planta da própria família. As pranchas "Mobiliário em planta · referência do autor" e "Biblioteca de mobiliário · 2D e 3D paramétricos" do canvas de design mostram o catálogo abaixo com as medidas padrão e os parâmetros de cada família.
- **Catálogo da biblioteca v0 (M2.10) e v1 (M4.5), por ambiente:**
  - *Estar:* sofá 2/3 lugares, sofá de canto, sofá curvo, poltronas, poltrona com pufe, mesas de centro (retangular, redonda, oval), mesas laterais, rack e aparador, espreguiçadeira de estar (lounge).
  - *Jantar:* mesas de 4, 6 e 8 lugares (retangular, redonda, quadrada, oval) e banquetas.
  - *Dormitórios:* camas king, queen, casal e solteiro, bicama, beliche, closet e guarda-roupa, cômoda, penteadeira com banqueta, recamier.
  - *Escritório:* mesa de trabalho (reta, em L, de canto), cadeiras, estante, credenza, equipamentos (notebook, monitor).
  - *Cozinha e serviço:* cooktop de 4 e 5 bocas, cuba e bancada com cuba, geladeira, ilha com banquetas, forno e micro-ondas, máquina de lavar e secadora, tanque.
  - *Varanda e externa:* mesa externa com cadeiras, espreguiçadeira, mesa bistrô, poltronas de varanda, vasos de plantas.
