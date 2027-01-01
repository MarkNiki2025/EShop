"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/EmptyState/EmptyState";
import { QueryError } from "@/components/QueryError/QueryError";
import { productsQueryOptions } from "@/entities/product/product.queries";
import { findSimilarProducts } from "@/entities/product/product.similar";
import { ProductCard } from "@/features/product-card/ProductCard";
import { Link } from "@/i18n/navigation";
import { ProductDetails } from "@/screens/product/components/ProductDetails/ProductDetails";
import { ProductSkeleton } from "@/screens/product/components/ProductSkeleton/ProductSkeleton";
import styles from "./ProductScreen.module.scss";

export function ProductScreen({ productId }: { productId: string }) {
  const t = useTranslations();
  const {
    data: products = [],
    error,
    isPending,
    isSuccess,
    isFetching,
    refetch,
  } = useQuery(productsQueryOptions);
  const product = products.find(({ id }) => id === productId);
  const similar = product ? findSimilarProducts(products, product) : [];

  return (
    <main className={styles.page}>
      {error && (
        <QueryError error={error} isRetrying={isFetching} onRetry={refetch} />
      )}
      {isPending && <ProductSkeleton />}
      {isSuccess && !product && <EmptyState text={t("catalog.notFound")} />}

      {product && (
        <>
          <Link href="/" className={styles.back}>
            {t("common.toCatalog")}
          </Link>
          <ProductDetails product={product} />
        </>
      )}

      {similar.length > 0 && (
        <section aria-labelledby="similar-products">
          <h2 id="similar-products">{t("catalog.similar")}</h2>
          <ul className={styles.similar}>
            {similar.map((similarProduct) => (
              <ProductCard
                key={similarProduct.id}
                product={similarProduct}
                nameTag="h3"
              />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
