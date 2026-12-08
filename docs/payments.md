# Pagos

Documento basado en el código del storefront y en el seed. El backend no registra
providers de pago propios; se apoya en los providers de Medusa.

## Configuración en el seed

- La región `Europe` se crea con `payment_providers: ["pp_system_default"]`
  (`src/migration-scripts/initial-data-seed.ts`).
- `pp_system_default` es el proveedor manual (sin captura real de tarjeta).

## Providers reconocidos por el storefront

`src/lib/constants.tsx` define el mapa `paymentInfoMap` y helpers:

| provider_id                   | Tipo            | Helper          |
| ----------------------------- | --------------- | --------------- |
| `pp_stripe_stripe`            | Tarjeta         | `isStripeLike`  |
| `pp_medusa-payments_default`  | Tarjeta         | `isStripeLike`  |
| `pp_stripe-ideal_stripe`      | iDeal           | `isStripeLike`  |
| `pp_stripe-bancontact_stripe` | Bancontact      | `isStripeLike`  |
| `pp_paypal_paypal`            | PayPal          | `isPaypal`      |
| `pp_system_default`           | Pago manual     | `isManual`      |

- `isStripeLike` reconoce `pp_stripe_*` y `pp_medusa-*`.
- Existe soporte de iconos para PayPal, iDeal y Bancontact, pero el flujo de
  pago implementado en `PaymentButton` solo ramifica para Stripe-like y manual;
  el resto cae en "Select a payment method".

## Flujo de pago

1. `src/lib/data/payment.ts` → `GET /store/payment-providers?region_id=` ordena
   y devuelve los métodos disponibles.
2. `src/modules/checkout/components/payment/index.tsx`:
   - Para métodos Stripe-like llama `initiatePaymentSession(cart, { provider_id })`
     (`POST` de sesión de pago vía SDK).
   - Botón "Continue to review" o "Enter payment details".
3. `src/modules/checkout/components/payment-button/index.tsx`:
   - **Stripe-like**: `StripePaymentButton` usa `stripe.confirmPayment` con
     `redirect: "if_required"` y `return_url`
     `/api/payment-return?cart_id=<id>&country_code=<cc>`. Si el PaymentIntent
     queda `requires_capture` o `succeeded`, llama `placeOrder`.
   - **Manual**: `ManualTestPaymentButton` llama `placeOrder` directamente.
4. `src/app/api/payment-return/route.ts` (retorno de métodos con redirección):
   - Valida `payment_intent` y `payment_intent_client_secret` contra la sesión de
     pago del carrito.
   - Si `redirect_status=failed`, vuelve a `checkout?step=payment`.
   - Si es correcto, ejecuta `placeOrder` (`POST /store/carts/:id/complete`).

## Montaje de Stripe

- `src/modules/checkout/components/payment-wrapper/index.tsx`:
  - `stripeKey` = `NEXT_PUBLIC_STRIPE_KEY` o
    `NEXT_PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY`.
  - `stripeAccount` opcional desde `NEXT_PUBLIC_MEDUSA_PAYMENTS_ACCOUNT_ID`.
  - Solo monta `StripeWrapper` si la sesión pendiente es Stripe-like y hay clave.
- `stripe-wrapper.tsx` usa `client_secret` de la sesión y `Elements`.

## Variables de entorno relevantes

Definidas en `apps/storefront/.env.local` (no versionado) y documentadas en el
README del storefront:

- `NEXT_PUBLIC_STRIPE_KEY` — clave publicable de Stripe (opcional).
- `NEXT_PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY` — clave de Medusa Payments
  (opcional).
- `NEXT_PUBLIC_MEDUSA_PAYMENTS_ACCOUNT_ID` — usada en el código
  (`payment-wrapper`), no aparece en `.env.local`.
- `NEXT_PUBLIC_ADYEN_CLIENT_KEY` / `NEXT_PUBLIC_ADYEN_ENVIRONMENT` — presentes en
  `.env.local`; no se encontró código que las consuma.

## Observaciones

- No hay código de captura/refund en el repositorio; se delega en los workflows
  core de Medusa.
- El pago real (Stripe) requiere instalar y configurar el provider en el backend;
  el repositorio no incluye esa configuración de módulo.
- Medusa Payments y Adyen aparecen solo como variables/soporte de UI, sin lógica
  de integración propia verificable.
