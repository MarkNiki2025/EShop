import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/PagePlaceholder/PagePlaceholder";

export const metadata: Metadata = { title: "Хаос" };

export default function Page() {
  return (
    <PagePlaceholder
      title="Хаос"
      description="Тут будуть навмисні поломки й запуск сценарію."
    />
  );
}
