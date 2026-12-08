---
name: medusa-commerce
description: Use when working on ecommerce behavior in this repo — carts, line items, checkout steps, orders, customers, regions/currencies, sales channels, inventory, pricing, promotions or discounts, in the Medusa backend or the Next.js storefront data layer.
---

# Medusa commerce

Leer `docs/commerce-flows.md` y `docs/database.md` antes de tocar estos flujos.
Detalle de datos en `docs/database.md`.

## Reglas de negocio

- Respetar Sales Channels, Regions/monedas, Shipping Profiles e Inventory.
- No hardcodear precios, monedas ni costos de envío.
- Los datos del seed son ejemplos, no reglas.
- Mutaciones de carrito/orden deben pasar por workflows core de Medusa; el
  storefront usa el SDK.

## Storefront: capa de datos (`apps/storefront/src/lib/data`)

- `cart.ts`:
  - `retrieveCart`, `getOrSetCart`, `addToCart`, `updateLineItem`,
    `deleteLineItem`, `applyPromotions`, `setShippingMethod`,
    `initiatePaymentSession`, `placeOrder`, `updateRegion`.
  - Persiste el carrito en cookie `_medusa_cart_id`.
  - Tras mutar: `revalidateTag` de `carts`/`fulfillment`/`orders`.
- `customer.ts`: registro/login/verificación, `retrieveCustomer`
  (`/store/customers/me`), perfil y direcciones. Token en cookie `_medusa_jwt`.
- `orders.ts`: `retrieveOrder`, `listOrders`, transferencias de orden.
- `products.ts`, `categories.ts`, `collections.ts`, `variants.ts`,
  `regions.ts`, `locales.ts`.

## Checkout

Pasos (`?step=`): addresses -> delivery -> payment -> review, en
`src/modules/checkout/templates/checkout-form`.
- Direcciones: `setAddresses` (valida, soporta `same_as_billing`).
- Delivery: `listCartShippingMethods` + `setShippingMethod`.
- Payment: `listCartPaymentMethods` + `initiatePaymentSession`.
- Orden: `placeOrder` -> `POST /store/carts/:id/complete`.

## Región y moneda

- `src/middleware.ts` resuelve país y redirige a `/{country}`.
- `getRegion(countryCode)` mapea país -> región -> `currency_code`.
- Al cambiar región, `updateRegion` actualiza el carrito y revalida caches.

## Búsqueda y precios

- Índice `product` con precios por moneda `eur`/`usd`.
- Mantener sincronizados `PRICE_CURRENCIES` (backend) y
  `SEARCH_PRICE_CURRENCIES` (storefront).

## Verificación

- Storefront: `cd apps/storefront && pnpm run lint && pnpm run build`.
- Backend (si cambia lógica): `cd apps/backend && pnpm run lint`.
- Evitar `any`; usar `HttpTypes` de `@medusajs/types`.
