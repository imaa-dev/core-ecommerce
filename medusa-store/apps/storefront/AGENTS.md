# AGENTS.md — Storefront Next.js

Reglas específicas para `medusa-store/apps/storefront` (`@dtc/storefront`). Las
reglas generales están en el `AGENTS.md` de la raíz; este archivo las
especializa para Next.js/React.

## Stack real

- Next.js `15.5.24` con **App Router** (`src/app`), React `19.0.5`.
- TypeScript `^5.3.2` (modo `strict` en `tsconfig.json`), Tailwind CSS `^3.0.23`.
- URL: `http://localhost:8000`; scripts `dev --turbopack`, `start -p 8000`.
- SDK: `@medusajs/js-sdk` `2.21.2` (`src/lib/config.ts`).
- Búsqueda: `instantsearch.js` + `@medusajs/instantsearch-adapter`.
- Pagos: `@stripe/stripe-js`, `@stripe/react-stripe-js`.
- Alias: `@lib/*` → `src/lib/*`, `@modules/*` → `src/modules/*`,
  `@pages/*` → `src/pages/*`.

## Estructura real

```text
src/
├── app/                 # App Router
│   ├── layout.tsx
│   ├── [countryCode]/
│   │   ├── (main)/      # home, store, products, cart, account, order
│   │   └── (checkout)/  # checkout
│   └── api/payment-return/route.ts
├── lib/
│   ├── config.ts        # SDK + cabecera x-medusa-locale
│   ├── constants.tsx    # paymentInfoMap y helpers
│   ├── search-client.ts # adapter InstantSearch
│   ├── data/            # Server Actions / acceso a datos
│   ├── hooks/
│   └── util/
├── modules/             # componentes por dominio
├── middleware.ts        # resolución de país/región
└── styles/globals.css
```

## Arquitectura Next.js

- Respetar la estructura actual; no reorganizar carpetas sin autorización.
- Respetar Server Components y Client Components; **priorizar Server
  Components**.
- Usar `"use client"` solo cuando se necesiten hooks, estado o eventos del
  navegador.
- Mantener separación: `app` (rutas/routing), `modules` (UI por dominio),
  `lib/data` (acceso a datos), `lib/util` (utilidades), `lib/hooks` (hooks).
- No duplicar lógica de negocio en componentes; reutilizar `lib/data` y `lib/util`.
- Respetar las reglas de hooks de React; evitar estados duplicados y efectos
  secundarios innecesarios.

## Integración con Medusa

- Usar el SDK y las funciones de `src/lib/data/*` existentes; no crear fetch
  ad-hoc si ya existe una función.
- `src/lib/config.ts` centraliza `NEXT_PUBLIC_MEDUSA_BACKEND_URL` (default
  `http://localhost:9000`) y `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`.
- Respetar Publishable API Keys y Sales Channels (el listado usa
  `region_id`/`fields`).
- Respetar el contexto de región/país: `src/middleware.ts` resuelve el país y
  `getRegion` obtiene la región; no hardcodear país, región ni moneda.
- Evitar llamadas redundantes al backend; aprovechar caché por tags.
- Gestionar errores y respuestas de API de forma explícita (`medusa-error.ts`).

## Ecommerce y checkout: proteger flujos existentes

No modificar sin analizar dependencias:

- Navegación de productos (`products/[handle]`), búsqueda y filtros (`/store`).
- Categorías y collections (`categories/[...category]`, `collections/[handle]`).
- Variantes y selección de opciones (`product-actions`, `?v_id=`).
- Precios y monedas (`get-product-price`, `money.ts`, `noDivisionCurrencies`).
- Carrito (`lib/data/cart.ts`, `modules/cart`).
- Checkout multi-paso: addresses → delivery → payment → review
  (`modules/checkout/templates/checkout-form`).
- Direcciones y métodos de envío (`listCartShippingMethods`,
  `setShippingMethod`).
- Pagos (`lib/data/payment.ts`, `payment-wrapper`, `payment-button`).
- Retorno de pago (`app/api/payment-return/route.ts`).
- Confirmación y órdenes (`order/[id]/confirmed`, `lib/data/orders.ts`).
- Autenticación y cuenta (`lib/data/customer.ts`, `account/*`, cookies).

## React y TypeScript

- Componentes reutilizables; mantener tipado estricto y evitar `any`.
- Usar `HttpTypes` de `@medusajs/types` para datos de Medusa.
- Server Actions con `"use server"` en `src/lib/data/*`.
- Cookies: `_medusa_cart_id`, `_medusa_jwt`, `_medusa_locale`,
  `_medusa_cache_id`, `_medusa_pending_customer`; respetar sus flags
  (`httpOnly`, `sameSite`, `secure`) definidos en `lib/data/cookies.ts`.
- No introducir librerías de estado/UI sin autorización.

## Rendimiento, caché y SEO

- Usar `cache: "force-cache"` y tags por visitante (`getCacheTag`) como el resto
  de `lib/data`.
- Revalidar con `revalidateTag` tras mutaciones (carrito, pago, región, locale).
- Evitar solicitudes redundantes y waterfalls innecesarios.
- Mantener metadatos (`metadata`, `generateMetadata`) y estructura SEO existente.
- Respetar la configuración de imágenes de `next.config.js` (sin optimización y
  `remotePatterns` declarados).
- Evitar problemas de hidratación entre Server y Client Components.

## Diseño y UX

- Mantener consistencia visual y reutilizar componentes/estilos existentes
  (`modules/common`, Tailwind).
- Mantener diseño responsive y accesibilidad.
- Preservar estados de carga, error y vacío existentes
  (`loading.tsx`, `not-found.tsx`, skeletons).
- No introducir librerías de UI sin necesidad.

## Configuración y entorno

- `check-env-variables.js` exige `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` al arrancar.
- Variables documentadas en `.env.local` (no versionado):
  `NEXT_PUBLIC_MEDUSA_BACKEND_URL`, `NEXT_PUBLIC_DEFAULT_REGION`,
  `NEXT_PUBLIC_BASE_URL`, `NEXT_PUBLIC_STRIPE_KEY`,
  `NEXT_PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY`, claves Adyen,
  `MEDUSA_CLOUD_S3_*`, `NODE_ENV`. `NEXT_PUBLIC_MEDUSA_PAYMENTS_ACCOUNT_ID` se
  usa en `payment-wrapper` aunque no figure en `.env.local`.
- No modificar `.env.local` ni `.env.local.backup`; documentar variables en las
  plantillas existentes.
- No cambiar `NEXT_PUBLIC_*` ni URLs de backend sin autorización.

## Comandos y validación

```bash
# desde medusa-store/apps/storefront
pnpm run dev        # next dev --turbopack -p 8000
pnpm run build      # next build
pnpm run lint       # next lint
pnpm run start      # next start -p 8000
```

- `next.config.js` ignora errores de TypeScript/ESLint en build; ejecutar `lint`
  y revisar tipos aparte antes de declarar un cambio correcto.
- Ejecutar `pnpm run build` cuando el cambio afecte rutas o renderizado.

## Convenciones de estilo

- Prettier con `semi: false`; ESLint `next/core-web-vitals` + `next/typescript`.
- Evitar `any`; usar tipos de `@medusajs/types` y de Next.
- Sin código muerto, duplicado ni comentarios obsoletos.

## Zonas restringidas

- `.next/`, `node_modules/`: artefactos, no editar.
- `.env.local`, `.env.local.backup`: no leer, imprimir ni copiar valores.
- No romper el contrato de `app/api/payment-return` ni los flujos de checkout.

## Notas de estado detectadas (no inventar correcciones)

- Hay `console.log` de depuración en `src/lib/data/regions.ts` y en
  `app/[countryCode]/(main)/store/page.tsx`.
- `NEXT_PUBLIC_ADYEN_*` figura en `.env.local` pero no se encontró código que las
  consuma; verificar antes de asumir su uso.
