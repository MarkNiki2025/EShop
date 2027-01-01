"use client";

import { Button } from "@eshop/shared/frontend";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { QueryError } from "@/components/QueryError/QueryError";
import { productsQueryOptions } from "@/entities/product/product.queries";
import { CatalogFilters } from "@/features/catalog-filters/components/CatalogFilters/CatalogFilters";
import {
  findUsedCategories,
  selectProducts,
} from "@/features/catalog-filters/model/select-products";
import { useCatalogFilters } from "@/features/catalog-filters/model/useCatalogFilters";
import { CatalogSkeleton } from "@/screens/catalog/components/CatalogSkeleton/CatalogSkeleton";
import { ProductCard } from "@/screens/catalog/components/ProductCard/ProductCard";
import styles from "./CatalogScreen.module.scss";

export function CatalogScreen() {
  const t = useTranslations();
  const { filters, changeFilters, resetFilters } = useCatalogFilters();
  const {
    data: products = [],
    error,
    isPending,
    isSuccess,
    isFetching,
    refetch,
  } = useQuery(productsQueryOptions);
  const found = selectProducts(products, {
    filters,
    getCategoryName: (category) => t(`catalog.categories.${category}`),
  });

  return (
    <main className={styles.page}>
      <h1>{t("catalog.title")}</h1>

      <CatalogFilters
        values={filters}
        usedCategories={findUsedCategories(products)}
        onChange={changeFilters}
      />

      {error && (
        <QueryError error={error} isRetrying={isFetching} onRetry={refetch} />
      )}

      <p role="status" className={styles.count}>
        {isSuccess && t("catalog.found", { count: found.length })}
      </p>

      {isSuccess && found.length === 0 && (
        <div className={styles.empty}>
          {products.length === 0 ? (
            <p>{t("catalog.empty")}</p>
          ) : (
            <>
              <p>{t("catalog.nothingFound")}</p>
              <Button variant="soft" onClick={resetFilters}>
                {t("catalog.filters.reset")}
              </Button>
            </>
          )}
        </div>
      )}

      <ul className={styles.grid} aria-busy={isPending}>
        {isPending && <CatalogSkeleton />}
        {found.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </ul>
    </main>
  );
}
