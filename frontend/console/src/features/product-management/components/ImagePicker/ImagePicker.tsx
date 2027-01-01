import { productImageUrls } from "@eshop/shared/contracts";
import type { ComponentProps } from "react";
import { ProductImage } from "@/entities/product/components/ProductImage/ProductImage";
import { IMAGE_NAMES } from "@/entities/product/product-names";
import styles from "./ImagePicker.module.scss";

type ImagePickerProps = Omit<
  ComponentProps<"input">,
  "className" | "type" | "value"
>;

export function ImagePicker(props: ImagePickerProps) {
  return (
    <fieldset className={styles.picker}>
      <legend className={styles.legend}>Або виберіть готову картинку</legend>
      <label className={styles.option}>
        <input type="radio" value="" {...props} />
        <ProductImage path={null} alt="" />
        Без картинки
      </label>
      {productImageUrls.map((url) => (
        <label key={url} className={styles.option}>
          <input type="radio" value={url} {...props} />
          <ProductImage path={url} alt="" />
          {IMAGE_NAMES[url]}
        </label>
      ))}
    </fieldset>
  );
}
