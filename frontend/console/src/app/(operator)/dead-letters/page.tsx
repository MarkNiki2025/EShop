import type { Metadata } from "next";
import { DeadLettersScreen } from "@/screens/dead-letters/DeadLettersScreen";

export const metadata: Metadata = { title: "Зламані повідомлення" };

export default function Page() {
  return <DeadLettersScreen />;
}
