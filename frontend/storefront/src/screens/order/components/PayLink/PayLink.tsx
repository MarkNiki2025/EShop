import { useTranslations } from "next-intl";
import styles from "./PayLink.module.scss";

export function PayLink({ url }: { url: string }) {
  const t = useTranslations("order");

  return (
    <a href={url} className={styles.link}>
      {t("pay")}
    </a>
  );
}
