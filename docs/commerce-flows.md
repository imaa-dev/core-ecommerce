# Flujos de comercio

Documento derivado del código del storefront (`src/lib/data/*`, `src/app/*`,
`src/modules/*`) y del seed del backend. Describe solo lo que está implementado.

## Navegación y región

- `src/middleware.ts` resuelve el país en cada request:
  1. Primer segmento de la URL si es un país de alguna región.
  2. `request.cf.country` (Cloudflare).
  3. Cabecera `x-vercel-ip-country` (Vercel).
  4. `NEXT_PUBLIC_DEFAULT_REGION` (por defecto `dk`).
  5. Primer país disponible en las regiones.
- Si la URL no empieza por el país resuelto, redirige a `/{country}{path}` con
  `307`.
- Mantiene la cookie `_medusa_cache_id` para el cacheo por visitante.
- `src/lib/data/regions.ts` (`getRegion`) mapea país → región en memoria y se
  usa en páginas para obtener `region_id` y `currency_code`.

## Catálogo y búsqueda

- Listado y detalle de producto: `src/lib/data/products.ts`
  (`/store/products`, campos de variantes, precios calculados y metadatos).
- Categorías: `src/lib/data/categories.ts` (`/store/product-categories`).
- Colecciones: `src/lib/data/collections.ts` (`/store/collections`).
- Variantes: `src/lib/data/variants.ts` (`/store/product-variants/:id`).
- Página de tienda (`/store`): usa `InstantSearch` con
  `src/lib/search-client.ts` contra `/store/search` (índice `product`),
  refinamientos por opciones, precio y "on sale", y paginación.
- El detalle de producto admite `?v_id=<variantId>` para preseleccionar variante
  (`products/[handle]/page.tsx`).

## Carrito

Implementado en `src/lib/data/cart.ts` (Server Actions):

- `retrieveCart` — `GET /store/carts/:id` usando la cookie `_medusa_cart_id`.
- `getOrSetCart` — crea carrito si no existe o actualiza su `region_id` al
  cambiar de región; persiste el ID en cookie.
- `addToCart` — `POST` línea con `variant_id` y `quantity`.
- `updateLineItem` / `deleteLineItem` — actualizan/eliminan líneas.
- `applyPromotions` — aplica `promo_codes` al carrito.
- `updateRegion` — actualiza región del carrito y revalida caches.
- Revalidación de tags de cache (`carts`, `fulfillment`, `orders`) tras cada
  mutación (`src/lib/data/cookies.ts`).

Página: `src/app/[countryCode]/(main)/cart/page.tsx` y
`src/modules/cart/*`.

## Checkout

Página: `src/app/[countryCode]/(checkout)/checkout/page.tsx`.

Pasos (por `?step=`), orquestados en
`src/modules/checkout/templates/checkout-form/index.tsx`:

1. **Addresses** — `setAddresses` valida formulario y redirige a
   `?step=delivery`; soporta `same_as_billing`.
2. **Delivery** — `listCartShippingMethods` (`GET /store/shipping-options`) y
   `setShippingMethod` (`POST /store/carts/:id/shipping-methods`). Para opciones
   `calculated` se llama `POST /store/shipping-options/:id/calculate`.
3. **Payment** — `listCartPaymentMethods`
   (`GET /store/payment-providers?region_id=`), `initiatePaymentSession` y
   proveedores mapeados en `src/lib/constants.tsx`.
4. **Review** — revisión y botón de pago (`PaymentButton`).

El resumen lateral (`checkout-summary`) muestra totales, líneas y código de
descuento.

## Pago y creación de orden

- Proveedores tipo Stripe/Medusa Payments: `StripePaymentButton` monta Stripe
  Elements (`payment-wrapper/stripe-wrapper.tsx`) y usa
  `stripe.confirmPayment` con `redirect: "if_required"` y `return_url`
  `/api/payment-return?cart_id=...&country_code=...`.
- Proveedor manual (`pp_system_default`): `ManualTestPaymentButton` llama
  `placeOrder` directamente.
- `placeOrder` (`src/lib/data/cart.ts`) ejecuta `POST /store/carts/:id/complete`.
  Si la respuesta es una orden, revalida caches, borra el carrito y redirige a
  `/order/:id/confirmed`.
- `src/app/api/payment-return/route.ts` valida la sesión de pago (por
  `payment_intent` y `client_secret`) antes de completar la orden; si el banco
  rechaza (`redirect_status=failed`) vuelve al paso `payment` para reintentar.

Ver [`payments.md`](./payments.md) para proveedores.

## Clientes y cuenta

- `src/lib/data/customer.ts`: registro, login, verificación por email,
  `retrieveCustomer` (`/store/customers/me`), perfil, direcciones.
- Verificación de email: durante el flujo se guarda `_medusa_pending_customer`
  en cookie hasta que el cliente verifica e inicia sesión.
- Token JWT en cookie `_medusa_jwt` (`httpOnly`, `sameSite: lax`), enviado como
  `Authorization: Bearer`.
- Páginas en
  `src/app/[countryCode]/(main)/account/`: dashboard, `orders`,
  `orders/details/[id]`, `addresses`, `profile`, y `@login`.
- Transferencia de orden entre cuentas: `src/lib/data/orders.ts`
  (`requestTransfer`, `acceptTransfer`, `declineTransfer`) con las páginas
  `order/[id]/transfer/[token]/{accept,decline,page}`.

## Órdenes

- `src/lib/data/orders.ts`: `retrieveOrder` (`/store/orders/:id`) y `listOrders`
  (`/store/orders`).
- Página de confirmación: `order/[id]/confirmed/page.tsx`.
- Detalle dentro de la cuenta: `account/@dashboard/orders/details/[id]`.

## Idiomas (locales)

- `src/lib/data/locales.ts` consulta `GET /store/locales`; si no existe (404)
  devuelve `null`, por lo que los locales son opcionales.
- `src/lib/data/locale-actions.ts` gestiona la cookie `_medusa_locale`, actualiza
  el `locale` del carrito y envía la cabecera `x-medusa-locale` en cada petición
  (`src/lib/config.ts`).

## Caches

- Los fetch del SDK usan `cache: "force-cache"` con tags por visitante
  (`getCacheTag` → `"<tag>-<cacheId>"`).
- `revalidateTag` se llama tras mutaciones de carrito, pago, región y locale.
