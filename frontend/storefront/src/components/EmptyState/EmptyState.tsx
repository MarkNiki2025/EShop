import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import styles from "./EmptyState.module.scss";

export function EmptyState({ text }: { text: string }) {
  const t = useTranslations("common");

  return (
    <div className={styles.empty}>
      <p className={styles.text}>{text}</p>
      <Link href="/" className={styles.link}>
        {t("toCatalog")}
      </Link>
    </div>
  );
}
