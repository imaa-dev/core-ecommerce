# Arquitectura

Documento basado exclusivamente en el código presente en el repositorio. No
incluye suposiciones sobre funcionalidad no implementada.

## Visión general del repositorio

```text
core-ecommerce/
├── README.md                  # Visión de producto "Ecommerce Core"
├── AGENT.md                   # Reglas generales para agentes (raíz)
├── compose.dev.yml            # PostgreSQL 16 para desarrollo
├── .env                       # Variables de PostgreSQL (no versionado)
├── medusa-store/              # Monorepo Medusa DTC Starter (Turborepo + pnpm)
│   ├── package.json           # Workspace raíz (scripts turbo)
│   ├── turbo.json             # Grafo de tareas
│   ├── AGENTS.md              # Reglas específicas del starter Medusa
│   ├── CLAUDE.md              # Redirige a AGENTS.md
│   └── apps/
│       ├── backend/           # Aplicación Medusa v2 (@dtc/backend)
│       └── storefront/        # Tienda Next.js (@dtc/storefront)
└── package-lock.json          # Lockfile raíz vacío (sin paquetes)
```

El código de negocio real vive dentro de `medusa-store/`. La raíz del
repositorio contiene documentación de producto y el contenedor PostgreSQL.

## Backend (`medusa-store/apps/backend`)

- Nombre de paquete: `@dtc/backend` (`package.json`).
- Framework: Medusa v2 `2.21.2` (`@medusajs/medusa`, `@medusajs/framework`,
  `@medusajs/cli`, `@medusajs/admin-sdk`, `@medusajs/dashboard`).
- Configuración: `medusa-config.ts`.
- Servidor en `http://localhost:9000`; panel admin en `/app`.
- Estructura `src/`:

```text
src/
├── admin/            # Extensiones admin (solo README + i18n vacío)
├── api/              # API routes file-based
│   ├── admin/custom/route.ts   # GET -> 200
│   ├── store/custom/route.ts   # GET -> 200
│   └── middlewares.ts          # configureStoreSearch en /store/search
├── jobs/             # Solo README (sin jobs)
├── links/            # Solo README (sin links)
├── migration-scripts/
│   └── initial-data-seed.ts    # Seed de datos base
├── modules/          # Solo README (sin módulos personalizados)
├── scripts/
│   └── seed-demo-products.ts   # Script de datos demo (50 productos)
├── search/
│   ├── product.ts              # Índice de búsqueda de productos
│   └── helpers/                # option-values, pricing, resolve-product-ids
├── subscribers/      # Solo README (sin subscribers)
└── workflows/        # Solo README (sin workflows personalizados)
```

Hallazgo clave: **no existen módulos, workflows, subscribers ni links
personalizados**. El único código propio es:

1. Un índice de búsqueda (`src/search/`) con `defineSearchIndex`, `graphConsume`
   y `graphSeed`.
2. Dos API routes de ejemplo que devuelven `200`.
3. Un middleware que configura la búsqueda de productos.
4. Scripts de seed (migración y demo).

El resto de la lógica de comercio es de los módulos core de Medusa v2.

### Flujo de una petición

```text
HTTP -> API route (src/api) -> workflow core de Medusa -> módulo core -> DB
```

En este repositorio las únicas API routes personalizadas son las de ejemplo
(`custom`). El storefront consume las rutas estándar de Medusa
(`/store/products`, `/store/carts`, `/store/orders`, etc.).

### Búsqueda de productos (código propio destacado)

- `src/search/product.ts` define el índice `product` con `defineSearchIndex`.
- Campos indexados: `id`, `status`, `sales_channel_ids`, `title`,
  `description`, `handle`, `thumbnail`, `created_at`, `category`, `labels`
  (tags), `option_values` y campos de precio por moneda.
- Monedas del índice: `eur` y `usd` (`PRICE_CURRENCIES` en
  `src/search/helpers/pricing.ts`).
- Eventos que disparan reindexado: definidos en `PRODUCT_EVENTS` (product,
  product-variant, product-option, product-option-value, product-tag,
  product-category, sales-channel).
- `resolveProductIds` mapea eventos de entidades relacionadas al `product_id`
  correspondiente mediante `query.graph`.
- `src/api/middlewares.ts` aplica `configureStoreSearch` al `POST /store/search`
  permitiendo solo el índice `product`.

## Storefront (`medusa-store/apps/storefront`)

- Nombre de paquete: `@dtc/storefront`.
- Framework: Next.js `15.5.24` con App Router (`src/app`), React `19.0.5`.
- Sirve en `http://localhost:8000` (scripts `dev`/`start` con `-p 8000`).
- Comunicación con backend mediante `@medusajs/js-sdk` (`2.21.2`) en
  `src/lib/config.ts`.
- Búsqueda con `instantsearch.js` vía `@medusajs/instantsearch-adapter` en
  `src/lib/search-client.ts` apuntando a `/store/search`.
- Estado de región por middleware (`src/middleware.ts`) y cookies
  (`src/lib/data/cookies.ts`).

Detalle completo en [`storefront.md`](./storefront.md).

## Monorepo y orquestación

- `medusa-store/package.json` define `packageManager: pnpm@12.21.0` y
  `engines.node >= 22.22.0`.
- Scripts raíz que delegan en Turborepo (`turbo`): `dev`, `build`, `start`,
  `lint`, `test`, más `backend:seed`, `backend:dev`, `storefront:dev`.
- `turbo.json` declara tareas `build`, `dev`, `start`, `lint`, `test`, `seed`.
- Workspaces: `apps/**`, excluyendo `apps/backend/.medusa/**`.

## Integraciones

- **Pagos**: manual (`pp_system_default`) en el seed; Stripe y Medusa Payments
  soportados por el storefront vía `@stripe/*`. Ver
  [`payments.md`](./payments.md).
- **Envío**: fulfillment provider `manual_manual` creado en el seed. Ver
  [`shipping.md`](./shipping.md).
- **Base de datos**: PostgreSQL 16 (`compose.dev.yml`), conexión por
  `DATABASE_URL`. Ver [`database.md`](./database.md).
- **Búsqueda**: índice propio de Medusa (`src/search`), sin proveedor externo
  configurado en el código.

## Observabilidad

`instrumentation.ts` existe pero todo su contenido está comentado (OpenTelemetry
no habilitado).
