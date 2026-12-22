# 01 - Produto

## Visão [DECIDIDO]

Software CAD/BIM para arquitetura que combina a liberdade de modelagem do SketchUp, a precisão 2D do AutoCAD e a documentação técnica paramétrica do Revit/Archicad, de forma **simples, rápida e intuitiva**. Não é uma cópia feature a feature de nenhum deles: é um ambiente integrado onde desenhar, modelar e documentar são um fluxo só, e as vistas se atualizam sozinhas.

## Público [DECIDIDO]

Autônomos e escritórios pequenos, principalmente em **interiores, reformas, residencial e pequenos comerciais**, que:

1. Não usam BIM porque acham complicado (mistura arquitetura e engenharia) ou o setup é trabalhoso demais.
2. Precisam de projetos mais rápidos.
3. Querem refinamento visual nas plantas de forma simples (plantas humanizadas, estilos).

Evolução: edificações, comerciais e tipologias mais complexas depois (V2 em diante).

### Personas [HIPÓTESE]

| Persona | Hoje usa | Dor principal | O que busca |
|---|---|---|---|
| Arquiteta de interiores autônoma | SketchUp + AutoCAD + Layout/Canva | Retrabalho entre 3 programas, pranchas manuais | Um programa só, pranchas e planta humanizada rápidas |
| Escritório pequeno (2 a 5 pessoas) de residencial/reforma | AutoCAD, SketchUp, às vezes Revit | Setup do BIM pesado, curva de aprendizado | Documentação automática, padrão do escritório em templates |
| Arquiteto que faz reforma/retrofit | AutoCAD | Plantas de demolição e construção feitas à mão | Fases (existente/demolir/novo) geradas do modelo |

## Diferenciais [DECIDIDO]

1. Facilidade de aprendizado e fluxo rápido (BIM sem o jargão de engenharia).
2. 2D, 3D e documentação integrados, com atualização automática entre modelo e desenhos.
3. **Plantas inteligentes**: a mesma planta em estilos técnico, humanizado, conceitual ou de apresentação.
4. Pranchas automatizadas a partir do modelo e de templates.
5. Biblioteca brasileira (blocos, mobiliário, materiais).
6. Fichas contextuais de normas (referências, não consultoria): **V2, junto da IA com normas** (ADR-029). O MVP foca em desenho 2D/3D paramétrico, marcenaria paramétrica modular e templates de vista/prancha.
7. Marcenaria paramétrica e modular (**núcleo do MVP**, ADR-029): o usuário define valores e o app gera detalhamento e 3D.
8. Funciona offline, preço acessível.

## Concorrência [VERIFICAR preços e recursos atuais antes de usar em material público]

| Produto | Força | Fraqueza relevante para nosso público |
|---|---|---|
| SketchUp (+ Layout) | Modelagem livre fácil | Documentação 2D fraca e desconectada do modelo; depende de plugins |
| AutoCAD | Precisão 2D, padrão do mercado | Sem 3D/BIM integrado; documentação manual |
| Revit | BIM completo | Curva de aprendizado, setup pesado, preço alto |
| Archicad | BIM mais amigável a arquitetos | Preço e complexidade ainda altos |
| Chief Architect | Residencial, mais direto | Foco em mercado americano; pouco localizado ao Brasil |
| Promob / Dinabox | Marcenaria no Brasil | Foco em móveis, não em projeto arquitetônico completo |

Espaço competitivo: **simplicidade + documentação integrada + localização brasileira + preço**.

## Modelo de negócio [HIPÓTESE]

- Assinatura mensal, **primeiro mês grátis**, sem plano gratuito permanente. Desconto para pagamento anual a avaliar.
- Preço regionalizado no futuro. Valores [ABERTO], dependem de validação com usuários reais.
- **Pagamento, contas, nota fiscal, hospedagem e preço serão decididos só no marco M6**, depois que o MVP e a V1 funcionarem ([12](12-implementation-plan.md)). Registro para quando chegar lá: Brasil exige **Pix e cartão** no mínimo; opções são provedor brasileiro ou "merchant of record" internacional; nota fiscal: consultar contador. [VERIFICAR]
- Custo operacional baixo por design: arquivos locais, sem IA, backend mínimo. Custos reais: certificado de assinatura de código do Windows, backend pequeno, taxas de pagamento, suporte.
- Lançamento: **MVP completo + V1 juntos**, com landing page e assinatura, para começar a divulgar e validar. [DECIDIDO pelo autor; risco registrado em [10-risks-and-spikes.md](10-risks-and-spikes.md)]

### Métricas de validação [PROPOSTO]

- Ativação: % de novos usuários que exportam uma prancha PDF nos primeiros 7 dias.
- Conversão: fim do mês grátis para pagante.
- Retenção: usuários ativos no mês 2 e 3.
- Qualitativo: entrevistas com os primeiros 20 a 30 usuários.
- Telemetria é opt-in e só existe a partir do M6 ([11](11-security-and-privacy.md)). Antes disso, a validação é qualitativa (beta do M4, entrevistas); as métricas quantitativas acima passam a valer depois, com eventos de uma lista permitida.

## Restrições de escopo [DECIDIDO]

- Sem IA no início. Possibilidade futura: opcional, com chave de API do próprio usuário (BYOK).
- Sem colaboração em tempo real. Compartilhamento assíncrono na V2.
- Sem pesquisa regulatória por município no início (base curada de normas gerais + ficha manual do terreno).
- Sem orçamento com preços embutidos: o app calcula quantidades, o usuário põe os preços.
- Windows primeiro; português do Brasil primeiro.
