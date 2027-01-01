import type { Product } from "@eshop/shared/contracts";
import { useTranslations } from "next-intl";
import { ProductImage } from "@/components/ProductImage/ProductImage";
import { getStockLevel } from "@/entities/product/product.stock";
import { AddToCartButton } from "@/features/cart/components/AddToCartButton/AddToCartButton";
import { usePriceFormat } from "@/shared/lib/usePriceFormat";
import styles from "./ProductDetails.module.scss";

export function ProductDetails({ product }: { product: Product }) {
  const t = useTranslations("catalog");
  const formatPrice = usePriceFormat();
  const stockLevel = getStockLevel(product.available);

  return (
    <article className={styles.product} data-stock={stockLevel}>
      <div className={styles.photo}>
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          sizes="(min-width: 768px) 560px, 100vw"
        />
      </div>
      <div className={styles.info}>
        <p className={styles.category}>{t(`categories.${product.category}`)}</p>
        <h1 className={styles.name}>{product.name}</h1>
        <p className={styles.price}>{formatPrice(product.price)}</p>
        <p role="status" className={styles.stock}>
          {t(`stock.${stockLevel}`, { count: product.available })}
        </p>
        <AddToCartButton product={product} />
      </div>
    </article>
  );
}
