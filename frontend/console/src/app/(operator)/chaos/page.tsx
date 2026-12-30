import type { Metadata } from "next";
import { ChaosScreen } from "@/screens/chaos/ChaosScreen";

export const metadata: Metadata = { title: "Хаос" };

export default function Page() {
  return <ChaosScreen />;
}
