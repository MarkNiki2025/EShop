import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/PagePlaceholder/PagePlaceholder";

export const metadata: Metadata = { title: "Замовлення" };

export default function Page() {
  return (
    <PagePlaceholder
      title="Замовлення"
      description="Тут буде список замовлень і шлях кожного через сервіси."
    />
  );
}
