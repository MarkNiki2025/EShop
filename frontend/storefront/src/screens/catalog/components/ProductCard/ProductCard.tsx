import type { Product } from "@eshop/shared/contracts";
import { useTranslations } from "next-intl";
import { getStockLevel } from "@/entities/product/product.stock";
import { AddToCartButton } from "@/features/cart/components/AddToCartButton/AddToCartButton";
import { ProductImage } from "@/screens/catalog/components/ProductImage/ProductImage";
import { usePriceFormat } from "@/shared/lib/usePriceFormat";
import styles from "./ProductCard.module.scss";

export function ProductCard({ product }: { product: Product }) {
  const t = useTranslations("catalog.stock");
  const formatPrice = usePriceFormat();
  const stockLevel = getStockLevel(product.available);

  return (
    <li className={styles.card} data-stock={stockLevel}>
      <ProductImage src={product.imageUrl} alt={product.name} />
      <h2 className={styles.name}>{product.name}</h2>
      <p className={styles.price}>{formatPrice(product.price)}</p>
      <p className={styles.stock}>
        {t(stockLevel, { count: product.available })}
      </p>
      <AddToCartButton product={product} />
    </li>
  );
}
