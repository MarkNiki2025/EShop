import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Providers } from "@/app/Providers";
import "@/styles/globals.scss";

export const metadata: Metadata = {
  title: "EShop",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
