import type { Metadata } from "next";
import type { ReactNode } from "react";
<<<<<<< HEAD
import "../styles/globals.scss";
=======
import "@/styles/globals.scss";
>>>>>>> feat/frontend-scaffold

export const metadata: Metadata = {
  title: "EShop",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
