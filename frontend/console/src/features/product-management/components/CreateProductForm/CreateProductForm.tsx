"use client";

import {
  PRODUCT_NAME_MAX_LENGTH,
  productCategories,
} from "@eshop/shared/contracts";
import { Button, Form, SelectField, TextField } from "@eshop/shared/frontend";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { createProduct } from "@/entities/product/product.api";
import { CATEGORY_NAMES } from "@/entities/product/product-names";
import { ImagePicker } from "@/features/product-management/components/ImagePicker/ImagePicker";
import {
  type ProductFormValues,
  productFormSchema,
  toCreateProductRequest,
} from "@/features/product-management/model/product-form";
import { useRequestKey } from "@/features/product-management/model/useRequestKey";
import { getErrorMessage } from "@/shared/api/error-message";
import styles from "./CreateProductForm.module.scss";

export type SentProduct = { id: string; name: string };

type CreateProductFormProps = {
  onSent: (product: SentProduct) => void;
  onClose: () => void;
};

export function CreateProductForm({ onSent, onClose }: CreateProductFormProps) {
  const { getKey } = useRequestKey();
  const { mutateAsync: create, error } = useMutation({
    mutationFn: createProduct,
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: { name: "", category: "other", imageUrl: "" },
  });

  const submit = async (values: ProductFormValues): Promise<void> => {
    const request = toCreateProductRequest(values);
    await create({ request, idempotencyKey: getKey(request) }).then(
      ({ productId }) => onSent({ id: productId, name: request.name }),
      () => undefined,
    );
  };

  return (
    <section className={styles.panel} aria-labelledby="new-product">
      <h2 id="new-product">Новий товар</h2>
      <Form
        errorMessage={error && getErrorMessage(error)}
        onSubmit={handleSubmit(submit)}
      >
        <div className={styles.fields}>
          <TextField
            label="Назва"
            autoComplete="off"
            maxLength={PRODUCT_NAME_MAX_LENGTH}
            error={errors.name && "Введіть назву"}
            {...register("name")}
          />
          <SelectField label="Категорія" {...register("category")}>
            {productCategories.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_NAMES[category]}
              </option>
            ))}
          </SelectField>
          <TextField
            type="number"
            inputMode="decimal"
            min={0.01}
            step={0.01}
            label="Ціна, ₴"
            error={errors.priceInHryvnias && "Від 0,01 до 1 000 000"}
            {...register("priceInHryvnias", { valueAsNumber: true })}
          />
          <TextField
            type="number"
            inputMode="numeric"
            min={0}
            label="Кількість на складі"
            error={errors.stock && "Ціле число від 0 до 100 000"}
            {...register("stock", { valueAsNumber: true })}
          />
        </div>
        <ImagePicker {...register("imageUrl")} />
        <div className={styles.actions}>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Надсилаємо…" : "Додати товар"}
          </Button>
          <Button variant="soft" onClick={onClose}>
            Скасувати
          </Button>
        </div>
      </Form>
    </section>
  );
}
