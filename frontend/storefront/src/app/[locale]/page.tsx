import { Suspense } from "react";
import { CatalogScreen } from "@/screens/catalog/CatalogScreen";

export default function Page() {
  return (
    <Suspense>
      <CatalogScreen />
    </Suspense>
  );
}
