# Stage 5: storefront

**Goal:** catalog with live stock, cart and checkout, order page with live status.

Mark wants the frontend thread busy while the backend does stages 2 to 4, so this stage is split: part 1 runs now on mocked data, part 2 connects the real `gateway`.

**Rules:** only `frontend/storefront/**`, except the contract files and new dependencies (Mark's OK first). One folder, no worktrees: start editing after the backend thread's step is committed, and only one thread edits at a time. One step = one review.

Versions checked on npm 2026-12-28: MSW 3.0 (can mock both HTTP and SSE), TanStack Query 5.109, React Hook Form 7.94, `@hookform/resolvers` 7.0, Zustand 5.1.

## Part 1: on mocks (now)

### 1. HTTP contract
- Agree with Mark on requests, responses, error shape and SSE messages. The backend builds `gateway` to the same contract.
- Agreed with Mark, schemas in `shared/src/contracts`:
  - `GET /products`: list of `{ id, name, imageUrl, price, available }`
  - `POST /orders`: `{ items: [{ productId, quantity }], customer: { name, email, phone, address } }` with an `Idempotency-Key` header, answers `{ orderId }`
  - `GET /profile`: `{ name, email, phone, address }` of the signed-in customer
  - `GET /orders`: my orders
  - `GET /orders/:id`: items, total, status, cancel reason
  - Prices are integers in kopiykas.
  - `imageUrl` may be null. The database stores the link; the files will live in a Docker volume (who serves them is open). Mock photos are in `frontend/storefront/public/mocks/products`.
  - Error: `{ code, message, correlationId }`. The frontend translates `code`, never shows `message`.
  - Status: `created`, `reserved`, `payment`, `confirmed`, `cancelled`. Cancel reason only for `cancelled`: `OUT_OF_STOCK`, `PAYMENT_FAILED`, `PAYMENT_TIMEOUT`.
  - SSE, `GET /live-updates`: `product.stock` `{ productId, available }`, `order.status` `{ orderId, status, cancelReason }`
- **Choice A:** where the contract lives. Mark chose Zod schemas in `shared/src/contracts`.

### 2. Data layer and mocks
- Requests: axios + TanStack Query (Mark's choice, as in `delivery_food`). One axios instance in `src/shared/api`, base URL from env; responses are parsed with the contract's Zod schema in `<entity>.api.ts`.
- MSW with a few products. Mocks run only in development and are switched by env.
- Done when: a test page shows products from `GET /products`, and turning mocks off gives a clear error.

### 2b. i18n and dark theme
- Asked for by Mark, done before the pages. `next-intl` (uk, en) and `next-themes`, as in `delivery_food`.
- Colors become CSS variables (`--color-primary`) with light and dark values, because Sass variables are fixed at build time.
- Done when: the placeholder page switches language and theme, and keeps both after a reload.

### 3. Catalog
- `entities/product`, `screens/catalog`. Loading, error and empty states. Labels: in stock, few left, sold out. Responsive.

### 4. Cart
- `features/cart`: add, change quantity, remove, total. Survives a page reload and syncs between tabs. Stores only `productId` and `quantity`; name, price and stock always come from `GET /products`. Saved data is validated with Zod, broken data gives an empty cart.
- Stock in the catalog is only a hint: the server decides at checkout.
- Zustand with `persist` to localStorage (Mark's choice). Store only `productId` and `quantity`; take name and price from the products query.

### 5. Checkout
- React Hook Form + Zod, `POST /orders`, then go to the order page.
- Double-submit protection (Mark's choice, mandatory): the button is disabled while pending, and an `Idempotency-Key` header is created once per checkout. A repeated key returns the same `orderId`. After a lost response the retry reuses the same key. The key is saved in `localStorage` with a hash of the request: the same request keeps the key even after a reload, a changed one gets a new key.
- Customer data (Mark's choice): name, email, phone and delivery address are entered at registration. Checkout is prefilled from `GET /profile` and sends `customer` with the order; edits there apply to this order only (default, not confirmed).

### 6. Order page
- Stages: created, reserved, payment, confirmed, or cancelled with a clear reason and "order again". Plus a "my orders" list.
- First on plain `GET /orders/:id`.
- "Order again" puts the same items in the cart and opens it; prices and stock are checked there again.
- Header: catalog, my orders, cart, account first name from `GET /profile`. Dates are shown in the `Europe/Kyiv` time zone.
- Mock orders live in `localStorage` (`mock-orders`) and move to the next stage every 5 seconds.

### 7. Live updates
- SSE updates the TanStack Query cache for stock and order status.
- Connection lost: show it, reconnect, then refetch the current state.
- Test the reconnect logic: likely to break.
- `features/live-updates`: one `EventSource` per page to `GET /live-updates`, event name = update name, `data` = JSON checked with `liveUpdateSchemas`; invalid messages are skipped.
- Every (re)connect refetches products and orders, so nothing missed while offline stays stale. The browser retries network drops itself; after an HTTP error the client retries in 1, 2, 4... up to 30 seconds.
- For the gateway: `EventSource` cannot send an `Authorization` header, so auth has to work through a cookie. CORS needs the exact origin and `Access-Control-Allow-Credentials: true`. Send a heartbeat comment, so dead connections are noticed.

## Part 2: real backend

Needs `gateway` endpoints. The happy path comes in stage 3, cancellations and timeouts in stage 4.

### 8. Connect `gateway`
- Turn mocks off, fix contract mismatches, check the flow end to end, including a cancelled order and a lost connection.
- Done on 2026-12-30 (`feat/storefront-api`): mocks are off by default (`NEXT_PUBLIC_API_MOCKS=false`), photos load straight from `gateway`. `order.status` has no payment link, so on `payment` the storefront refetches the order and shows a link to the Stripe page. Not checked yet with real data: a cancelled order and a lost connection.

## Choices for Mark

| | Question | Needed before | Suggestion |
|---|---|---|---|
| A | Contract as Zod schemas in `shared/src/contracts`, or a document in `docs/` | step 1 | chosen: Zod schemas |
| B | Cart in Zustand + localStorage, or React Context | step 4 | chosen: Zustand + localStorage |
| C | Disabled button only, or also a unique key per checkout that the server checks | step 5 | chosen: both |

## Open

- Login works against mocks until the gateway has auth, see "Login and registration".
- How `gateway` gets catalog and order data (see `plan.md`).

## Redesign (2026-12-30, variant A chosen by Mark)

- Blue accent kept, grey page, white cards. Font: Onest through `next/font/google` (downloaded at build time, served by the app). Icons: `lucide-react`.
- `src/styles/_mixins.scss` holds the shared page width, card, button, total row and the two-column layout with a summary on the right. New pages use these instead of their own values.
- `Button` has `variant="soft"` for products already in the cart. `ProductImage` and `EmptyState` live in `src/components`.

## Login and registration (2026-12-30)

- Pages `/login` and `/register`. Catalog and cart are open to guests. `app/[locale]/(account)` holds checkout and orders; its layout uses `RequireAuth`, which sends a guest to `/login?next=<path>`. `GuestOnly` sends a signed-in customer to `next`, and `getReturnPath` accepts only paths of this site.
- The profile query is the session: a customer when signed in, `null` for a guest. The frontend never sees or stores a token. The cart stays after login and logout.
- `http-client.ts` uses `axios-auth-refresh`: a 401 `UNAUTHORIZED` calls `POST /auth/refresh` once for all waiting requests and repeats them. If it still fails, the session ends and orders leave the cache.
- Live updates reconnect after login and logout, and check the profile before every reconnect, which also refreshes the token.

For the gateway (schemas in `shared/src/contracts/auth.ts`):

- `POST /auth/register` 201 and `POST /auth/login` 200 return the `Customer` and set both cookies. `POST /auth/refresh` and `POST /auth/logout` return 204.
- Error codes: `UNAUTHORIZED` 401 (no, expired or invalid access token; failed refresh), `INVALID_CREDENTIALS` 401, `EMAIL_TAKEN` 409. A wrong password must not use `UNAUTHORIZED`, or the storefront tries to refresh.
- Emails are stored and compared in lower case.
- `/live-updates` is open to guests and then sends only `product.stock`. An expired access token must get 401, not a guest stream. So the access cookie has to live as long as the refresh cookie; only the JWT inside expires early.
- Rotating refresh tokens: two tabs can refresh at the same moment, so the previous token needs a short grace period.
