"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { productsQueryOptions } from "@/entities/product/product.queries";
import { getErrorCode } from "@/shared/api/error-code";
import styles from "./HomeScreen.module.scss";

export function HomeScreen() {
  const t = useTranslations();
  const { data: products, error, isPending } = useQuery(productsQueryOptions);

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t("catalog.title")}</h1>
      {isPending && <p>{t("common.loading")}</p>}
      {error && <p role="alert">{t(`errors.${getErrorCode(error)}`)}</p>}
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
