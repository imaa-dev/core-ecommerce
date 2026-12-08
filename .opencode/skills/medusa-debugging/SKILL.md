---
name: medusa-debugging
description: Use when diagnosing errors, failing builds, failed checkout/cart/payment flows, search indexing problems, lint/test failures, or database/migration issues in this Medusa v2 + Next.js monorepo.
---

# Medusa debugging

Leer `docs/development.md` y el documento del área afectada (`docs/*.md`).

## Primeros pasos

1. Reproducir y localizar el área (backend, storefront, DB, búsqueda).
2. Revisar logs del proceso correspondiente.
3. Confirmar variables de entorno presentes (sin imprimir valores).
4. Aislar: ¿es API backend, SDK storefront, región, carrito, pago?

## Backend

- Arranque: `cd medusa-store/apps/backend && pnpm run dev` (`:9000`, admin `/app`).
- Variables: `medusa-config.ts` usa `DATABASE_URL`, `*_CORS`, `JWT_SECRET`,
  `COOKIE_SECRET`. Si el admin o storefront recibe errores CORS, revisar
  `STORE_CORS`/`ADMIN_CORS`/`AUTH_CORS`.
- DB no disponible: verificar PostgreSQL (`compose.dev.yml`) y `DATABASE_URL`.
- Lint: `pnpm run lint`. Un fallo de `@medusajs/eslint-plugin` suele indicar un
  patrón incorrecto de Medusa, no solo formato.
- Tests: `pnpm run test:unit`; integración requiere DB viva.

## Storefront

- Arranque: `cd medusa-store/apps/storefront && pnpm run dev` (`:8000`).
- Si aborta al arrancar: falta `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`
  (`check-env-variables.js`).
- Errores 404/region: revisar `src/middleware.ts` y `getRegion`.
- `next.config.js` ignora errores TS/ESLint en build; ejecutar `pnpm run lint` y
  revisar tipos aparte.

## Carrito / checkout / pagos

- Carrito en cookie `_medusa_cart_id`; token en `_medusa_jwt`.
- `placeOrder` completa en `/store/carts/:id/complete`.
- Retorno de pago: `src/app/api/payment-return/route.ts` valida
  `payment_intent` + `client_secret`.
- Stripe: revisar `NEXT_PUBLIC_STRIPE_KEY` y montaje en `payment-wrapper`.

## Búsqueda

- Índice `product` en `apps/backend/src/search/product.ts`.
- Si faltan precios: verificar `PRICE_CURRENCIES` (backend) vs
  `SEARCH_PRICE_CURRENCIES` (storefront) y que el evento haya reindexado.
- Script demo reejecuta la ingesta al final (`seed-demo-products.ts`).

## Estado del entorno (conocido)

- No hay `pnpm-lock.yaml` raíz; `turbo` no está enlazado en
  `medusa-store/node_modules/.bin`. Los scripts raíz pueden fallar; preferir
  comandos por app (`cd apps/backend`, `cd apps/storefront`).
- `backend:seed` filtra `@dtc/backend` pero el backend no declara script `seed`.

## Reglas

- No ejecutar comandos destructivos de DB ni `rm`/reset sin aprobación.
- No leer ni imprimir `.env`, `.env.local`, `.env.local.backup`.
- No silenciar reglas de lint ni `any` para “arreglar” errores.
