import { randomUUID } from "node:crypto";
import {
  type ChangeStockRequest,
  type CreateProductRequest,
  createProductResponseSchema,
  IDEMPOTENCY_KEY_HEADER,
  type ManagedProduct,
  managedProductsSchema,
  PRODUCT_PHOTO_FIELD,
} from "@eshop/shared/contracts";
import type { Shop } from "./shop.js";
import { waitUntil } from "./wait-until.js";

interface GatewayRequest {
  path: string;
  body: unknown;
  headers?: Record<string, string>;
}

export interface StockChangeCommand extends ChangeStockRequest {
  productId: string;
  idempotencyKey?: string;
}

export class Operator {
  private constructor(
    private readonly gatewayUrl: string,
    private readonly cookies: string,
  ) {}

  static async signIn(shop: Shop): Promise<Operator> {
    const gatewayUrl = shop.services.getUrl("gateway");
    const email = `operator-${randomUUID()}@scenario.invalid`;
    const password = randomUUID();
    const visitor = new Operator(gatewayUrl, "");
    const registered = await visitor.post({
      path: "/auth/register",
      body: {
        email,
        password,
        name: "Test operator",
        phone: "+380000000000",
        address: "Test address",
      },
    });
    if (!registered.ok) {
      throw new Error(`Registration answered ${registered.status}`);
    }
    await shop.query(
      "gateway",
      "UPDATE users SET role = 'operator' WHERE email = $1",
      [email],
    );
    const signedIn = await visitor.post({
      path: "/ops/auth/login",
      body: { email, password },
    });
    if (!signedIn.ok) throw new Error(`Sign in answered ${signedIn.status}`);
    const cookies = signedIn.headers
      .getSetCookie()
      .map((cookie) => cookie.split(";")[0])
      .join("; ");
    return new Operator(gatewayUrl, cookies);
  }

  async createProduct(request: CreateProductRequest): Promise<string> {
    const response = await this.requestProduct(request, randomUUID());
    return createProductResponseSchema.parse(await response.json()).productId;
  }

  async requestProduct(
    request: CreateProductRequest,
    idempotencyKey: string,
  ): Promise<Response> {
    return this.post({
      path: "/ops/products",
      body: request,
      headers: { [IDEMPOTENCY_KEY_HEADER]: idempotencyKey },
    });
  }

  async uploadPhoto(
    content: BlobPart,
    idempotencyKey: string = randomUUID(),
  ): Promise<Response> {
    const body = new FormData();
    body.append(PRODUCT_PHOTO_FIELD, new Blob([content]), "photo");
    return fetch(`${this.gatewayUrl}/ops/products/photos`, {
      method: "POST",
      headers: {
        cookie: this.cookies,
        [IDEMPOTENCY_KEY_HEADER]: idempotencyKey,
      },
      body,
    });
  }

  async changeStock({
    productId,
    change,
    idempotencyKey = randomUUID(),
  }: StockChangeCommand): Promise<Response> {
    return this.post({
      path: `/ops/products/${productId}/stock-changes`,
      body: { change },
      headers: { [IDEMPOTENCY_KEY_HEADER]: idempotencyKey },
    });
  }

  async waitForProduct(
    productId: string,
    isExpected: (product: ManagedProduct) => boolean = () => true,
  ): Promise<ManagedProduct> {
    return waitUntil(
      async () => {
        const products = await this.readProducts();
        return products.find(
          (product) => product.id === productId && isExpected(product),
        );
      },
      { description: `the product ${productId} in gateway` },
    );
  }

  private async readProducts(): Promise<ManagedProduct[]> {
    const response = await fetch(`${this.gatewayUrl}/ops/products`, {
      headers: { cookie: this.cookies },
    });
    return managedProductsSchema.parse(await response.json());
  }

  private async post({
    path,
    body,
    headers,
  }: GatewayRequest): Promise<Response> {
    return fetch(`${this.gatewayUrl}${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: this.cookies,
        ...headers,
      },
      body: JSON.stringify(body),
    });
  }
}
