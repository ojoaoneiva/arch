# @grafita/i18n

Catálogos locais de interface e formatação de números e unidades, sem acesso à rede.
Cada chamada a `createI18n` cria uma instância independente, com português brasileiro
como idioma padrão e alternativa para traduções ausentes.

```ts
import { createI18n, formatArea, formatLength, formatNumber } from "@grafita/i18n";

const i18n = createI18n({ language: "pt-BR" });
i18n.t("command.undo"); // Desfazer
formatNumber(1.5, "pt-BR"); // 1,5
formatLength(1500, "pt-BR", "m"); // 1,5 m
formatArea(1_500_000, "pt-BR"); // 1,5 m²
```

O idioma da interface, a localidade numérica e a unidade de exibição são escolhas
independentes da jurisdição. Comprimentos internos são sempre em milímetros e áreas
em milímetros quadrados; as conversões ocorrem apenas na apresentação.
