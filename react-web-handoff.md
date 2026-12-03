# Pay with 6amPay at checkout: handoff for the 6amMart React web team

From the 6amMart User App (Flutter), branch `version-4.4-6ampay`, 2026-12-02.
Built on backend contract **1.5.3** (the `ref_code` flow). Backend: please check every request and answer here against the live server, and answer the questions in section 11.

---

## 1. The idea in one minute

Paying with 6amPay takes two calls:

1. **`POST /api/v1/pay/payment-ref`** checks the customer's PIN and balance and returns a one-time `ref_code`. **No money moves.**
2. **The module's normal paying call** (place order, pay booking, pay trip, pay ride) is sent with that `ref_code`. **The money moves here**, in the same step as the order.

| Before (do not build) | Now |
|---|---|
| `pay_pin` on `order/place` | `ref_code` on `order/place` |
| WebView or redirect to `payment/sixam-pay/pay` | No WebView and no redirect. That URL now answers 404 |
| `sixam_pay` entry in `/config` `active_payment_method_list` | Removed. Show 6amPay from `sixam_pay_module.status` |
| Guests could not pay with 6amPay | Guests can, with phone, SMS code and PIN |
| `gateway_title` as the name | The name of the 6amPay module in `GET /api/v1/module` |

Modules covered: store (food, grocery, ecommerce), pharmacy (cart and prescription), parcel, service, rental (trip fare and security deposit), ride share.

---

## 2. When to show the 6amPay option

### 2.1 Data needed

**`GET /api/v1/config`**: the `sixam_pay_module` block (it is missing when the addon is not published).

```json
"sixam_pay_module": {
  "status": 1,
  "kyc": { "enabled": true, "identity_type": "nid", "face_verification": true, "review_time_hours": 24 },
  "pin": { "length": 4, "max_attempts": 5, "lock_minutes": 30 }
}
```

Only `status` and `kyc.enabled` matter at checkout. A missing `kyc.enabled` means `true`. PIN length is always 4.

**`GET /api/v1/module`**: the row with `module_type` `sixam-pay`. Use its `module_name` as the product name ("6amPay") and its `icon_full_url` as the logo. Do not open this row as a normal module.

**`GET /api/v1/pay/account`** (signed-in only, Mart Bearer token, **no** `X-Pay-Token`). Call it when the payment chooser opens.

```json
{
  "identical_code": "default_200",
  "message": "Successfully fetched",
  "errors": [],
  "content": { "has_account": true, "status": "active", "kyc_status": "approved", "phone": "+8801712345678", "is_phone_verified": true }
}
```

No account:

```json
{ "content": { "has_account": false, "status": null, "kyc_status": null, "phone": "+8801712345678", "is_phone_verified": false } }
```

`status`: `active` | `inactive` | null. `kyc_status`: `not_submitted` | `pending` | `approved` | `denied` | null.

### 2.2 The four states of the row

| State | Rule (check top to bottom) | Row shows | Tap does |
|---|---|---|---|
| **Hidden** | `sixam_pay_module.status` is not 1, or the block is missing | nothing | — |
| **Hidden** | signed in and `pay/account` failed | nothing | — |
| **Ready (guest)** | not signed in | logo, bold name, "Fastest way to pay." and "Use registered account or **Active Now →**" | selects 6amPay. Active Now opens sign-in (2.4) |
| **No account** | signed in, `has_account` false | logo, name, "Fastest way to pay." **Active Now →** | opens 6amPay sign-up. The radio is never selected |
| **Not ready** | signed in, `status` ≠ `active` | greyed, "This account is not active." | nothing |
| **Not ready** | signed in, `kyc.enabled` true and `kyc_status` ≠ `approved` | greyed, "Verify your identity to pay with this account." | nothing |
| **Ready** | everything else | logo, bold name, "Fastest way to pay." | selects 6amPay |

A guest's account is unknown until they type a phone number, so the server decides at the payment step (section 4).

### 2.3 Where the row is never shown

| Place | Why |
|---|---|
| Partial payment (wallet + rest) chosen | contract: `partial_payment` cannot use 6amPay |
| Repeat or scheduled order series, repeat service child booking ("Make Payment" on a repeat child) | contract |
| Retry or switch payment on an already-placed **store** order (order details, payment-failed page, "incomplete payment" sheet) | the store order is created by the paying call, so there is nothing to retry with 6amPay |
| Parcel when the **receiver** pays | only the sender can pay online. If 6amPay was chosen and the payer changes to receiver, fall back to cash |
| Ride for a guest | only the ride's own signed-in customer can pay |
| Subscriptions, wallet add-fund, 6amPay Add Money | 6amPay is not a gateway; it never appears in gateway lists |

The retry sheet of a **failed rental trip payment** does offer 6amPay (the trip exists, so it is paid with `trip/payment`).

### 2.4 Active Now

- Signed-in customer: open the 6amPay sign-up flow.
- Guest: open sign-in. After sign-in, go to Home (the guest checkout is left on purpose), then open 6amPay sign-up if that customer has no 6amPay account.

---

## 3. The Pay with 6amPay page

Opens when the customer confirms the order with 6amPay chosen (Place Order, Send Request, Proceed, Pay Now). A full page, not a sheet.

Contents: title "Pay with 6amPay", logo, the **amount** (section 6), the phone field, a 4-digit PIN field, and the button **Confirm Payment**. A server message shows above the button. Field errors show under their field.

| | Signed-in customer | Guest |
|---|---|---|
| Phone | filled from `pay/account` `phone`, read-only, country code locked too, hint "Use your registered number to pay." | typed. Must be a valid mobile number before anything is sent, else "Enter a valid phone number" |
| Steps | phone + PIN → Confirm → paid | phone + PIN → Confirm → **6-box SMS code** → Verify → paid |

Rules:
- While a request runs, the button spins and Back or Close does nothing.
- Closing the page drops the `ref_code` (section 7).
- A step change clears the typed PIN and code.
- The code step shows the masked `destination` and "Resend code in 1:00", counting down from `resend_after_seconds`. Resend becomes active at 0.

---

## 4. Flows

### 4.1 Signed-in customer

```mermaid
sequenceDiagram
  participant U as Customer
  participant W as React web
  participant S as Server
  W->>S: GET pay/account (when the chooser opens)
  U->>W: picks 6amPay, Place Order
  W->>W: open Pay page with amount
  U->>W: PIN, Confirm Payment
  W->>S: POST pay/payment-ref {amount, phone, pin}
  S-->>W: ref_code
  W->>S: paying call + ref_code (section 5)
  S-->>W: 200 paid
  W->>W: close Pay page, module success screen
```

### 4.2 Guest

```mermaid
sequenceDiagram
  participant U as Guest
  participant W as React web
  participant S as Server
  U->>W: picks 6amPay, Place Order
  W->>W: open Pay page with amount
  U->>W: phone + PIN, Confirm Payment
  W->>S: POST pay/payment-ref {guest_id, phone, amount}  (no PIN)
  S-->>W: otp_verification true, destination, resend_after_seconds
  S-->>U: SMS code
  U->>W: 6-digit code, Verify
  W->>S: POST pay/payment-ref {guest_id, phone, amount, otp, pin}
  S-->>W: ref_code
  W->>S: paying call + ref_code + guest_id
  S-->>W: 200 paid
```

Keep the PIN typed in step 1 in memory only, and send it with the code in call 2.
**Wrong PIN in call 2 uses up the code**: go back to the phone step with the PIN error and an empty PIN. The next Confirm sends call 1 again (new SMS).
Resend = call 1 again with the same body.

---

## 5. API reference

All calls use the normal Mart headers (`X-localization`, `zoneId`, `moduleId` and so on). None of them use `X-Pay-Token` or `Idempotency-Key`.

### 5.1 `POST /api/v1/pay/payment-ref`

It never answers 401. Do not run the global "401 → log out" handler on it.

**Signed-in** (Bearer token):

```json
{ "amount": 500, "phone": "+8801712345678", "pin": "4821" }
```

`phone` must be the account's own phone from `pay/account`, else 422 `pay-phone-mismatch`. Send the amount as is, not rounded.

```json
{
  "identical_code": "default_200", "message": "...", "errors": [],
  "content": { "ref_code": "PR7K2M9XQ4A1", "otp_verification": false, "expires_in_seconds": 600, "destination": null, "resend_after_seconds": null }
}
```

**Guest, call 1** (no Bearer):

```json
{ "guest_id": "77", "phone": "+8801712345678", "amount": 500 }
```

```json
{ "content": { "ref_code": null, "otp_verification": true, "expires_in_seconds": 120, "destination": "+880******678", "resend_after_seconds": 60 } }
```

**Guest, call 2**:

```json
{ "guest_id": "77", "phone": "+8801712345678", "amount": 500, "otp": "123456", "pin": "4821" }
```

The answer has the same shape as the signed-in answer, with a `ref_code`. On a test or demo server the code is always `123456`.

Treat a 200 with neither a `ref_code` nor `otp_verification: true` as a failure.

### 5.2 Paying calls

| Module | Endpoint | Body | Guest |
|---|---|---|---|
| Store, grocery, food, ecommerce, pharmacy cart | `POST /api/v1/customer/order/place` | the usual order body with `payment_method: "sixam_pay"`, `ref_code`, `partial_payment: 0`. **No `pay_pin`** | `guest_id` in the body, as today |
| Prescription order | `POST /api/v1/customer/order/prescription/place` (multipart) | same two fields | same |
| Parcel (sender pays) | `POST /api/v1/customer/order/place` | parcel order body with `payment_method: "sixam_pay"`, `ref_code` | same |
| Service booking | `POST /api/v1/service/booking/payment` | `{ "booking_id": 123, "payment_method": "digital_payment", "payment_gateway": "sixam_pay", "ref_code": "PR…" }` | add `guest_id` to the body |
| Rental trip fare | `POST /api/v1/rental/user/trip/payment` | `{ "trip_id": 45, "payment_method": "digital_payment", "payment_gateway": "sixam_pay", "ref_code": "PR…" }`. **No `callback_url`, no `payment_platform`** | the app sends `?guest_id=…` in the query, as the existing trip payment does |
| Rental security deposit | same endpoint | the trip fare body plus `"payment_for": "deposit"` | same |
| Ride share (after the trip) | `GET /api/v1/rideshare/customer/ride/digital-payment?ride_request_id={id}&payment_method=sixam_pay&ref_code={ref}&tips={tips}` | — | not allowed |

Each call answers the way that module already answers a paid payment. The ride endpoint now answers **200 JSON, not a redirect**.

Order bodies as the app sends them (shortened):

```json
{
  "order_amount": 375, "payment_method": "sixam_pay", "ref_code": "PR7K2M9XQ4A1",
  "order_type": "delivery", "store_id": 2, "partial_payment": 0, "guest_id": 0,
  "cart": [ ... ], "address": "...", "latitude": "...", "longitude": "...",
  "contact_person_name": "...", "contact_person_number": "+8801712345678", "dm_tips": "", "...": "every other field as today"
}
```

A successful `order/place` answers as today (order id, message, `user_id` for a guest who created an account).

### 5.3 How each module goes on

| Module | When the Pay page opens | Closed without paying | After paid |
|---|---|---|---|
| Store, pharmacy, prescription, parcel | Place Order / Send Request. **No order exists yet**: the paying call creates it | No order is made. The customer can place again | Order success page, clear the cart, as for any paid order |
| Service | Right after `service/booking/place` succeeds (booking placed with `payment_method: "digital_payment"`, unpaid) | Booking stays unpaid → service payment-failed page, which offers 6amPay again (same booking, no second one) | Booking success page |
| Rental trip fare | Trip details → Pay Now → 6amPay → Proceed, or the failed-payment retry sheet | Trip stays unpaid | Close the sheet, re-read the trip |
| Rental deposit | Self-drive checkout: after the booking succeeds. Also trip details → unpaid deposit → Need to pay | Back on checkout. The next Book pays **the pending deposit of the same trip**, not a new trip | Open the trip, deposit shown paid |
| Ride | Ride payment page → Pay Now with 6amPay | Ride stays unpaid | Re-read the current ride, open ride complete. No WebView |

---

## 6. The amount (must equal the server's charge)

`ref_code` is tied to one exact amount. If the paying call charges a different amount → 422 `pay-ref-amount-mismatch`.

| Module | Amount the app sends to `pay/payment-ref` |
|---|---|
| Store, pharmacy, prescription | the order total shown at checkout (after coupon, tips, delivery charge, tax, extra packaging) = `order_amount` |
| Parcel | the bill's **total** (delivery charge + tips + tax − Pro savings), not the bare `charge` (see 11.1) |
| Service | the booking total still to pay |
| Rental fare | the "Total trip cost" still to pay |
| Rental deposit | `deposit.amount` of the trip |
| Ride | `paid_fare` + tips |

If the total changes (coupon, tip, delivery type, address) after a `ref_code` was taken, get a new one. The app never keeps a `ref_code` past the Pay page, so this happens naturally.

---

## 7. `ref_code` rules for the client

- Ask for it only when the customer taps Confirm (signed in) or Verify (guest), and send the paying call right after.
- Keep it in memory on the Pay page only. Never in storage, the URL or the cart.
- Valid once, for 10 minutes, for this exact amount and the same caller (customer or `guest_id`).
- **Paying call refused with an ordinary error** (for example store closed, out of stock): keep the `ref_code`. A refused call moves no money and leaves it unused, so the next Confirm sends the paying call again **with the same `ref_code`**, without asking the PIN or code again.
- **`pay-ref-invalid`, `pay-ref-expired`, `pay-ref-amount-mismatch`**: drop the `ref_code`, go back to the phone/PIN step, show the server message.
- **The paying call got no answer** (timeout, network) and the retry then gets `pay-ref-invalid`: the first call may have paid. Show "We could not confirm this payment. Check your orders before paying again." instead of the server message.
- Closing the Pay page drops the `ref_code`. Opening it again starts fresh.

---

## 8. Errors

### 8.1 Shapes

`order/place` and `prescription/place` refuse in Mart's order shape:

```json
{ "errors": [ { "code": "pay-insufficient-balance", "message": "<server message>" } ] }
```

`pay/payment-ref` and the service, rental and ride calls refuse in the 6amPay shape:

```json
{
  "identical_code": "error", "message": "<server message>",
  "errors": [ { "code": "pay-pin-wrong", "message": "<server message>" } ],
  "content": { "attempts_left": 2 }
}
```

Read the code from `errors[0].code` and show `errors[0].message`. Read `content.attempts_left` and `content.retry_after_seconds` when present. **Always show the server's message**; the codes below only choose where it goes. Do not also fire the global error toast, as the Pay page already shows the message.

### 8.2 Codes

| Code | HTTP | When | Where the app shows it |
|---|---|---|---|
| `pay-feature-disabled` | 403 | admin turned 6amPay off | message. Hide the row next time `/config` loads |
| `pay-account-not-found` | 404 | no 6amPay account for this customer or phone | under the phone |
| `pay-phone-mismatch` | 422 | signed-in customer sent another phone | under the phone |
| `pay-account-inactive` | 403 | account blocked or inactive | message above the button |
| `pay-kyc-required` | 403 | KYC not approved | message above the button |
| `pay-pin-wrong` | 422 | wrong PIN, `attempts_left` | under the PIN, with attempts left. Guest: back to the phone step |
| `pay-pin-locked` | 403 | too many wrong PINs, `retry_after_seconds` | "Temporarily blocked" sheet with the wait |
| `pay-insufficient-balance` | 422 | balance below the amount (checked at both calls) | message above the button |
| `pay-otp-unavailable` | 403 | guest, but phone verification or SMS is off on the server | message. The customer picks another method |
| `pay-otp-wrong`, `pay-otp-expired` | 422 | bad or old guest code | under the code boxes |
| `pay-otp-blocked` | 429 | 5 wrong codes, phone blocked 10 min, `retry_after_seconds` | under the code boxes |
| `pay-ref-invalid` | 422 | unknown, used, or someone else's `ref_code` | section 7 |
| `pay-ref-expired` | 422 | older than 10 minutes | section 7 |
| `pay-ref-amount-mismatch` | 422 | the charge is not the `ref_code` amount | section 7 |
| `pay-not-found` | 404 | trip, ride or booking already paid or closed | message. Re-read that screen |
| 422 on `guest_id` | 422 | no Bearer token and no `guest_id` | client bug: always send one of them |
| any module error (store closed, item out of stock…) | 4xx | the order itself failed | message above the button, keep the `ref_code` |

Guest code limits: valid 120 s, resend after 60 s, 5 wrong codes block the phone for 10 min.

---

## 9. After the payment

| Place | Shows |
|---|---|
| Order details, status card | "…paid by 6amPay" (module name) |
| Order details, payment method row | 6amPay logo and name, with the amount |
| Order details, retry and "switch to cash" buttons | never shown for `payment_method` `sixam_pay` |
| Order list and success page | paid, as for any digital payment (server marks it paid at placing) |
| 6amPay history | the payment once, type `order_payment`. A store order may also have a `payment_discount` credit when admin set one |

Refunds: a cancelled **customer** order refunds to the Mart wallet when admin allows it (nothing is written in 6amPay history). A cancelled **guest** order is not refunded to any wallet; admin settles it by hand.

---

## 10. Test cases

Accounts: **A** signed in, 6amPay active, KYC approved, enough balance. **B** signed in, no 6amPay account. **C** guest with a phone registered on 6amPay. **D** signed in, 6amPay inactive or KYC pending.

| # | Case | Expected |
|---|---|---|
| 1 | Admin turns 6amPay off | no 6amPay row anywhere |
| 2 | A opens the chooser | row usable; after picking, the checkout card shows the 6amPay logo and name |
| 3 | B opens the chooser | row with Active Now, radio never fills, tap opens 6amPay sign-up |
| 4 | D opens the chooser | row greyed with the inactive or KYC text |
| 5 | Admin KYC off, account active, KYC not approved | row usable |
| 6 | C opens the chooser | row usable, with "Use registered account or Active Now →" |
| 7 | C taps Active Now and signs in (with and without 6amPay) | lands on Home; sign-up opens only when there is no 6amPay account |
| 8 | Partial payment chosen | no 6amPay row |
| 9 | A pays a store order | Pay page with the total and read-only number → right PIN → order success, cart empty |
| 10 | A wrong PIN | message under the PIN with attempts left |
| 11 | A wrong PIN until locked | blocked sheet with the wait |
| 12 | A order above the balance | server message above the button |
| 13 | A taps Back while the button spins | nothing happens |
| 14 | A closes the Pay page unpaid | back on checkout, no order made, Place Order works again |
| 15 | A order fails for a store reason | server message; second Confirm retries with the same `ref_code`, no PIN asked again |
| 16 | C phone + PIN | 6 code boxes, masked number, resend timer |
| 17 | C right code | order placed |
| 18 | C wrong code | message under the boxes |
| 19 | C right code, wrong PIN | back to the phone step, PIN empty |
| 20 | C resend after the timer | new SMS, timer restarts |
| 21 | C types a non-mobile number | "Enter a valid phone number", nothing sent |
| 22 | Pharmacy cart and prescription order, A and C | same as 9 and 17 |
| 23 | Parcel, sender pays, A and C | Pay page shows the bill's total; paid; no `pay-ref-amount-mismatch` |
| 24 | Parcel, switch to receiver pays | row gone; a chosen 6amPay falls back to cash |
| 25 | Service booking, A and C | booking placed, Pay page with the booking total, booking success |
| 26 | Service, close the Pay page unpaid | payment-failed page; retry with 6amPay pays the same booking |
| 27 | Repeat service child, Make Payment | no 6amPay row |
| 28 | Rental trip fare, A and C | Pay page with the trip cost; trip reads paid |
| 29 | Rental self-drive deposit, close unpaid, book again | pays the pending deposit of the same trip, no second trip |
| 30 | Rental failed-payment retry sheet | 6amPay row; paying it clears the sheet |
| 31 | Ride, add a tip, pay with 6amPay | Pay page with fare + tip; ride complete; no WebView or redirect |
| 32 | Ride as a guest | no 6amPay row |
| 33 | Any refusal on any module | one message on the Pay page, no second toast behind it |
| 34 | Order details of a 6amPay order | 6amPay name and logo; no retry or switch-to-cash |
| 35 | 6amPay history | the payment once, for the charged amount |

---

## 11. Open questions for the backend

1. **Parcel amount.** The app asks for the bill's `total` (charge + tips + tax − Pro savings), not `charge`. Which one does `order/place` compare with the `ref_code` amount?
2. **Ride amount.** The app sends `paid_fare` + `tips`. Is that exactly what `ride/digital-payment` charges?
3. **Rental guest.** The app sends `guest_id` in the query of `rental/user/trip/payment` (as the existing gateway call does). Please confirm the 6amPay path reads it from the query, not only from the body.
4. **Timed-out `order/place`.** If it times out, the client has no order id to check, and a retry with the same `ref_code` answers `pay-ref-invalid`. Could `order/place` answer the already-made order for a `ref_code` the same caller already used, so the client can show success instead of "check your orders"?
5. **`pay/account` in 1.5.** Is the answer still `has_account`, `status`, `kyc_status`, `phone`, `is_phone_verified`?
6. **Contract files.** The app's copies of `openapi.yaml` (1.4.4) and `api-contract.md` are older than 1.5.x. Please send the 1.5.x versions so both clients read the same source.

---

## 12. Not covered here

These came in the backend's 1.5.4 to 1.5.9 notes after this flow was built. Take them from the backend's latest guide (`sixampay-payment-ref-app-guide.md`, 1.5.9), not from this file:
- Pro plan subscription paid with 6amPay (1.5.9).
- Favourite store payment discount (1.5.4).
- Cashback labels and the `pay_cashback_received` push (1.5.7).
- Paying a store by QR (`POST pay/payments`) is unchanged: PIN plus the Pay session. It is not a checkout flow.

Figma (6amPay file): chooser `3928:26155`; 6amPay row states `3928:34943`, `3928:35132`, `3928:35039`; Pay page `3928:35327`, `3928:35225`, `3928:35378`, `3928:35276`. The Figma code step has 5 boxes; the server sends 6 digits, so build 6.
