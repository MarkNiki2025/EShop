"use client";

import {
  PRODUCT_NAME_MAX_LENGTH,
  productCategories,
} from "@eshop/shared/contracts";
import { Button, Form, SelectField, TextField } from "@eshop/shared/frontend";
import { zodResolver } from "@hookform/resolvers/zod";
import { useController, useForm } from "react-hook-form";
import { CATEGORY_NAMES } from "@/entities/product/product-names";
import { ImagePicker } from "@/features/product-management/components/ImagePicker/ImagePicker";
import { PhotoField } from "@/features/product-management/components/PhotoField/PhotoField";
import {
  type ProductFormValues,
  productFormSchema,
} from "@/features/product-management/model/product-form";
import {
  type SentProduct,
  useCreateProduct,
} from "@/features/product-management/model/useCreateProduct";
import { getErrorMessage } from "@/shared/api/error-message";
import styles from "./CreateProductForm.module.scss";

type CreateProductFormProps = {
  onSent: (product: SentProduct) => void;
  onClose: () => void;
};

export function CreateProductForm({ onSent, onClose }: CreateProductFormProps) {
  const { mutateAsync: createProduct, error } = useCreateProduct();
  const {
    control,
    register,
    handleSubmit,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: { name: "", category: "other", imageUrl: "", photo: null },
  });
  const { field: photoField } = useController({ control, name: "photo" });

  const changePhoto = (photo: File | null): void => {
    photoField.onChange(photo);
    void trigger("photo");
  };

  const submit = async (values: ProductFormValues): Promise<void> => {
    await createProduct(values).then(onSent, () => undefined);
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
        <PhotoField
          photo={photoField.value}
          error={errors.photo?.message}
          onChange={changePhoto}
        />
        {!photoField.value && <ImagePicker {...register("imageUrl")} />}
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
