import type { ManagedProduct } from "@eshop/shared/contracts";
import { ProductImage } from "@/entities/product/components/ProductImage/ProductImage";
import { CATEGORY_NAMES } from "@/entities/product/product-names";
import { ChangeStockForm } from "@/features/product-management/components/ChangeStockForm/ChangeStockForm";
import { formatPrice } from "@/shared/lib/format-price";
import styles from "./ProductsTable.module.scss";

const CHANGE_STATUS_NAMES = {
  pending: "виконується…",
  applied: "виконано",
  rejected: "відхилено, на складі вже менше",
};

export function ProductsTable({ products }: { products: ManagedProduct[] }) {
  return (
    <div className={styles.viewport}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Товар</th>
            <th scope="col">Категорія</th>
            <th scope="col" className={styles.number}>
              Ціна
            </th>
            <th scope="col" className={styles.number}>
              Можна продати
            </th>
            <th scope="col">Змінити кількість</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <th scope="row">
                <div className={styles.product}>
                  <ProductImage path={product.imageUrl} alt="" />
                  <span>{product.name}</span>
                </div>
              </th>
              <td className={styles.category}>
                {CATEGORY_NAMES[product.category]}
              </td>
              <td className={styles.number}>{formatPrice(product.price)}</td>
              <td className={styles.number}>{product.available}</td>
              <td>
                <ChangeStockForm product={product} />
                <p
                  role="status"
                  className={styles.change}
                  data-status={product.lastStockChange?.status}
                >
                  {describeChange(product.lastStockChange)}
                </p>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function describeChange(
  lastChange: ManagedProduct["lastStockChange"],
): string | null {
  if (!lastChange) {
    return null;
  }
  const { change, status } = lastChange;
  const amount = change > 0 ? `+${change}` : `−${Math.abs(change)}`;
  return `${amount}: ${CHANGE_STATUS_NAMES[status]}`;
}
