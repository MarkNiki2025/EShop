import { defineRouting } from "next-intl/routing";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export const routing = defineRouting({
  locales: ["uk", "en"],
  defaultLocale: "uk",
  localePrefix: "as-needed",
  localeCookie: { maxAge: ONE_YEAR_SECONDS },
});
