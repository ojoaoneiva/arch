# 12 - Plano de implementação

Como usar: seguir **em ordem**. Cada subentrega tem ID (ex.: `M0-B3`), entregáveis, **critério de aceite verificável** e testes mínimos. Só passa para a próxima quando o aceite e a [definição de pronto](09-quality-and-standards.md) estiverem cumpridos. Marcar `[x]` ao concluir.

Tamanho: P (poucos dias), M (1 a 2 semanas), G (mais de 2 semanas). Estimativas são palpites até os spikes terminarem [HIPÓTESE]; não há datas prometidas.

## Pré-requisitos e portões

| Portão | Libera |
|---|---|
| Fase 3 (revisão da documentação) aprovada | Spikes `M0-A` (código descartável em `spikes/`, só com autorização) |
| Fase 4 (design) aprovada | Interface real: `M0-B5`, `M0-B7` em diante |
| `M0-A` concluído com ADRs | Decisões de render 2D e núcleo geométrico congeladas |

`M0-B1` a `M0-B4` e `M0-B6` não dependem do design visual e podem começar após o spike `M0-A1`.

---

## M0 - Descoberta e fundação

### M0-A - Spikes (descartáveis, em `spikes/`)

| ID | Tam. | Entrega | Aceite |
|---|---|---|---|
| [ ] **M0-A1** | M | **Núcleo geométrico** (S2): paredes com junções L/T/X + portas/janelas -> planta, corte e elevação derivados (Clipper2, Manifold) | Uma casa simples paramétrica gera os 3 desenhos coerentes; relatório com limitações e decisão sobre linhas ocultas |
| [ ] **M0-A2** | P | **Render 2D** (S1): Konva vs Three ortográfico vs PixiJS | Medições de 50 mil segmentos, hachuras, texto, seleção; ADR-017 fechada |
| [ ] **M0-A3** | P | **Fechamento**: ADRs, ajustes nos docs 03/04/05/06 conforme aprendido, lista final de bibliotecas com licença verificada | Docs coerentes; nenhum ABERTO técnico restante para o M1 |

Ordem: A1 -> A2 -> A3.

**Decisão do autor:** só dois spikes. Os testes de push/pull (S3) e de DXF (S4) viram **mini-spikes dentro do produto**, como primeira tarefa de `M2.8` e `M1.6`: mesma pergunta, mas o resultado já entra no código real. Se algum falhar, o plano é revisto naquele marco.

### M0-B - Fundação (esqueleto andante)

| ID | Tam. | Entrega | Aceite / testes |
|---|---|---|---|
| [ ] **M0-B1** | P | **Repositório e ferramentas**: pnpm workspaces, `tsconfig` base estrito, ESLint, Prettier, Vitest, dependency-cruiser, Husky + lint-staged + commitlint, varredura de segredos, verificação de licenças, CI com todos os portões ([09](09-quality-and-standards.md)) | CI verde em pacotes vazios; violar regra de dependência quebra o CI; commit fora do padrão é recusado; segredo de teste é detectado |
| [ ] **M0-B2** | M | **`core` mínimo**: IDs com marca, unidades (mm) e vetores, tolerância, `Project`, `Level`, `Command`/transação/histórico/eventos de mudança, registro de definições (com um elemento de teste), schemas Zod | Testes: aplicar+inverter = identidade (property-based); transação agrupa; eventos corretos; cobertura >= 90% |
| [ ] **M0-B3** | M | **`ProjectStore` SQLite**: esquema, migrações, cópia de trabalho, salvar atômico, cópias de segurança rotativas, recuperação após falha, versões nomeadas ([04](04-bim-data-model.md)) | Ida e volta idêntica do modelo; matar o processo durante salvar não corrompe; migração testada; recuperação oferecida |
| [ ] **M0-B4** | P | **`i18n`**: i18next, catálogo pt-BR, formatação de números/unidades, regra de lint "sem texto literal" | Lint falha com texto fixo; catálogo `en` de teste carrega sem mudar código |
| [ ] **M0-B5** | M | **`ui` base**: Tailwind, tokens, componentes shadcn iniciais, Storybook, tema claro/escuro (conforme Fase 4) | Storybook roda; testes de acessibilidade básicos passam |
| [ ] **M0-B6** | M | **Casca desktop**: Electron (main/preload/renderer), `PlatformServices` (Electron + navegador), IPC tipado e validado, **todas as regras SEC-11 a SEC-20 aplicadas**, abrir/salvar `.arch` por diálogo | Teste automatizado de configuração de segurança passa; app abre e salva projeto vazio |
| [ ] **M0-B7** | M | **Layout do design** (Fase 4): barra superior com abas, painéis, abas de vistas, barra de status, registro de comandos/atalhos (vazios) | Navegação funciona; sem lógica de domínio; fiel ao protótipo aprovado |
| [ ] **M0-B8** | M | **Esqueleto andante**: ferramenta Linha (render 2D escolhido) cria `DetailLine` por comando; selecionar, mover; desfazer/refazer; salvar e reabrir; tudo em pt-BR | **E2E Playwright**: desenhar -> salvar -> fechar -> abrir -> linha presente -> desfazer |
| [ ] **M0-B9** | P | **Logging, erros e diagnóstico**: logger com redação, error boundaries por painel, relatório local de erro (sem envio) | Testes de redação (caminho de usuário, e-mail); erro em um painel não derruba o app |
| [ ] **M0-B10** | P | **Benchmarks e fechamento**: orçamentos de desempenho no CI, ADRs e docs atualizados, demo do esqueleto | Benchmarks rodando; checklist de release de segurança (parte aplicável) ok |

Ordem: B1 -> B2 -> B3 -> B4 -> B6 -> (design aprovado) B5 -> B7 -> B8 -> B9 -> B10.

**Fim do M0**: abrir o app, desenhar uma linha, desfazer, salvar, reabrir, com CI completo e regras de segurança do Electron em teste automático.

---

## Marcos seguintes (detalhar quando chegar; subentregas ordenadas)

### M1 - Núcleo 2D e arquivos
- [ ] M1.1 Ferramentas: polilinha, retângulo, círculo, arco, polígono
- [ ] M1.2 Motor de snaps/inferências + entrada numérica direta + barra de comandos
- [ ] M1.3 Modificar: mover, copiar, girar, espelhar, escalar, deslocar (offset), aparar, estender, matriz
- [ ] M1.4 Camadas, grupos, blocos, seleção avançada
  - Camadas ficam numa aba do Navegador, não na faixa ([08](08-ux-ui.md) 2.2)
- [ ] M1.5 Cotas, textos e hachuras básicos
  - Um botão por família (Linha, Formas, Hachura, Cota, Chamada), com opções ao expandir
- [ ] M1.6 Importar e exportar DXF (**começa por mini-spike**: escolher biblioteca, ler 10 arquivos reais do AutoCAD, gravar arquivo que abre sem aviso; resultado em ADR)
- [ ] M1.7 Imagem como base com calibração de escala
- [ ] M1.8 Exportar PDF da vista (ainda sem pranchas)
- [ ] M1.9 Versões nomeadas e interface de recuperação
- **Aceite do marco**: desenhar uma planta 2D completa e exportar DXF e PDF.

### M2 - BIM básico e 3D
- [ ] M2.1 Níveis
- [ ] M2.2 Paredes (tipos com camadas, junções automáticas)
- [ ] M2.3 Motor de componentes paramétricos; portas e janelas hospedadas
- [ ] M2.4 Lajes, pisos, forros
- [ ] M2.5 Ambientes (detecção, área, nome)
- [ ] M2.6 Escadas, rampas e cobertura simples
- [ ] M2.7 Vista 3D (orbitar, estilos visuais, materiais, cenas)
  - Barra mínima, cubo de vistas, projeção e estilo, sol editável na cena, foto que duplica a vista ([08](08-ux-ui.md) 2.2). [ABERTO] faixa do estudo solar: não está no roadmap; confirmar antes do M2.7
- [ ] M2.8 Push/pull básico, grupos e componentes livres (**começa por mini-spike**: malha half-edge, extrudar face, mesclar coplanares, 20 casos estáveis; resultado em ADR)
- [ ] M2.9 Fases (existente/demolir/novo)
- [ ] M2.10 Biblioteca base v0 (esquadrias, louças, mobília mínima)
- **Aceite**: modelar uma casa simples e ver planta e 3D sincronizados.

### M3 - Documentação
- [ ] M3.1 Vistas derivadas: planta, forro, corte, elevação
- [ ] M3.2 Estilos gráficos (técnico, executivo) e visibilidade por categoria
  - Estilo, visibilidade, fase, modelo de vista, escala e nível de detalhe são editados nas propriedades da vista
- [ ] M3.3 Plantas de demolição e construção (filtros de fase)
- [ ] M3.4 Anotações associativas: cotas, etiquetas, símbolos, marcadores de corte/elevação
- [ ] M3.5 Pranchas, carimbo com variáveis, viewports com escala
  - Carimbo pré-configurado; editar clicando na prancha ou no carimbo. Sem grade de prancha. [ABERTO] desenhar divisões e logo aqui ou no M5.6
- [ ] M3.6 PDF vetorial de pranchas
- [ ] M3.7 Tabelas e quantitativos + exportação CSV/XLSX
- **Aceite**: gerar um conjunto de pranchas PDF de um projeto real.

### M4 - MVP completo (reescopo ADR-029: marcenaria e templates são o núcleo)
- [ ] M4.1 **Marcenaria paramétrica, base**: definição de módulo (caixa, divisórias, prateleiras, portas, gavetas) com parâmetros; o usuário edita valores e o 3D e a vista 2D regeneram (usa o motor de componentes do M2.3). **Começa por mini-spike**: 1 módulo com 5 parâmetros gerando 3D + planta + elevação coerentes; resultado em ADR
- [ ] M4.2 **Marcenaria modular**: composição de módulos (armário = módulos lado a lado/empilhados), regras de encaixe e ajuste de largura, materiais e espessuras
- [ ] M4.3 **Detalhamento automático de marcenaria**: vistas internas cotadas em cadeia, chamadas, bolhas de detalhe, isométrica, a partir do módulo
- [ ] M4.4 **Templates de vista e de prancha**: filtros de visibilidade, estilo, escala, carimbo com variáveis; template de prancha de marcenaria (ver [07](07-domain.md))
- [ ] M4.5 Biblioteca base v1 (mobiliário e materiais; módulos de marcenaria prontos)
- [ ] M4.6 Polimento de UX, atalhos, onboarding, templates iniciais de projeto
- [ ] M4.7 Desempenho (metas do [05](05-geometry-and-rendering.md)) e estabilidade
- [ ] M4.8 "Salvar cópia limpa", metadados de exportação (SEC-05/06)
- [ ] M4.9 Auditoria de i18n (nenhum texto fixo) e de acessibilidade
- [ ] M4.10 Instalador de teste (não assinado) e **beta fechado** com arquitetos e marceneiros reais
- **Aceite**: um testador externo conclui um projeto sem ajuda, incluindo um móvel parametrizado que gera 3D e prancha de marcenaria.

Fora do M4 (movido pela ADR-029): fichas de normas, "o que pesquisar" e ficha do terreno (V2/V1).

### M5 - V1 (completar os ícones que faltam)
- [ ] M5.1 Terreno: limite do lote, ficha do terreno e superfície topográfica por curvas de nível (ADR-028; escolher biblioteca de triangulação e checar licença)
- [ ] M5.2 Ferramentas que ficaram fora do MVP: Vão, Eixo, Rampa, Escadas L/U, Componente personalizado, Fase/demolição, Região, Cota de nível
- [ ] M5.3 Tabelas e quantitativos + exportação CSV/XLSX
- [ ] M5.4 Importar/exportar SketchUp (SDK em processo auxiliar)
- [ ] M5.5 Estilos humanizado e apresentação
- [ ] M5.6 PDF como base; editor de carimbo avançado; revisões de prancha
- [ ] M5.7 Verificação de inconsistências; relatórios de projeto
- [ ] M5.8 Idiomas adicionais (EN, ES)
- [ ] M5.9 Pacotes de conteúdo atualizáveis (com manifesto assinado)
- **Aceite**: versão candidata a lançamento.

### M6 - Comercialização (decidido por último, depois do produto funcionar)
- [ ] M6.1 Decisões: pagamento e nota fiscal, hospedagem, stack do backend, preços e política (ADR-015, 018, 019)
- [ ] M6.2 Backend mínimo: contas, licença (ativação + tolerância offline), webhooks de pagamento
- [ ] M6.3 Landing page, checkout, mês grátis
- [ ] M6.4 Instalador assinado e auto-update
- [ ] M6.5 Termos, privacidade, LGPD, encarregado
- [ ] M6.6 Revisão de segurança, teste de invasão, plano de incidentes ([11](11-security-and-privacy.md) seções E e F)
- [ ] M6.7 Suporte, documentação de usuário, canal de feedback
- **Aceite**: pessoa fora do círculo assina, instala, usa e cobra funciona ponta a ponta.

### V2 - IA com normas (depois do lançamento; detalhar só então)
- Fichas contextuais de normas (base curada) + "o que pesquisar", como base da IA.
- IA de consulta e análise de normas, opcional. **Antes de qualquer código**: ADR de privacidade (o que sai da máquina, consentimento explícito, BYOK ou serviço próprio, redação), e atualização de CLAUDE.md regra 10 e [11](11-security-and-privacy.md).
- Demais itens V2 do [02](02-features-roadmap.md).

## Medição de velocidade [DECIDIDO]

O autor acredita que o prazo pode ser bem menor que a estimativa inicial (9 a 17 meses, ver [02](02-features-roadmap.md)). Para decidir com dados, e não com palpite:

1. **Registrar** ao fim de cada semana de trabalho: horas dedicadas, subentregas concluídas (com o tamanho P/M/G do plano), subentregas iniciadas e não concluídas, e o que atrasou e por quê.
2. **Reestimar** em dois pontos: ao fim da **primeira semana de implementação** e ao fim do **M0**. A estimativa dos marcos seguintes é recalculada com a velocidade real.
3. **Não mudar a qualidade para ganhar velocidade** no `core`, na geometria e na segurança; cortes de escopo seguem a lista de candidatos a corte do [02](02-features-roadmap.md).

| Semana | Horas | Concluído (IDs e tamanhos) | Pendente/atrasou | Estimativa total revista |
|---|---|---|---|---|
| 1 | | | | |

**Preparo desde o M0 para não ter retrabalho no M6**: a interface `LicenseService` existe desde o `M0-B6` com implementação "sempre liberado"; o app não tem contas, nem rede, nem telemetria até o M6.
