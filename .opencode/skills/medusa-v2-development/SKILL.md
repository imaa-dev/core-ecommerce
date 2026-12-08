---
name: medusa-v2-development
description: Use when adding or changing Medusa v2 backend code in this repo — API routes, modules, workflows, workflow steps, module links, subscribers, scheduled jobs, data models, migrations, or medusa-config. Covers file-based routing and the route -> workflow -> module -> DB flow for apps/backend.
---

# Medusa v2 development

Proyecto: Medusa `2.21.2` en `medusa-store/apps/backend` (`@dtc/backend`).
Leer primero `AGENTS.md` (raíz) y `docs/architecture.md`.

## Regla de oro

```text
API route (src/api) -> workflow (src/workflows) -> módulo (src/modules) -> DB
```

- La lógica de negocio va en workflows y sus steps, **no** en route handlers.
- Las rutas son file-based; no se registran manualmente.
- Usar módulos core de Medusa existentes antes de crear uno propio.

## Rutas API

- Tienda: `src/api/store/<path>/route.ts` exportando `GET`, `POST`, `PUT`,
  `DELETE`.
- Admin: `src/api/admin/<path>/route.ts`.
- Middlewares por ruta en `src/api/middlewares.ts` con `defineMiddlewares`.
  Ejemplo existente: `configureStoreSearch` en `/store/search`.

## Módulos personalizados

Estructura `src/modules/<name>/`:

```text
models/<entity>.ts      # model.define(...)
service.ts              # class X extends MedusaService({ Entity })
index.ts                # Module(NAME, { service })
migrations/             # generadas
```

- Registrar en `medusa-config.ts` dentro de `modules`.
- Tras cambiar un modelo: `pnpm exec medusa db:generate <name>` y
  `pnpm exec medusa db:migrate`.
- Nunca editar migraciones ya aplicadas; crear nuevas.

## Links y subscribers

- Links en `src/links/` con `defineLink`; sincronizar con `db:migrate`.
- Subscribers en `src/subscribers/` con `config.event` y `SubscriberArgs`.
- Jobs en `src/jobs/` con `config.name` y `config.schedule` (cron).

Estado real: actualmente **no hay** módulos, workflows, links, subscribers ni
jobs personalizados. Solo `src/search/`, dos rutas `custom` y scripts de seed.
No asumir que existen.

## Búsqueda existente

- `src/search/product.ts` define el índice `product` con `defineSearchIndex`,
  `graphConsume`, `graphSeed`.
- Helpers en `src/search/helpers/`.
- Si se cambia el esquema de precios, actualizar `PRICE_CURRENCIES` aquí y
  `SEARCH_PRICE_CURRENCIES` en `apps/storefront/src/lib/search-client.ts`.

## Verificación

```bash
cd medusa-store/apps/backend
pnpm run lint
pnpm run test:unit
pnpm run build
```

- Nunca desactivar reglas `@medusajs/*`; corregir el patrón.
- Sin `;`, comillas dobles, 2 espacios, archivos kebab-case.
