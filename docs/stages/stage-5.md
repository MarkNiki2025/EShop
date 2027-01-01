# Stage 5: storefront

## Problem

A customer has to see real stock, order without a double charge and watch the order change without reloading the page, also after a lost connection.

`frontend/storefront`, port 4000. It talks only to `gateway`: HTTP for requests, SSE for updates. API: [stage 3](stage-3.md).

## Pages

| Route | Shows |
|---|---|
| `/` | catalog: in stock, few left (5 or fewer), sold out |
| `/products/[id]` | one product: large photo, category, price, live stock, "add to cart", up to 4 products of the same category; an unknown id shows a link to the catalog |
| `/cart` | items, quantities, total |
| `/login`, `/register` | sign-in, contact data for delivery |
| `/checkout` | form filled from the profile; needs sign-in |
| `/orders`, `/orders/[id]` | own orders; stages, cancel reason, returned stock and refund, link to pay, "order again"; needs sign-in |

Languages: `uk` and `en` (`next-intl`). Light and dark theme (`next-themes`). Prices are integers in kopiykas, dates are in the `Europe/Kyiv` time zone.

## Data

- **Server data** is in TanStack Query. Every response is checked with its Zod schema in `<entity>.api.ts`.
- **Cart** is in Zustand with `localStorage` and is synced between tabs. It stores only `productId` and `quantity`: name, price and stock come from `GET /products`, so they are never old. Broken saved data gives an empty cart.
- **Session** is the profile query: a customer, or `null` for a guest. The site never sees a token.
- **Errors** are translated by `code`; `message` is never shown.

## Flows

**Checkout.** `getIdempotencyKey` saves a key in `localStorage` with a hash of the request. The same request keeps its key after a lost answer or a reload, so the retry returns the same order. A changed request gets a new key. The button is also disabled while a request runs.

**Expired access.** `http-client.ts` in `shared/src/frontend` gets 401 `UNAUTHORIZED`, calls `POST /auth/refresh` once for all waiting requests and repeats them. If that fails, the session ends and orders leave the cache. A wrong password has its own code, `INVALID_CREDENTIALS`, so it never starts a refresh.

**Live updates.** One `EventSource` per page. `product.stock` and `order.status` change the query cache; a message that does not match its schema is skipped. `order.status` has no payment link, so on `payment` the order is fetched again. After every connection products and orders are fetched again, because updates sent while offline are lost. The browser retries network drops itself; after an HTTP error the site retries in 1, 2, 4 and up to 30 seconds, and checks the profile first, which also refreshes the token.

**Return after login.** `/login?next=<path>` accepts only paths of this site, otherwise a link could send the customer to another one.

## Structure and look

Folders are in `CLAUDE.md`. Code used by both apps is in `shared/src/frontend`, sizes and mixins in `shared/src/styles`. Colors are CSS variables, because Sass variables are fixed at build time and could not change with the theme. Font: Onest through `next/font`. Icons: `lucide-react`.

## Reasons

| Decision | Why |
|---|---|
| Contract as Zod schemas in `shared` | Both sides check the same schema; a document would get old |
| SSE, not polling or WebSocket | Updates go one way, and the browser reconnects by itself |
| Zustand for the cart | It is the only client state; React Context needs more code for storage and tabs |
| Key and disabled button together | The button does not help after a lost answer or a reload |
| Contact data is edited per order | A gift to another address does not change the profile |

## How to check

Open the catalog in two windows and order in one: the stock changes in the other. Stop `gateway` and start it again: the page shows a lost connection and then the current state. Tests cover live updates, the event stream and the return path.

`NEXT_PUBLIC_API_MOCKS=true` runs the site without a backend (MSW, development only). Mock orders move to the next stage every 5 seconds.

## Limits

- The stock on the page is a hint: `inventory` decides.
- A refund made by real Stripe was not checked on the page.
