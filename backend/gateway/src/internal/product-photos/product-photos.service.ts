import { ApiException } from "@eshop/shared/backend-infra";
import { productPhotoTypes } from "@eshop/shared/contracts";
import { Injectable } from "@nestjs/common";
import sharp from "sharp";
import { PrismaService } from "@/infra/prisma/prisma.service.js";

export const PHOTO_CONTENT_TYPE = "image/webp";

const PHOTO_MAX_SIDE = 1200;
const SOURCE_MAX_PIXELS = 50_000_000;
const acceptedTypes: readonly string[] = productPhotoTypes;

@Injectable()
export class ProductPhotosService {
  constructor(private readonly prisma: PrismaService) {}

  async savePhoto(id: string, source: Buffer): Promise<void> {
    const content = await this.compressPhoto(source);
    await this.prisma.productPhoto.createMany({
      data: { id, content },
      skipDuplicates: true,
    });
  }

  async hasPhoto(id: string): Promise<boolean> {
    return (await this.prisma.productPhoto.count({ where: { id } })) > 0;
  }

  async getPhoto(id: string): Promise<Uint8Array> {
    const photo = await this.prisma.productPhoto.findUnique({ where: { id } });
    if (!photo) throw new ApiException("NOT_FOUND", "Photo is not found");
    return photo.content;
  }

  private async compressPhoto(
    source: Buffer,
  ): Promise<Uint8Array<ArrayBuffer>> {
    try {
      const image = sharp(source, { limitInputPixels: SOURCE_MAX_PIXELS });
      const { format } = await image.metadata();
      if (!acceptedTypes.includes(`image/${format}`)) {
        throw new Error(`Format ${format} is not accepted`);
      }
      const compressed = await image
        .autoOrient()
        .resize({
          width: PHOTO_MAX_SIDE,
          height: PHOTO_MAX_SIDE,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp()
        .toBuffer();
      return new Uint8Array(compressed);
    } catch {
      throw new ApiException("VALIDATION_ERROR", "Photo cannot be read");
    }
  }
}
