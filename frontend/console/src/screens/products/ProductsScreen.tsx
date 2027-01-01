"use client";

import { Button } from "@eshop/shared/frontend";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { QueryError } from "@/components/QueryError/QueryError";
import { productsQueryOptions } from "@/entities/product/product.queries";
import { CreateProductForm } from "@/features/product-management/components/CreateProductForm/CreateProductForm";
import type { SentProduct } from "@/features/product-management/model/useCreateProduct";
import { ProductsTable } from "@/screens/products/components/ProductsTable/ProductsTable";
import styles from "./ProductsScreen.module.scss";

export function ProductsScreen() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [sent, setSent] = useState<SentProduct | null>(null);
  const {
    data: products,
    error,
    isFetching,
    refetch,
  } = useQuery(productsQueryOptions);
  const isSaved = products?.some(({ id }) => id === sent?.id);

  return (
    <>
      <div className={styles.heading}>
        <h1>Товари</h1>
        {!isFormOpen && (
          <Button onClick={() => setIsFormOpen(true)}>Додати товар</Button>
        )}
      </div>
      {isFormOpen && (
        <CreateProductForm
          onSent={(product) => {
            setSent(product);
            setIsFormOpen(false);
          }}
          onClose={() => setIsFormOpen(false)}
        />
      )}
      <p role="status" className={styles.status} data-saved={isSaved}>
        {sent &&
          (isSaved
            ? `Товар «${sent.name}» додано. Покупці вже бачать його в магазині.`
            : `Товар «${sent.name}» надіслано на склад, чекаємо на підтвердження…`)}
      </p>
      {error && (
        <QueryError error={error} isRetrying={isFetching} onRetry={refetch} />
      )}
      {!products && !error && <p>Завантаження…</p>}
      {products?.length === 0 && <p>Товарів ще немає. Додайте перший.</p>}
      {products && products.length > 0 && <ProductsTable products={products} />}
    </>
  );
}
