import type { Metadata } from "next";
import { Onest } from "next/font/google";
import type { ReactNode } from "react";
import { Providers } from "@/app/Providers";
import "@/styles/globals.scss";

const mainFont = Onest({
  subsets: ["latin", "cyrillic"],
  variable: "--font-main",
});

export const metadata: Metadata = {
  title: { default: "EShop консоль", template: "%s | EShop консоль" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uk" className={mainFont.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
