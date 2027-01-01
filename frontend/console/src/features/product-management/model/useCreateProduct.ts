import { useMutation } from "@tanstack/react-query";
import {
  createProduct,
  uploadProductPhoto,
} from "@/entities/product/product.api";
import { type ProductFormValues, toCreateProductRequest } from "./product-form";
import { useRequestKey } from "./useRequestKey";

export type SentProduct = { id: string; name: string };

export function useCreateProduct() {
  const { getKey: getPhotoKey } = useRequestKey();
  const { getKey: getProductKey } = useRequestKey();

  const uploadPhoto = async (photo: File): Promise<string> => {
    const { name, size, lastModified } = photo;
    const idempotencyKey = getPhotoKey({ name, size, lastModified });
    const { imageUrl } = await uploadProductPhoto({ photo, idempotencyKey });
    return imageUrl;
  };

  return useMutation({
    mutationFn: async ({
      photo,
      ...values
    }: ProductFormValues): Promise<SentProduct> => {
      const request = toCreateProductRequest({
        ...values,
        imageUrl: photo ? await uploadPhoto(photo) : values.imageUrl,
      });
      const { productId } = await createProduct({
        request,
        idempotencyKey: getProductKey(request),
      });
      return { id: productId, name: request.name };
    },
  });
}
