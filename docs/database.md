# Base de datos

Documento basado en el código y scripts presentes en el repositorio. La base de
datos es PostgreSQL gestionada por Medusa v2; **el repositorio no incluye módulos
personalizados ni migraciones propias** (`src/modules/` solo contiene un README).

## Motor y conexión

- PostgreSQL 16 en desarrollo (`compose.dev.yml`, imagen `postgres:16-alpine`).
- Base de datos `medusa`, usuario `medusa`, contraseña desde
  `${POSTGRES_PASSWORD}` de `.env` (no versionado).
- Puerto publicado: `127.0.0.1:5432`.
- Volumen persistente: `postgres_data`.
- El backend se conecta mediante `DATABASE_URL`
  (`medusa-store/apps/backend/medusa-config.ts`).
- El storefront también declara `pg` como dependencia, pero no se encontró uso
  directo de SQL en su código; el acceso a datos es vía `@medusajs/js-sdk`.

## Gestión del esquema

- El esquema lo generan y aplican las migraciones de los módulos core de Medusa:
  `pnpm exec medusa db:migrate` (ver [`development.md`](./development.md)).
- No hay `src/modules/*/migrations/` en el proyecto.
- No se debe editar el esquema a mano ni escribir SQL directo desde el backend;
  la convención documentada en `medusa-store/AGENTS.md` indica usar servicios de
  módulo y workflows.

## Entidades presentes en el código

Las siguientes entidades se referencian explícitamente en el código del
repositorio (seed, `query.graph` o índice de búsqueda). Los nombres coinciden con
los usados por las APIs/consultas de Medusa.

### Catálogo

- `product` — producto (`title`, `handle`, `description`, `status`,
  `thumbnail`, `weight`, `shipping_profile_id`, `created_at`).
- `product_variant` — variantes con `sku`, `options` y `prices`.
- `product_option` / `product_option_value` — opciones (`Size`, `Color` y las
  adicionales `Material`, `Fit`, `Sleeve` del seed demo).
- `product_tag` — etiquetas (`value`).
- `product_category` — categorías (`name`, jerarquía `parent_category`).
- `product_collection` — colecciones (`title`).
- `product_image` — imágenes (URLs en el seed).

Relaciones usadas en código:

```text
product 1─N product_variant
product 1─N product_image
product N─M product_option (vía options)
product_option 1─N product_option_value
product N─M product_tag (tags)
product N─M product_category (categories)
product N─1 product_collection (collection_id)
product N─1 shipping_profile (shipping_profile_id)
product N─M sales_channel (sales_channels)
```

### Canales, tienda y regiones

- `sales_channel` — canal de ventas por defecto (`Default Sales Channel`).
- `api_key` — publishable API key, enlazada al canal de ventas.
- `store` — tienda; monedas soportadas `eur` (default) y `usd`.
- `region` — región `Europe` con moneda `eur` y países `gb, de, dk, se, fr, es,
  it`.
- `currency` — monedas soportadas.
- `tax_region` — regiones de impuestos por país (`tp_system`).
- `country` — países asociados a regiones (usados por el middleware del
  storefront).

### Inventario

- `inventory_item` — ítems de inventario.
- `inventory_level` — niveles por ubicación y `stocked_quantity` (el seed fija
  `1000000`).

### Fulfillment / envío

- `stock_location` — `European Warehouse` (Copenhagen, DK).
- `fulfillment_set` — `European Warehouse delivery`, tipo `shipping`, con
  `service_zones` y `geo_zones`.
- `service_zone` / `geo_zone` — zonas de servicio y geográficas.
- `shipping_option` — `Standard Shipping` y `Express Shipping` (ver
  [`shipping.md`](./shipping.md)).
- `shipping_profile` — perfil de envío tomado de la migración core.

### Carrito, órdenes y pagos

Referenciadas por el storefront (no creadas por scripts propios):

- `cart` — carrito (incluye `region_id`, `shipping_methods`,
  `payment_collection`, `shipping_address`, `billing_address`, `locale`).
- `line_item` — líneas del carrito.
- `order` — órdenes (`items`, `payment_collections.payments`).
- `payment_collection` — colección de pagos del carrito/orden.
- `payment_session` — sesión de pago por proveedor (`provider_id`, `data`).
- `payment` — pagos registrados en la orden.
- `customer` — cliente (`/store/customers/me`).

### Búsqueda

- `search` — índice `product` gestionado por `src/search/product.ts`. No es una
  tabla relacional de negocio; es el motor de índice de Medusa. Contiene campos
  derivados de productos (`category`, `labels`, `option_values`, precios por
  moneda, `sales_channel_ids`, `status`).

## Seed de datos

Dos scripts pueblan la base de datos. Ninguno se ejecuta automáticamente por el
código documentado.

### `src/migration-scripts/initial-data-seed.ts`

Crea la base de comercio:

1. Canal de ventas y publishable API key.
2. Tienda con monedas `eur`/`usd`.
3. Región `Europe` con los 7 países.
4. Regiones de impuestos por país.
5. Ubicación de stock en Copenhagen y su enlace al fulfillment provider
   `manual_manual`.
6. Fulfillment set con zonas geográficas de los 7 países.
7. Dos opciones de envío (`Standard`, `Express`), ambas `flat` a `10` en
   `usd`, `eur` y por `region_id`.
8. Categorías (`Shirts`, `Sweatshirts`, `Pants`, `Merch`), opciones `Size` y
   `Color`.
9. Cuatro productos publicados con sus variantes, precios y canales.
10. Niveles de inventario (`1000000` por ítem).

### `src/scripts/seed-demo-products.ts`

Crea 50 productos demo deterministas (`handle` prefijo `demo-`) para probar
paginación y facetas de la tienda. Es idempotente por `handle`. Añade colecciones,
tags y opciones extra, y al final reejecuta la ingesta de búsqueda. Se ejecuta con
`npx medusa exec ./src/scripts/seed-demo-products.ts` (ver
[`development.md`](./development.md)).
