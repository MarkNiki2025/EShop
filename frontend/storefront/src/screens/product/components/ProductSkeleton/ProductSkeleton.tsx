import { useTranslations } from "next-intl";
import styles from "./ProductSkeleton.module.scss";

export function ProductSkeleton() {
  const t = useTranslations("common");

  return (
    <div role="status" className={styles.skeleton}>
      <span className={styles.label}>{t("loading")}</span>
    </div>
  );
}
