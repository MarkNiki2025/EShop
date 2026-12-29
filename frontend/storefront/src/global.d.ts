import type { routing } from "@/i18n/routing";
import type cart from "./i18n/messages/uk/cart.json";
import type catalog from "./i18n/messages/uk/catalog.json";
import type common from "./i18n/messages/uk/common.json";
import type errors from "./i18n/messages/uk/errors.json";

declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: {
      common: typeof common;
      catalog: typeof catalog;
      cart: typeof cart;
      errors: typeof errors;
    };
  }
}
