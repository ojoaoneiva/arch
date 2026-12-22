# 13 - Cronograma e acompanhamento de ritmo

Resumo do que entra no MVP e na V1, com data prevista e data real de cada entrega. Serve para ver, dia a dia, se o ritmo fecha os prazos. O detalhe de cada subentrega (aceite, testes) continua em [12-implementation-plan.md](12-implementation-plan.md); as decisões, em [decisions.md](decisions.md).

**Prazos [DECIDIDO, ADR-037]:** início em 2026-12-22, **MVP em 2026-12-31**, **V1 em 2027-01-06**.

## Como usar

1. Ao concluir uma subentrega (PR com merge), preencher **Real** com a data e marcar `[x]` no [12](12-implementation-plan.md).
2. No fim de cada dia, preencher uma linha no [registro diário](#registro-diário).
3. **Desvio** = Real − Previsto, em dias. Regra de ritmo:
   - desvio de 0 a 1 dia em um marco: seguir;
   - desvio de 2 dias ou mais em um marco, ou qualquer desvio num ponto de controle: aplicar a [ordem de corte](#candidatos-a-corte-nada-cortado) em vez de baixar a qualidade.
4. Pontos de controle: **2026-12-24** (fim do M0) e **2026-12-28** (fim do M2).

## Resumo dos marcos

| Marco | O que é | Previsto | Real | Desvio |
|---|---|---|---|---|
| Fase 4 | Design concluído | 2026-12-21 | 2026-12-21 | 0 |
| M0 | Spikes + fundação: repositório e CI, `core` com comandos e desfazer, arquivo SQLite, i18n, Electron seguro, layout, linha de ponta a ponta | 2026-12-24 | | |
| M1 | 2D e arquivos: desenho, snaps, modificar, camadas, cotas, DXF, PDF da vista | 2026-12-27 | | |
| M2 | BIM e 3D: níveis, paredes, portas/janelas, lajes, ambientes, vista 3D, fases, biblioteca v0 | 2026-12-28 | | |
| M3 | Documentação: cortes, elevações, estilos, anotações, pranchas, PDF vetorial | 2026-12-29 | | |
| **M4 = MVP** | Marcenaria paramétrica e modular, detalhamento automático, templates, biblioteca v1, SketchUp, polimento | **2026-12-31** | | |
| **M5 = V1** | Terreno, tabelas e quantitativos, ferramentas que faltam, escadas, humanizado, EN/ES, comentários, estrutura | **2027-01-06** | | |
| M6 | Comercialização (sem data; depende de CNPJ, pagamento, certificado) | — | | |
| V2 | IA com normas (depois do lançamento) | — | | |

## MVP: o que tem (até 2026-12-31)

**Nunca saem do MVP:** desenho, BIM básico, 3D, marcenaria, pranchas (ADR-033) e SketchUp (ADR-037, pelo OpenSKP, ADR-040).

- **M0, fundação:** spike de geometria (paredes, planta e corte), teste de SketchUp; render 2D já decidido (Three.js, ADR-039); repositório e CI, `core`, arquivo SQLite, i18n, UI base, Electron seguro, layout do design, linha de ponta a ponta, logging, benchmarks.
- **M1, 2D e arquivos:** ferramentas (polilinha, retângulo, círculo, arco, polígono), snaps e entrada numérica, modificar (mover, copiar, girar, espelhar, escalar, offset, aparar, estender, matriz), camadas, grupos e blocos, cotas, textos e hachuras, DXF, imagem como base, PDF da vista, versões nomeadas.
- **M2, BIM e 3D:** níveis, paredes com camadas e junções, portas e janelas paramétricas, lajes/pisos/forros, ambientes, vista 3D com estudo solar, push/pull (cortável), fases, biblioteca v0.
- **M3, documentação:** vistas derivadas (planta, forro, corte, elevação), estilos gráficos, plantas de demolição e construção, anotações associativas, pranchas com carimbo, PDF vetorial. Tabelas e quantitativos foram para a V1 (ADR-038).
- **M4, fecho do MVP:** marcenaria paramétrica, modular e com detalhamento automático; templates de vista e prancha; biblioteca v1; **SketchUp: importar e exportar**; polimento e onboarding; desempenho; cópia limpa; auditoria de i18n e acessibilidade; instalador de teste.

## V1: o que tem (até 2027-01-06)

- **M5:** terreno (lote, ficha, topografia), tabelas e quantitativos com CSV/XLSX, ferramentas que faltam (vão, eixo, rampa, escadas reta/L/U, cobertura simples, componente personalizado, região, cota de nível), estilos humanizado e apresentação, PDF como base, editor de carimbo avançado e revisões, verificação de inconsistências, EN e ES, pacotes de conteúdo, comentários no projeto, estrutura (fundação e coluna).

## Pendências de definição

- **SketchUp (ADR-040):** o autor separa cerca de 10 arquivos .skp reais (versões diferentes e um grande) até 2026-12-22, para o M0-A4. Em paralelo, pede acesso ao SDK oficial como plano B (https://developer.trimble.com/docs/sketchup/tools/sdk); nada espera por ele.

## Cronograma por subentrega

Frentes: **N** núcleo, **C** casca e interface, **D** desenho 2D, **A** arquivos, **V** vistas e documentação, **S** spikes.

### MVP

| Previsto | Dia | Frente | Subentrega | Real | Desvio |
|---|---|---|---|---|---|
| 2026-12-22 | ter | C | M0-B1 Repositório, ferramentas e CI | | |
| 2026-12-22 | ter | N | M0-B2 `core` mínimo | | |
| 2026-12-22 | ter | S | M0-A1 Spike núcleo geométrico (até meio dia) | | |
| 2026-12-22 | ter | S | M0-A4 Teste do OpenSKP com .skp reais (até 2 h) | | |
| 2026-12-23 | qua | N | M0-B3 `ProjectStore` SQLite | | |
| 2026-12-23 | qua | C | M0-B4 i18n | | |
| 2026-12-23 | qua | C | M0-B6 Casca Electron segura | | |
| 2026-12-24 | qui | C | M0-B5 UI base | | |
| 2026-12-24 | qui | C | M0-B7 Layout do design | | |
| 2026-12-24 | qui | D | M0-B8 Esqueleto andante (E2E) | | |
| 2026-12-24 | qui | C | M0-B9 Logging e erros | | |
| 2026-12-24 | qui | C | M0-B10 Benchmarks e fechamento — **fim do M0, ponto de controle 1** | | |
| 2026-12-25 | sex | D | M1.1 Ferramentas de desenho | | |
| 2026-12-25 | sex | D | M1.2 Snaps, entrada numérica, atalhos | | |
| 2026-12-25 | sex | N | M2.1 Níveis | | |
| 2026-12-25 | sex | N | M2.2 Paredes | | |
| 2026-12-26 | sáb | D | M1.3 Modificar | | |
| 2026-12-26 | sáb | D | M1.4 Camadas, grupos, blocos | | |
| 2026-12-26 | sáb | N | M2.3 Componentes, portas e janelas | | |
| 2026-12-26 | sáb | V | M2.7 Vista 3D e estudo solar | | |
| 2026-12-27 | dom | D | M1.5 Cotas, textos, hachuras | | |
| 2026-12-27 | dom | A | M1.6 DXF importar/exportar | | |
| 2026-12-27 | dom | A | M1.7 Imagem como base | | |
| 2026-12-27 | dom | A | M1.8 PDF da vista | | |
| 2026-12-27 | dom | A | M1.9 Versões nomeadas — **fim do M1** | | |
| 2026-12-27 | dom | N | M2.4 Lajes, pisos, forros | | |
| 2026-12-27 | dom | N | M2.5 Ambientes | | |
| 2026-12-28 | seg | N | M2.9 Fases | | |
| 2026-12-28 | seg | N | M2.8 Push/pull (cortável) | | |
| 2026-12-28 | seg | A | M2.10 Biblioteca v0 — **fim do M2, ponto de controle 2** | | |
| 2026-12-28 | seg | V | M3.1 Vistas derivadas | | |
| 2026-12-28 | seg | V | M3.2 Estilos gráficos | | |
| 2026-12-29 | ter | V | M3.3 Plantas de demolição e construção | | |
| 2026-12-29 | ter | V | M3.4 Anotações associativas | | |
| 2026-12-29 | ter | V | M3.5 Pranchas e carimbo | | |
| 2026-12-29 | ter | V | M3.6 PDF vetorial de pranchas — **fim do M3** | | |
| 2026-12-29 | ter | N | M4.1 Marcenaria paramétrica base | | |
| 2026-12-29 | ter | A | M4.11 SketchUp importar | | |
| 2026-12-30 | qua | N | M4.2 Marcenaria modular | | |
| 2026-12-30 | qua | V | M4.3 Detalhamento automático de marcenaria | | |
| 2026-12-30 | qua | V | M4.4 Templates de vista e prancha | | |
| 2026-12-30 | qua | A | M4.5 Biblioteca v1 | | |
| 2026-12-30 | qua | A | M4.11 SketchUp exportar | | |
| 2026-12-31 | qui | C | M4.6 Polimento, onboarding, templates de projeto | | |
| 2026-12-31 | qui | N | M4.7 Desempenho e estabilidade | | |
| 2026-12-31 | qui | A | M4.8 Cópia limpa e metadados | | |
| 2026-12-31 | qui | C | M4.9 Auditoria de i18n e acessibilidade | | |
| 2026-12-31 | qui | C | M4.10 Instalador de teste — **MVP** | | |

### V1

| Previsto | Dia | Frente | Subentrega | Real | Desvio |
|---|---|---|---|---|---|
| 2027-01-01 | sex | N | M5.1 Terreno | | |
| 2027-01-01 | sex | A | M5.3 Tabelas e quantitativos + CSV/XLSX | | |
| 2027-01-01 | sex | N | M5.2 Ferramentas que faltam, parte 1 (escadas, rampa, cobertura) | | |
| 2027-01-02 | sáb | D | M5.2 Ferramentas que faltam, parte 2 (vão, eixo, região, cota de nível, componente personalizado) | | |
| 2027-01-02 | sáb | V | M5.5 Estilos humanizado e apresentação | | |
| 2027-01-02 | sáb | C | M5.10 Comentários no projeto | | |
| 2027-01-03 | dom | A | M5.6 PDF como base, carimbo avançado, revisões | | |
| 2027-01-03 | dom | N | M5.7 Verificação de inconsistências e relatórios | | |
| 2027-01-03 | dom | N | M5.11 Estrutura: fundação e coluna | | |
| 2027-01-04 | seg | C | M5.8 Idiomas EN e ES | | |
| 2027-01-04 | seg | A | M5.9 Pacotes de conteúdo atualizáveis | | |
| 2027-01-05 | ter | — | Polimento, desempenho e regressão da V1 | | |
| 2027-01-06 | qua | — | **V1 candidata a lançamento** | | |

## Candidatos a corte (nada cortado)

Se o ritmo atrasar, adiar nesta ordem (do menos ao mais doloroso), sem tocar no que "nunca sai do MVP":

1. M5.8 idiomas EN/ES e M5.5 estilo apresentação → V2.
2. M5.7 verificação de inconsistências → V2.
3. M2.8 push/pull → V1.
4. M1.7 imagem como base e M1.8 PDF da vista (redundante com o M3.6) → V1.
5. M2.9 fases e M3.3 demolição/construção → V1.
6. Estudo solar do M2.7 → V1.
7. M1.9 interface de versões nomeadas → V1 (a recuperação após falha do M0 continua).

## Registro diário

Uma linha por dia (ADR-027, modo acelerado: registro diário).

| Data | Horas do autor | Concluídas | Iniciadas e não concluídas | Desvio acumulado (dias) | O que atrasou e por quê |
|---|---|---|---|---|---|
| | | | | | |
