import { ApiException } from "@eshop/shared/backend-infra";
import {
  type CreateProductRequest,
  createProductPhotoUrl,
  getProductPhotoId,
  type ManagedProduct,
  type UploadProductPhotoResponse,
  uploadedPhotoUrlSchema,
} from "@eshop/shared/contracts";
import { createEvent, OutboxService } from "@eshop/shared/kafka";
import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { ProductPhotosService } from "@/internal/product-photos/product-photos.service.js";
import {
  type NewStockChange,
  StockChangesService,
} from "@/internal/stock-changes/stock-changes.service.js";

export interface NewProduct {
  productId: string;
  correlationId: string;
  request: CreateProductRequest;
}

@Injectable()
export class OpsProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
    private readonly stockChanges: StockChangesService,
    private readonly photos: ProductPhotosService,
  ) {}

  async getProducts(): Promise<ManagedProduct[]> {
    const products = await this.prisma.product.findMany({
      orderBy: [{ createdAt: "desc" }, { name: "asc" }, { id: "asc" }],
      include: {
        stockChanges: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { change: true, status: true },
        },
      },
    });
    return products.map(({ stockChanges, createdAt, ...product }) => ({
      ...product,
      createdAt: createdAt.toISOString(),
      lastStockChange: stockChanges[0] ?? null,
    }));
  }

  async createProduct({
    productId,
    correlationId,
    request,
  }: NewProduct): Promise<void> {
    await this.requireSavedPhoto(request.imageUrl);
    const command = createEvent(
      "CreateProduct",
      { productId, ...request },
      { correlationId },
    );
    await this.prisma.$transaction((transaction) =>
      this.outbox.add(transaction, productId, command),
    );
  }

  async uploadPhoto(
    photoId: string,
    content: Buffer,
  ): Promise<UploadProductPhotoResponse> {
    await this.photos.savePhoto(photoId, content);
    return { imageUrl: createProductPhotoUrl(photoId) };
  }

  async changeStock(newChange: NewStockChange): Promise<void> {
    if (await this.stockChanges.isRequested(newChange.idempotencyKey)) return;
    await this.requireEnoughStock(newChange);
    await this.stockChanges.requestChange(newChange);
  }

  private async requireSavedPhoto(
    imageUrl: CreateProductRequest["imageUrl"],
  ): Promise<void> {
    const uploaded = uploadedPhotoUrlSchema.safeParse(imageUrl);
    if (!uploaded.success) return;
    if (!(await this.photos.hasPhoto(getProductPhotoId(uploaded.data)))) {
      throw new ApiException("VALIDATION_ERROR", "Photo is not uploaded");
    }
  }

  private async requireEnoughStock({
    productId,
    change,
  }: NewStockChange): Promise<void> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { available: true },
    });
    if (!product) throw new ApiException("NOT_FOUND", "Product is not found");
    if (product.available + change < 0) {
      throw new ApiException("VALIDATION_ERROR", "Not enough stock");
    }
  }
}
