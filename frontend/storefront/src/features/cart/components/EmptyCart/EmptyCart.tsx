import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export function EmptyCart() {
  const t = useTranslations("cart");

  return (
    <p>
      {t("empty")} <Link href="/">{t("toCatalog")}</Link>
    </p>
  );
}
