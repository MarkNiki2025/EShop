import type { Product } from "@eshop/shared/contracts";
import { useTranslations } from "next-intl";
import { ProductImage } from "@/components/ProductImage/ProductImage";
import { getStockLevel } from "@/entities/product/product.stock";
import { AddToCartButton } from "@/features/cart/components/AddToCartButton/AddToCartButton";
import { Link } from "@/i18n/navigation";
import { usePriceFormat } from "@/shared/lib/usePriceFormat";
import styles from "./ProductCard.module.scss";

type ProductCardProps = { product: Product; nameTag: "h2" | "h3" };

export function ProductCard({ product, nameTag: Name }: ProductCardProps) {
  const t = useTranslations("catalog.stock");
  const formatPrice = usePriceFormat();
  const stockLevel = getStockLevel(product.available);

  return (
    <li className={styles.card} data-stock={stockLevel}>
      <div className={styles.photo}>
        <ProductImage
          src={product.imageUrl}
          alt=""
          sizes="(min-width: 768px) 280px, 50vw"
        />
      </div>
      <div className={styles.info}>
        <Name className={styles.name}>
          <Link href={`/products/${product.id}`} className={styles.link}>
            {product.name}
          </Link>
        </Name>
        <p className={styles.price}>{formatPrice(product.price)}</p>
        <p className={styles.stock}>
          {t(stockLevel, { count: product.available })}
        </p>
        <AddToCartButton product={product} />
      </div>
    </li>
  );
}
