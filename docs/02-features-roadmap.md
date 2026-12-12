# 02 - Funcionalidades e roadmap

Complexidade: B baixa, M média, A alta. Risco: onde pode dar errado. "Dep." é o que precisa existir antes.

## Faixas [DECIDIDO a estrutura; o conteúdo de cada faixa é PROPOSTO]

- **MVP**: núcleo que torna o produto utilizável de ponta a ponta (desenhar, modelar, documentar, exportar).
- **V1**: diferenciais comerciais. Lançamos **MVP + V1 juntos**.
- **V2**: pós-lançamento, guiado por demanda real.
- **Futuro**: ambicioso, avaliado depois. Nada foi removido por ser difícil; está só sequenciado.

### Mínimo vendável (marcos internos) [PROPOSTO]

Para reduzir o risco de lançar tudo de uma vez, o trabalho é cortado em marcos. Cada marco é utilizável por você e por testadores:

Subentregas detalhadas, em ordem, em [12-implementation-plan.md](12-implementation-plan.md).

| Marco | Entrega | Critério de "pronto" |
|---|---|---|
| M0 | Spikes técnicos + fundação (repositório, `core`, arquivo SQLite, i18n, casca desktop, esqueleto andante) | Abrir o app, desenhar uma linha, desfazer, salvar, reabrir, com CI e segurança do Electron em teste |
| M1 | Núcleo 2D: ferramentas, snaps, modificar, DXF/PDF | Desenhar uma planta 2D e exportar DXF e PDF |
| M2 | BIM básico: níveis, paredes, aberturas, lajes, ambientes, 3D, fases | Modelar uma casa simples e ver planta + 3D sincronizados |
| M3 | Documentação: cortes, elevações, estilos, cotas, pranchas, quantitativos | Gerar um conjunto de pranchas PDF de um projeto real |
| M4 | **Fim do MVP**: normas contextuais, biblioteca base, polimento, beta fechado | Usável por um testador externo sem ajuda |
| M5 | V1: marcenaria, SKP, humanizado, i18n extra | Versão candidata a lançamento |
| M6 | **Comercialização**: contas, licença, pagamento, landing, instalador assinado, LGPD | Assinar, instalar e usar funciona ponta a ponta |

Ponto de atenção: o intervalo entre M4 e M5 é o momento natural de colocar usuários reais para testar. Mesmo com o lançamento conjunto decidido, recomendo beta fechado em M4. Contas, licença e pagamento só entram no M6, por decisão do autor.

### Candidatos a corte se o prazo apertar [PROPOSTO, nada foi cortado]

Escopo MVP + V1 é grande para um desenvolvedor. Ordem sugerida de adiamento, do menos ao mais doloroso:

1. Estilo "Apresentação" e idiomas EN/ES: V1 para V2.
2. Verificação de inconsistências e gestão de projeto: V1 para V2.
3. Exportar para SKP (manter a importação, que traz as bibliotecas dos usuários).
4. Elevações com remoção **exata** de linhas ocultas: no MVP, versão simplificada.
5. Coberturas e rampas: MVP para V1 (o foco inicial é interiores e reforma).
6. Marcenaria paramétrica: V1 para V2 (**último recurso**, é diferencial).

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
| Escadas (reta, L, U) e rampas | MVP | M | Parâmetros | - |
| Coberturas simples (uma/duas águas) | MVP | M | Geometria | - |
| Coberturas complexas (múltiplas águas, mansarda) | V2 | A | Straight skeleton | Alto |
| Modelagem livre (push/pull, grupos, componentes) em versão básica | MVP | A | Malha editável | **Alto** |
| Modelagem livre completa (siga-me, intersecção, suavização) | V1 / V2 | A | | |
| Materiais (cor + textura), câmeras/cenas salvas, sombra simples | MVP | M | Three.js | - |
| Componentes paramétricos personalizados (editor limitado) | V1 | A | Motor de parâmetros | |
| Sincronização 2D/3D (vistas derivadas do modelo) | MVP | A | Núcleo | **Alto**: ver [05](05-geometry-and-rendering.md) |

### Documentação técnica

| Funcionalidade | Faixa | Compl. | Dep. | Risco |
|---|---|---|---|---|
| Planta baixa, planta de forro | MVP | M | Vistas | - |
| Cortes e elevações derivados do modelo | MVP | A | Manifold slice/project | **Alto**: linhas ocultas |
| Fases: existente / demolir / novo e vistas de demolição/construção | MVP | M | Modelo | - |
| Pranchas: carimbo, viewports com escala, múltiplas folhas | MVP | M | PDF | - |
| Legendas, etiquetas (tags) de ambiente/porta, norte, escala gráfica | MVP | M | Anotações | - |
| Estilos gráficos / plantas inteligentes (técnico, executivo) | MVP | M | Vistas | - |
| Estilos humanizado e apresentação (pisos texturizados, mobília em vista superior) | V1 | M | Render de componente | - |
| Estilo conceitual (traço manual) | V2 | M | | |
| Editor de carimbo/templates de prancha | V1 | M | | - |
| Revisões e histórico de prancha | V1 | B | | - |
| Quadros de áreas, esquadrias, acabamentos | MVP | M | Schedules | - |

### Biblioteca e marcenaria

| Funcionalidade | Faixa | Compl. | Dep. | Risco |
|---|---|---|---|---|
| Biblioteca base (esquadrias, louças, mobília básica, texturas) | MVP | M | Licenças dos ativos | **Conteúdo** |
| Pacotes de conteúdo atualizáveis | V1 | M | Backend | - |
| Marcenaria paramétrica simples (dimensões, portas, prateleiras, gavetas, gera 2D/3D/isométrico) | V1 | A | Motor de parâmetros | Escopo |
| Marcenaria avançada (lista de corte, ferragens, plano de corte, exportação para fábrica) | V2 | A | Marcenaria simples | |

### Interoperabilidade

| Funcionalidade | Faixa | Compl. | Dep. | Risco |
|---|---|---|---|---|
| DXF import/export | MVP | M | | Fidelidade |
| PDF export | MVP | M | | |
| Imagens import (base) e export (PNG de vistas) | MVP | B | | |
| glTF/OBJ import para biblioteca | MVP | B | Three.js loaders | - |
| SketchUp (SKP) import/export | V1 | A | SDK Trimble | Licença, SDK nativo |
| DWG direto | Futuro | A | ODA (comercial) | Licença |
| IFC | Futuro | A | web-ifc | Baixa demanda do público |

### Normas, terreno, quantitativos

| Funcionalidade | Faixa | Compl. | Dep. | Risco |
|---|---|---|---|---|
| Fichas contextuais de normas por ambiente/elemento (base curada, offline) | MVP | M | Pacote de regras | **Conteúdo** e responsabilidade |
| Ficha de terreno manual (TO, CA, TP, recuos) com verificação | MVP | M | Modelo | Regras de área computável variam |
| Lista "o que falta pesquisar e onde" por projeto | MVP | B | Pacote de regras | - |
| Tabelas de quantitativos exportáveis (CSV/XLSX), preços preenchidos pelo usuário | MVP | M | Schedules | - |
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
| IA (comandos, análise), BYOK opcional | Futuro | A | Camada de comandos | Custo |
| Zoneamento municipal estruturado | Futuro | A | Dados | 5.570 municípios |
| Colaboração em tempo real | Futuro | A | Modelo | |
| Orçamento com bases de preço | V2 | M | | |
| Renderização avançada (path tracing) | Futuro | A | | |
| API/plug-ins | Futuro | A | | |
