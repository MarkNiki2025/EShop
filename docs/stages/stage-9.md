# Stage 9: product management and catalog search

## Problem

The catalog was one list, and a new product needed a code change. The operator has to add products and change the stock from the console, and a customer has to find a product by name, category and price.

## Adding a product

```text
console → POST /ops/products → gateway: outbox
  → CreateProduct (products.commands) → inventory: product + outbox
  → ProductChanged (products.events) → gateway and orders save their copies
  → product.added over SSE → open catalogs show the product
```

- **The answer is `202`**, not `201`: `gateway` accepts the command, `inventory` owns the product. The page asks for the list every 2 seconds and says when the product has appeared.
- **The `Idempotency-Key` is the id of the new product.** When the answer is lost and the form is sent again, `inventory` finds the same id and adds nothing.
- **Pictures** are uploaded by the operator or chosen from the files of `gateway` (`productImageUrls`).
- Only the `operator` role has access (`OperatorGuard`).

## Uploading a photo

```text
console → POST /ops/products/photos → gateway: check, compress, save in S3
        ← imageUrl
console → POST /ops/products with this imageUrl
```

- **The photo is sent first, in its own request**, when the operator submits the form. Kafka carries only the address of the photo, never its bytes: messages stay small.
- **Storage:** a private AWS S3 bucket, one object per photo: `product-photos/<id>.webp`. The database stays small, and S3 keeps several copies of every object. `S3Service` is the only code that talks to S3.
- **The bucket is private and `gateway` serves the photos.** The address of a photo does not depend on the storage, so products saved in `inventory`, events and both sites know nothing about S3. The price is that the bytes pass through `gateway`; browsers ask for each photo once a year.
- **Check:** `gateway` opens the file with `sharp` and does not trust its name or type. JPG, PNG and WebP up to 10 MB and 50 megapixels are accepted. SVG is refused, because it can contain scripts.
- **Compression:** WebP, at most 1200 px on the longer side, turned the right way up. Metadata is removed, including the place where the photo was taken.
- **Repeats:** the `Idempotency-Key` is the id of the photo, so a repeated upload saves nothing new: the object is written with `If-None-Match: *`, and S3 refuses to replace an existing one.
- `GET /products/photos/:id` is public and cached for a year, because a saved photo never changes. It has no request limit: one catalog page asks for many photos.
- A product with the address of a photo that was not uploaded gets `400`.
- **S3 does not answer:** an upload, a product with an uploaded photo and the photo itself get `500`; ready pictures, the catalog and orders keep working. `/ready` does not check S3 for this reason.

### S3 settings

| Variable | Value |
|---|---|
| `S3_BUCKET`, `AWS_REGION` | the bucket and its region; use the region of the server |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | key of an IAM user that can use only this bucket |
| `S3_ENDPOINT` | address of a local replacement for S3; empty or absent for AWS |

Development, Compose and the integration tests use [S3Mock](https://github.com/adobe/s3mock) in Docker, so the project starts without an AWS account. The code is the same, only the address differs. To use AWS, set the first four variables to real values and empty `S3_ENDPOINT`. On the server the first four are in the Kubernetes secret `s3-secret`.

The IAM user needs `s3:GetObject` and `s3:PutObject` on `arn:aws:s3:::<bucket>/*` and `s3:ListBucket` on `arn:aws:s3:::<bucket>`. Without `ListBucket` S3 answers `403` instead of `404` for a missing photo, and `gateway` cannot tell it from a wrong key.

## Changing the stock

The operator adds or writes off a number of units. The command carries the difference (`-3`), not the new total: orders change the stock at the same moment, and a new total would erase their changes.

`inventory` writes off with one conditional update (`stock >= 3`), so the stock cannot go below zero even when an order takes the last units first. Units reserved by open orders are already subtracted from the stock, so a write-off never touches them.

`gateway` keeps every request in `stock_changes`, with the id of its command:

| Status | When |
|---|---|
| `pending` | the command is saved, `inventory` has not answered |
| `applied` | `ProductChanged` came with this command as its cause (`causationId`) |
| `rejected` | `StockChangeRejected` came: fewer units are left than the operator wanted to write off |

A write-off larger than the known stock gets `400` at once. `rejected` covers the case when the stock changed after that check. A repeated `Idempotency-Key` does not create a second command.

## Contracts

| Event | Topic | Payload |
|---|---|---|
| `CreateProduct` v2 | `products.commands` | `productId, name, category, price, stock, imageUrl` |
| `ChangeStock` v1 | `products.commands` | `productId, change` |
| `ProductChanged` v2 | `products.events` | v1 and `category` |
| `StockChangeRejected` v1 | `products.events` | `productId, change` |

Both topics use `productId` as the key, so the changes of one product stay in order. `ProductChanged` v1 is read as v2 with the category `other`.

`CreateProduct` v1 accepts only ready pictures, v2 also uploaded photos. `inventory` must be updated before `gateway`: an old `inventory` sends v2 to the dead letters.

Categories are a fixed list in `productCategories`. A new one needs a migration in `inventory` and `gateway` and a name in both sites. The seed gives a category to starting products that were saved before categories existed.

## Search, filters and sorting

- **Search** finds every word in the name or the category name, in any order and case.
- **Filters:** category, price from and to, only in stock.
- **Sorting:** newest, cheapest, most expensive, by name.

All of it runs in the browser in one pure function, `select-products.ts`. The storefront already loads every product, because the cart and live stock need them. The state is kept in the address, so a filtered catalog can be reloaded and shared.

## How to check it

- `integration-tests/src/tests/products.test.ts`: a new product that can be ordered, repeated requests and commands, adding and writing off, a rejected write-off, an uploaded photo, wrong photos and requests. It goes through `gateway` as the console does.
- By hand: open the catalog and the console next to each other, add a product and see it appear without a reload.

## Limits

- A photo stays in S3 when its product was not created after the upload. Nothing deletes such photos.
- HEIC photos from iPhones are not accepted.
- There is no CDN: the first view of a photo in each browser goes through `gateway` to S3.
- S3Mock does not check keys or permissions, so a wrong IAM policy is seen only with the real bucket.
- The name, price, category and picture of a product cannot be edited, and a product cannot be removed.
- With thousands of products the search has to move to the server together with pagination.
- The category names are translated, product names are not.
