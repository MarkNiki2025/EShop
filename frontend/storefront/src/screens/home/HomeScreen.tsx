"use client";

import { useQuery } from "@tanstack/react-query";
import { productsQueryOptions } from "@/entities/product/product.queries";
import { getErrorCode } from "@/shared/api/error-code";
import styles from "./HomeScreen.module.scss";

export function HomeScreen() {
  const { data: products, error, isPending } = useQuery(productsQueryOptions);

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>EShop storefront</h1>
      {isPending && <p>Loading...</p>}
      {error && <p role="alert">Error: {getErrorCode(error)}</p>}
      <ul>
        {products?.map(({ id, name, price, available }) => (
          <li key={id}>
            {name}: {price} ({available})
          </li>
        ))}
      </ul>
    </main>
  );
}
