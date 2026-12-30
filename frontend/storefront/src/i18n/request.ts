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

  const [common, auth, customer, catalog, cart, checkout, order, errors] =
    await Promise.all([
      import(`@/i18n/messages/${locale}/common.json`),
      import(`@/i18n/messages/${locale}/auth.json`),
      import(`@/i18n/messages/${locale}/customer.json`),
      import(`@/i18n/messages/${locale}/catalog.json`),
      import(`@/i18n/messages/${locale}/cart.json`),
      import(`@/i18n/messages/${locale}/checkout.json`),
      import(`@/i18n/messages/${locale}/order.json`),
      import(`@/i18n/messages/${locale}/errors.json`),
    ]);

  return {
    locale,
    timeZone: "Europe/Kyiv",
    messages: {
      common: common.default,
      auth: auth.default,
      customer: customer.default,
      catalog: catalog.default,
      cart: cart.default,
      checkout: checkout.default,
      order: order.default,
      errors: errors.default,
    },
  };
});
