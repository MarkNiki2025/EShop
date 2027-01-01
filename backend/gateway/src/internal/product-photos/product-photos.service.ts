import { ApiException } from "@eshop/shared/backend-infra";
import { productPhotoTypes } from "@eshop/shared/contracts";
import { Injectable } from "@nestjs/common";
import sharp from "sharp";
import { S3Service } from "@/infra/s3/s3.service.js";

export const PHOTO_CONTENT_TYPE = "image/webp";

const PHOTO_MAX_SIDE = 1200;
const SOURCE_MAX_PIXELS = 50_000_000;
const acceptedTypes: readonly string[] = productPhotoTypes;

@Injectable()
export class ProductPhotosService {
  constructor(private readonly s3: S3Service) {}

  async savePhoto(id: string, source: Buffer): Promise<void> {
    await this.s3.saveFileOnce({
      key: this.createKey(id),
      content: await this.compressPhoto(source),
      contentType: PHOTO_CONTENT_TYPE,
    });
  }

  async hasPhoto(id: string): Promise<boolean> {
    return this.s3.hasFile(this.createKey(id));
  }

  async getPhoto(id: string): Promise<Uint8Array> {
    const content = await this.s3.findFile(this.createKey(id));
    if (!content) throw new ApiException("NOT_FOUND", "Photo is not found");
    return content;
  }

  private createKey(id: string): string {
    return `product-photos/${id}.webp`;
  }

  private async compressPhoto(source: Buffer): Promise<Uint8Array> {
    try {
      const image = sharp(source, { limitInputPixels: SOURCE_MAX_PIXELS });
      const { format } = await image.metadata();
      if (!acceptedTypes.includes(`image/${format}`)) {
        throw new Error(`Format ${format} is not accepted`);
      }
      return await image
        .autoOrient()
        .resize({
          width: PHOTO_MAX_SIDE,
          height: PHOTO_MAX_SIDE,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp()
        .toBuffer();
    } catch {
      throw new ApiException("VALIDATION_ERROR", "Photo cannot be read");
    }
  }
}
