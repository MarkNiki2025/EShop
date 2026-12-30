import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/PagePlaceholder/PagePlaceholder";

export const metadata: Metadata = { title: "Зламані повідомлення" };

export default function Page() {
  return (
    <PagePlaceholder
      title="Зламані повідомлення"
      description="Тут будуть повідомлення, які не вдалося обробити."
    />
  );
}
