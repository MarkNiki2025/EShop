import type { routing } from "@/i18n/routing";
import type auth from "./i18n/messages/uk/auth.json";
import type cart from "./i18n/messages/uk/cart.json";
import type catalog from "./i18n/messages/uk/catalog.json";
import type checkout from "./i18n/messages/uk/checkout.json";
import type common from "./i18n/messages/uk/common.json";
import type customer from "./i18n/messages/uk/customer.json";
import type errors from "./i18n/messages/uk/errors.json";
import type order from "./i18n/messages/uk/order.json";

declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: {
      common: typeof common;
      auth: typeof auth;
      customer: typeof customer;
      catalog: typeof catalog;
      cart: typeof cart;
      checkout: typeof checkout;
      order: typeof order;
      errors: typeof errors;
    };
  }
}
