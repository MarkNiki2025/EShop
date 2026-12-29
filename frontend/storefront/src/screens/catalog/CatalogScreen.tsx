"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button/Button";
import { productsQueryOptions } from "@/entities/product/product.queries";
import { CatalogSkeleton } from "@/screens/catalog/components/CatalogSkeleton/CatalogSkeleton";
import { ProductCard } from "@/screens/catalog/components/ProductCard/ProductCard";
import { getErrorCode } from "@/shared/api/error-code";
import styles from "./CatalogScreen.module.scss";

export function CatalogScreen() {
  const t = useTranslations();
  const {
    data: products,
    error,
    isPending,
    isFetching,
    refetch,
  } = useQuery(productsQueryOptions);

  return (
    <main className={styles.page}>
      <h1>{t("catalog.title")}</h1>

      {error && (
        <div role="alert" className={styles.error}>
          <p>{t(`errors.${getErrorCode(error)}`)}</p>
          <Button disabled={isFetching} onClick={() => refetch()}>
            {t("common.retry")}
          </Button>
        </div>
      )}

      {products?.length === 0 && <p>{t("catalog.empty")}</p>}

      <ul className={styles.grid} aria-busy={isPending}>
        {isPending && <CatalogSkeleton />}
        {products?.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </ul>
    </main>
  );
}
