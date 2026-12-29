import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "@/i18n/routing";

export default getRequestConfig(async () => {
  const locale = await rootLocale();
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const [common, catalog, cart, errors] = await Promise.all([
    import(`@/i18n/messages/${locale}/common.json`),
    import(`@/i18n/messages/${locale}/catalog.json`),
    import(`@/i18n/messages/${locale}/cart.json`),
    import(`@/i18n/messages/${locale}/errors.json`),
  ]);

  return {
    locale,
    messages: {
      common: common.default,
      catalog: catalog.default,
      cart: cart.default,
      errors: errors.default,
    },
  };
});
