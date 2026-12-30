import { useTranslations } from "next-intl";
import { ProductImage } from "@/components/ProductImage/ProductImage";
import { QuantityControl } from "@/features/cart/components/QuantityControl/QuantityControl";
import type { CartLineData } from "@/features/cart/model/cart.lines";
import { useCartStore } from "@/features/cart/model/cart.store";
import { usePriceFormat } from "@/shared/lib/usePriceFormat";
import styles from "./CartLine.module.scss";

export function CartLine({ line }: { line: CartLineData }) {
  const t = useTranslations("cart");
  const formatPrice = usePriceFormat();
  const remove = useCartStore((state) => state.remove);
  const { product, productId, quantity } = line;

  return (
    <li className={styles.line}>
      <div className={styles.photo}>
        <ProductImage src={product?.imageUrl ?? null} alt="" sizes="92px" />
      </div>
      <div className={styles.info}>
        <h2 className={styles.name}>{product?.name ?? t("productGone")}</h2>
        {product && (
          <p className={styles.price}>{formatPrice(product.price)}</p>
        )}
        {product && quantity > product.available && (
          <p className={styles.warning}>
            {t("notEnough", { count: product.available })}
          </p>
        )}
        <button
          type="button"
          className={styles.remove}
          onClick={() => remove(productId)}
        >
          {t("remove")}
        </button>
      </div>
      {product && (
        <>
          <QuantityControl
            productId={productId}
            quantity={quantity}
            available={product.available}
          />
          <p className={styles.sum}>{formatPrice(product.price * quantity)}</p>
        </>
      )}
    </li>
  );
}
