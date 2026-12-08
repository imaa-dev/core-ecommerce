# Envío (shipping / fulfillment)

Documento basado en el seed y en el código del storefront. No describe
integraciones de terceros que no estén presentes en el repositorio.

## Proveedor de fulfillment

- El único proveedor configurado por código es `manual_manual`.
- Se enlaza a la ubicación de stock en
  `src/migration-scripts/initial-data-seed.ts`:

```ts
await link.create({
  [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
  [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
})
```

- No hay módulos ni providers de envío personalizados en `src/modules/`.

## Estructura creada por el seed

- **Shipping profile**: se toma el existente creado por la migración core.
- **Stock location**: `European Warehouse` en `Copenhagen`, `DK`.
- **Fulfillment set**: `European Warehouse delivery`, tipo `shipping`.
- **Service zone**: `Europe` con `geo_zones` para `gb, de, dk, se, fr, es, it`.
- Enlace stock location ↔ fulfillment set.

## Opciones de envío

Creadas con `createShippingOptionsWorkflow` en el seed:

| Nombre              | provider_id      | price_type | Precio | Código     |
| ------------------- | ---------------- | ---------- | ------ | ---------- |
| `Standard Shipping` | `manual_manual`  | `flat`     | `10`   | `standard` |
| `Express Shipping`  | `manual_manual`  | `flat`     | `10`   | `express`  |

- Descripciones: Standard "Ship in 2-3 days."; Express "Ship in 24 hours.".
- Precios definidos para `usd`, `eur` y `region_id`.
- Reglas aplicadas a ambas opciones:
  - `enabled_in_store = true`
  - `is_return = false`

## Consumo desde el storefront

- `src/lib/data/fulfillment.ts`:
  - `listCartShippingMethods(cartId)` → `GET /store/shipping-options?cart_id=`.
  - `calculatePriceForShippingOption(optionId, cartId, data)` →
    `POST /store/shipping-options/:id/calculate` (para `price_type:
    "calculated"`).
- `src/modules/checkout/components/shipping/index.tsx`:
  - Separa métodos `pickup` y `shipping` según
    `service_zone.fulfillment_set.type`.
  - Para opciones `flat` muestra `option.amount`; para `calculated` calcula el
    precio y deshabilita la opción si no devuelve precio.
  - Al seleccionar, ejecuta `setShippingMethod` →
    `POST /store/carts/:id/shipping-methods`.
  - Muestra dirección de tienda para opciones de pickup.
- `src/modules/shipping/components/free-shipping-price-nudge` existe como
  componente de UI (nudge de envío gratis); no se encontró lógica de negocio
  asociada que cree reglas de envío.

## Inventario y disponibilidad

- El seed crea `inventory_levels` con `stocked_quantity: 1000000` por ítem en la
  ubicación de stock.
- Las opciones de pickup usan `option.insufficient_inventory` para deshabilitar
  la selección en el storefront.

## Observaciones

- No hay envío calculado por proveedor externo (solo `flat` en el seed). La UI
  soporta `calculated`, pero no hay provider que lo produzca en este repositorio.
- No hay lógica de envío gratis implementada en backend; solo el componente UI
  `free-shipping-price-nudge`.
