import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/EmptyState/EmptyState";

export function EmptyCart() {
  const t = useTranslations("cart");

  return <EmptyState text={t("empty")} />;
}
