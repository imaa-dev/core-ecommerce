# AGENTS.md — Backend Medusa v2

Reglas específicas para `medusa-store/apps/backend` (`@dtc/backend`). Las reglas
generales del repositorio están en el `AGENTS.md` de la raíz; este archivo no las
duplica, las especializa.

## Stack real

- Medusa v2 `2.21.2` (`@medusajs/medusa`, `@medusajs/framework`,
  `@medusajs/cli`, `@medusajs/admin-sdk`, `@medusajs/dashboard`).
- Node `>=22.22.0`; pnpm `12.21.0`; TypeScript `^5.6.2`.
- PostgreSQL 16 (`compose.dev.yml`); conexión por `DATABASE_URL`.
- API/admin en `http://localhost:9000`, panel admin en `/app`.
- Configuración: `medusa-config.ts` (raíz de la app).
- Lint: `eslint.config.ts` con `@medusajs/eslint-plugin` recommended.

## Estructura real

```text
apps/backend/
├── medusa-config.ts
├── instrumentation.ts         # OpenTelemetry comentado (no activo)
├── integration-tests/setup.js
├── jest.config.js
└── src/
    ├── admin/                 # solo README + i18n vacío
    ├── api/
    │   ├── admin/custom/route.ts   # GET -> 200
    │   ├── store/custom/route.ts   # GET -> 200
    │   └── middlewares.ts          # configureStoreSearch en /store/search
    ├── jobs/                  # solo README
    ├── links/                 # solo README
    ├── migration-scripts/initial-data-seed.ts
    ├── modules/               # solo README
    ├── scripts/seed-demo-products.ts
    ├── search/                # índice de búsqueda de productos
    ├── subscribers/           # solo README
    └── workflows/             # solo README
```

**Estado real:** no hay módulos, workflows, links, subscribers ni jobs
personalizados. El único código propio es `src/search/`, dos rutas `custom` y los
scripts de seed. No asumir que existen piezas que no están en el árbol.

## Arquitectura Medusa v2

- Flujo obligatorio: `API route -> workflow -> módulo -> DB`.
- La lógica de negocio va en workflows y steps, **nunca** en route handlers.
- Mantener separación entre módulos, workflows, subscribers, jobs, links y routes.
- No implementar patrones de Medusa v1 en un proyecto v2.
- Reutilizar módulos y servicios core de Medusa antes de crear otros.
- Rutas file-based: `src/api/store/<path>/route.ts` y
  `src/api/admin/<path>/route.ts`; no registrar routers manualmente.
- Links en `src/links/` con `defineLink`; subscribers en `src/subscribers/` con
  `config.event`; jobs en `src/jobs/` con `config.name` y `config.schedule`.

## API y endpoints

- Diferenciar **Store API** (`src/api/store`) y **Admin API** (`src/api/admin`).
- No exponer operaciones administrativas en Store API.
- Validar entradas (query, body, params) y mantener esquemas coherentes.
- Respetar autenticación y permisos de Medusa (JWT/sesión, publishable keys).
- Resolver y ejecutar workflows desde la ruta; no escribir lógica inline.
- Mantener compatibilidad con el SDK y los contratos existentes.
- Middlewares por ruta en `src/api/middlewares.ts` con `defineMiddlewares`
  (ejemplo activo: `configureStoreSearch` limitado al índice `product`).

## Workflows y transacciones

- Crear workflows cuando el proceso de negocio lo requiera (varias operaciones o
  efectos secundarios).
- Considerar compensaciones/rollback en cada step que muta datos.
- Evitar efectos secundarios duplicados y operaciones no idempotentes.
- Mantener consistencia en pedidos, pagos e inventario.
- Reutilizar workflows core (`@medusajs/medusa/core-flows`) antes de crear uno.

## Módulos y modelos de datos

- Estructura de módulo: `models/`, `service.ts`, `index.ts`, `migrations/`.
- Registrar el módulo en `medusa-config.ts` (`modules`).
- Tras cambiar un modelo: `pnpm exec medusa db:generate <module>` y luego
  `pnpm exec medusa db:migrate` (con autorización para migrar).
- No editar migraciones ya aplicadas; crear migraciones nuevas.
- No escribir SQL directo ni importar clientes DB en rutas; usar servicios de
  módulo/capas de consulta de Medusa.
- Evitar consultas ineficientes y N+1; usar `query.graph` y campos explícitos.

## Búsqueda de productos (código propio existente)

- `src/search/product.ts`: `defineSearchIndex`, `graphConsume`, `graphSeed`.
- Campos: id, status, sales_channel_ids, title, description, handle, thumbnail,
  created_at, category, labels (tags), option_values y precios por moneda.
- Monedas `eur`/`usd` en `src/search/helpers/pricing.ts` (`PRICE_CURRENCIES`).
- Eventos de reindexado en `PRODUCT_EVENTS`; `resolveProductIds` mapea entidades
  relacionadas a `product_id`.
- Si cambia el esquema de precios, mantener sincronizado
  `SEARCH_PRICE_CURRENCIES` en `apps/storefront/src/lib/search-client.ts`.

## Ecommerce: funcionalidades a proteger

Inspeccionar el código antes de tocar cualquiera de estas áreas:

- Productos, variantes y opciones.
- Collections y categorías.
- Sales Channels.
- Publishable API Keys.
- Regiones, países y monedas.
- Inventario y disponibilidad.
- Shipping Profiles, fulfillment sets y métodos de envío.
- Carrito y checkout.
- Pagos y proveedores.
- Órdenes y fulfillment.
- Clientes y cuentas.

No asumir cómo están implementadas: verificarlo en `src/`, en el seed y en
`docs/`. El seed actual crea región `Europe` (eur), 7 países, stock location en
Copenhagen, fulfillment provider `manual_manual`, envíos `Standard`/`Express`
`flat` a `10`, y el proveedor de pago `pp_system_default`.

## Configuración y dependencias

- Respetar `medusa-config.ts`; no reestructurar la configuración sin justificar.
- Variables declaradas en `.env.template`: `STORE_CORS`, `ADMIN_CORS`,
  `AUTH_CORS`, `REDIS_URL`, `JWT_SECRET`, `COOKIE_SECRET`, `DATABASE_URL`,
  `DB_NAME`. `medusa-config.ts` usa `DATABASE_URL`, los `*_CORS`, `JWT_SECRET` y
  `COOKIE_SECRET`.
- No modificar `.env` ni valores de entorno sin autorización.
- No actualizar Medusa ni dependencias principales sin evaluar compatibilidad.
- Respetar Node `>=22.22.0` y pnpm `12.21.0`.

## Seeds

- Datos base: `src/migration-scripts/initial-data-seed.ts`.
- Catálogo demo (50 productos, idempotente por handle):
  `pnpm exec medusa exec ./src/scripts/seed-demo-products.ts`.
- No ejecutar seeds ni migraciones sin autorización (mutan datos).

## Testing y validación

```bash
# desde medusa-store/apps/backend
pnpm run lint
pnpm run test:unit
pnpm run test:integration:modules   # requiere PostgreSQL
pnpm run test:integration:http      # requiere PostgreSQL
pnpm run build
```

- Usar las herramientas existentes (Jest con `jest.config.js`); no introducir
  otro runner sin autorización.
- Validar endpoints/workflows/módulos afectados.
- No afirmar que algo está probado si no se ejecutaron las pruebas.
- No silenciar reglas `@medusajs/*` para que pase el lint; corregir el patrón.

## Convenciones de estilo

- Sin punto y coma; comillas dobles; 2 espacios.
- Archivos kebab-case; tipos/clases PascalCase; funciones/variables camelCase;
  columnas DB snake_case.
- Evitar `any`; usar tipos de `@medusajs/types`.
- Manejo explícito de errores; sin `catch` vacíos.
- Sin código muerto, duplicado ni comentarios obsoletos.

## Zonas restringidas

- `src/modules/*/migrations/` existentes: no reescribir.
- `.medusa/`, `dist/`, `node_modules/`: artefactos, no editar.
- `.env`: no leer, imprimir ni copiar valores.
- No ejecutar drops, resets ni comandos destructivos de DB sin aprobación.

## Notas de estado detectadas (no inventar correcciones)

- El script raíz `backend:seed` ejecuta la tarea turbo `seed` filtrada a
  `@dtc/backend`, pero este `package.json` no declara un script `seed`.
- No hay `pnpm-lock.yaml` en `medusa-store/` ni `turbo` enlazado en
  `node_modules/.bin`; preferir comandos por app.
