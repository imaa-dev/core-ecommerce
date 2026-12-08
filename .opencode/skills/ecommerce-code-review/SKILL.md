---
name: ecommerce-code-review
description: Use when reviewing a diff or pull request in this Medusa v2 + Next.js ecommerce repo, to check architecture compliance, commerce correctness, type safety, security, and that routes/commands/docs stay accurate.
---

# Ecommerce code review

Revisar con `docs/` y `AGENTS.md` como referencia. Objetivo: detectar regresiones
en comercio, arquitectura Medusa v2 y seguridad.

## Arquitectura (backend)

- [ ] La lógica de negocio está en workflows/steps, no en route handlers.
- [ ] Las rutas son file-based (`src/api/store|admin/.../route.ts`) y correctas.
- [ ] No se introducen patrones de Medusa v1.
- [ ] Si hay modelo de módulo nuevo/cambiado: existe migración generada con
      `medusa db:generate` (no se editaron migraciones antiguas).
- [ ] `src/search/`: cambios de esquema de precios actualizan también
      `SEARCH_PRICE_CURRENCIES` del storefront.

## Comercio

- [ ] Se respetan Sales Channels, Regions/monedas, Shipping Profiles e Inventory.
- [ ] No hay precios, monedas ni costos de envío hardcodeados.
- [ ] Mutaciones de carrito/orden usan SDK/workflows core.
- [ ] Se mantiene consistencia región -> moneda y caches (`revalidateTag`).
- [ ] Checkout: addresses -> delivery -> payment -> review sigue intacto.

## Storefront

- [ ] Server Actions con `"use server"` donde corresponde.
- [ ] Se usan `HttpTypes` de `@medusajs/types`; se evita `any` y casts inseguros.
- [ ] Cookies (`_medusa_cart_id`, `_medusa_jwt`, `_medusa_locale`) preservan
      `sameSite`/`httpOnly` según `src/lib/data/cookies.ts`.
- [ ] No se rompe el flujo de retorno de pago (`/api/payment-return`).

## Estilo

- [ ] Backend: sin `;`, comillas dobles, 2 espacios, kebab-case.
- [ ] Sin desactivar reglas `@medusajs/*`; lint pasa.
- [ ] Storefront: Prettier `semi: false`; lint pasa.
- [ ] Sin comentarios innecesarios ni código muerto.

## Seguridad

- [ ] No se exponen secretos (`.env`, `.env.local`, `.env.local.backup`).
- [ ] No se añaden credenciales ni claves al repo.
- [ ] No se ejecutan ni proponen comandos destructivos de DB.

## Verificación

Ejecutar lo relevante y reportar resultados:

```bash
cd medusa-store/apps/backend && pnpm run lint
cd medusa-store/apps/backend && pnpm run test:unit
cd medusa-store/apps/storefront && pnpm run lint
cd medusa-store/apps/storefront && pnpm run build
```

## Formato de salida

- Archivos cambiados y motivo.
- Hallazgos por severidad (bloqueante / recomendado / nit).
- Regresiones potenciales (carrito, checkout, pagos, región, búsqueda).
- Verificación ejecutada y su resultado.
