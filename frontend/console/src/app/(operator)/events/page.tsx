import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/PagePlaceholder/PagePlaceholder";

export const metadata: Metadata = { title: "Події" };

export default function Page() {
  return (
    <PagePlaceholder
      title="Події"
      description="Тут буде живий потік подій із Kafka."
    />
  );
}
