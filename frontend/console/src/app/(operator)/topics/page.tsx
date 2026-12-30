import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/PagePlaceholder/PagePlaceholder";

export const metadata: Metadata = { title: "Топіки" };

export default function Page() {
  return (
    <PagePlaceholder
      title="Топіки"
      description="Тут будуть топіки, партиції та відставання груп."
    />
  );
}
