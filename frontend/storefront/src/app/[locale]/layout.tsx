import type { Metadata } from "next";
import { Onest } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { Providers } from "@/app/Providers";
import { Header } from "@/components/Header/Header";
import { LiveUpdates } from "@/features/live-updates/components/LiveUpdates/LiveUpdates";
import { routing } from "@/i18n/routing";
import "@/styles/globals.scss";

const mainFont = Onest({
  subsets: ["latin", "cyrillic"],
  variable: "--font-main",
});

export const metadata: Metadata = {
  title: "EShop",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return (
    <html lang={locale} className={mainFont.variable} suppressHydrationWarning>
      <body>
        <NextIntlClientProvider>
          <Providers>
            <Header />
            <LiveUpdates />
            {children}
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
