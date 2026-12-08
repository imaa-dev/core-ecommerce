# Storefront (Next.js)

Documento basado en `medusa-store/apps/storefront`.

## Stack

- Next.js `15.5.24` (App Router, `--turbopack` en dev), React `19.0.5`.
- TypeScript `^5.3.2`, Tailwind CSS `^3.0.23`.
- `@medusajs/js-sdk` `2.21.2`, `@medusajs/icons`, `@medusajs/ui-preset`.
- Búsqueda: `instantsearch.js` + `@medusajs/instantsearch-adapter`.
- Pagos: `@stripe/stripe-js`, `@stripe/react-stripe-js`.
- Puerto: `8000` (`dev`, `start`).

## Scripts (`package.json`)

```text
dev       next dev --turbopack -p 8000
build     next build
start     next start -p 8000
lint      next lint
analyze   ANALYZE=true next build
```

## Estructura

```text
src/
├── app/                     # App Router
│   ├── layout.tsx
│   ├── [countryCode]/
│   │   ├── (main)/          # home, store, products, cart, account, order
│   │   └── (checkout)/      # checkout
│   └── api/payment-return/  # retorno de pago
├── lib/
│   ├── config.ts            # SDK Medusa + cabecera de locale
│   ├── constants.tsx        # paymentInfoMap y helpers
│   ├── search-client.ts     # adapter InstantSearch
│   ├── data/                # Server Actions / fetch de datos
│   ├── hooks/               # hooks UI
│   └── util/                # utilidades (precio, moneda, locale, etc.)
├── modules/                 # componentes y templates por dominio
│   ├── account, cart, categories, checkout, collections, common,
│   ├── home, layout, order, products, shipping, skeletons, store
├── middleware.ts            # resolución de país/región
└── styles/globals.css
```

## Rutas principales (`src/app/[countryCode]`)

- `(main)/page.tsx` — home con colecciones destacadas.
- `(main)/store/page.tsx` — listado/búsqueda con InstantSearch.
- `(main)/products/[handle]/page.tsx` — detalle de producto.
- `(main)/categories/[...category]/page.tsx` — categoría por handle.
- `(main)/collections/[handle]/page.tsx` — colección.
- `(main)/cart/page.tsx` — carrito.
- `(checkout)/checkout/page.tsx` — checkout multi-paso.
- `(main)/account/...` — dashboard, `orders`, `orders/details/[id]`,
  `addresses`, `profile`, `@login`.
- `(main)/order/[id]/confirmed/page.tsx` — orden confirmada.
- `(main)/order/[id]/transfer/[token]/{page,accept,decline}` — transferencia.
- `(main)/verify-account/page.tsx` — verificación de cuenta.
- `api/payment-return/route.ts` — retorno de pagos redirigidos.

## Capa de datos (`src/lib/data`)

- `products.ts` — listado, orden y paginación (`listProducts`,
  `listProductsWithSort`). `listProductsWithSort` pide 100 productos y ordena en
  memoria.
- `categories.ts`, `collections.ts`, `variants.ts`.
- `cart.ts` — carrito y checkout (ver [`commerce-flows.md`](./commerce-flows.md)).
- `customer.ts`, `orders.ts` — cuenta y órdenes.
- `fulfillment.ts`, `payment.ts` — envío y pagos.
- `regions.ts`, `locales.ts`, `locale-actions.ts`, `cookies.ts`,
  `onboarding.ts`.

`src/lib/config.ts` crea el SDK con `NEXT_PUBLIC_MEDUSA_BACKEND_URL` (por defecto
`http://localhost:9000`) y `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`, e inyecta la
cabecera `x-medusa-locale` en cada fetch.

## Middleware

- Resuelve país por URL, Cloudflare, Vercel o región por defecto y redirige a
  `/{country}` (307).
- Cachea el mapa de regiones 1 hora y define cookie `_medusa_cache_id`.
- `matcher` excluye `api`, `_next/static`, `_next/image` y assets.

## Búsqueda

- `src/lib/search-client.ts` crea el adapter InstantSearch contra `/store/search`,
  índice `product`, con `match_strategy: "last"`.
- Monedas con precio en el índice: `eur`, `usd` (`SEARCH_PRICE_CURRENCIES`),
  alineadas con `PRICE_CURRENCIES` del backend.
- `src/modules/store/*` implementa refinamientos, paginación y hits;
  `src/modules/layout/components/search/*` implementa el buscador del navbar.

## Build y verificación

- `next.config.js` ignora errores de ESLint y TypeScript durante el build
  (`ignoreDuringBuilds`, `ignoreBuildErrors`) y deja las imágenes sin optimizar.
- `check-env-variables.js` exige `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` al
  arrancar y aborta si falta.
- `src/lib/util/env.ts` también existe para lectura de variables de entorno.

## Variables de entorno (`.env.local`, no versionado)

Documentadas en el README del storefront y presentes en el archivo local:

- `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` (requerida).
- `NEXT_PUBLIC_MEDUSA_BACKEND_URL`.
- `NEXT_PUBLIC_DEFAULT_REGION`.
- `NEXT_PUBLIC_BASE_URL`.
- `NEXT_PUBLIC_STRIPE_KEY`.
- `NEXT_PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY`.
- `NEXT_PUBLIC_ADYEN_CLIENT_KEY`, `NEXT_PUBLIC_ADYEN_ENVIRONMENT`.
- `MEDUSA_CLOUD_S3_HOSTNAME`, `MEDUSA_CLOUD_S3_PATHNAME`.
- `NODE_ENV`.

## Alias de rutas (`tsconfig.json`)

- `@lib/*` → `src/lib/*`
- `@modules/*` → `src/modules/*`
- `@pages/*` → `src/pages/*`
