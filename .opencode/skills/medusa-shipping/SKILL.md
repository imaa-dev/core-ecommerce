---
name: medusa-shipping
description: Use when working on shipping, fulfillment, delivery options, shipping methods, stock locations, service zones, fulfillment sets or fulfillment providers in this Medusa v2 repo, including the seed and the storefront checkout delivery step.
---

# Medusa shipping / fulfillment

Leer `docs/shipping.md` antes de modificar envíos.

## Estado actual

- Único proveedor: `manual_manual`.
- No hay módulos/providers de envío personalizados.
- Seed: `apps/backend/src/migration-scripts/initial-data-seed.ts`.

## Estructura del seed

- Stock location `European Warehouse` (Copenhagen, DK).
- Fulfillment set `European Warehouse delivery` tipo `shipping`.
- Service zone `Europe` con `geo_zones` de `gb, de, dk, se, fr, es, it`.
- Enlaces: stock location -> fulfillment provider y -> fulfillment set.

## Opciones de envío

| Nombre              | provider        | price_type | Precio | code       |
| ------------------- | --------------- | ---------- | ------ | ---------- |
| `Standard Shipping` | `manual_manual` | `flat`     | 10     | `standard` |
| `Express Shipping`  | `manual_manual` | `flat`     | 10     | `express`  |

- Precios para `usd`, `eur` y `region_id`.
- Reglas: `enabled_in_store = true`, `is_return = false`.
- No hay envío calculado real; la UI soporta `calculated` pero ningún provider lo
  produce.

## Storefront

- `src/lib/data/fulfillment.ts`:
  - `listCartShippingMethods` -> `GET /store/shipping-options?cart_id=`.
  - `calculatePriceForShippingOption` -> `POST /store/shipping-options/:id/calculate`.
- `src/modules/checkout/components/shipping/index.tsx`:
  - Separa `pickup` vs `shipping` por `service_zone.fulfillment_set.type`.
  - `flat` usa `option.amount`; `calculated` usa el precio calculado.
  - Selección -> `setShippingMethod` -> `POST /store/carts/:id/shipping-methods`.

## Reglas

- No hardcodear costos en el storefront; usar lo que devuelve la API.
- Respetar Inventory (`insufficient_inventory`) y Sales Channels.
- Cambios de esquema de fulfillment: hacerlos vía workflows/módulos core, no SQL.

## Verificación

```bash
cd medusa-store/apps/backend && pnpm run lint
cd medusa-store/apps/storefront && pnpm run lint
```
