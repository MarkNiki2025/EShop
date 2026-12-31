import {
  Activity,
  type LucideIcon,
  MailWarning,
  Package,
  Rows3,
  Zap,
} from "lucide-react";
import { mocksEnabled } from "@/shared/mocks/start-mocks";

type Section = { path: string; label: string; icon: LucideIcon };

const SECTIONS_WITH_API: Section[] = [
  { path: "/events", label: "Події", icon: Activity },
  { path: "/orders", label: "Замовлення", icon: Package },
  { path: "/topics", label: "Топіки", icon: Rows3 },
];

const SECTIONS_ON_MOCKS: Section[] = [
  { path: "/dead-letters", label: "Зламані повідомлення", icon: MailWarning },
  { path: "/chaos", label: "Хаос", icon: Zap },
];

export const SECTIONS: Section[] = mocksEnabled
  ? [...SECTIONS_WITH_API, ...SECTIONS_ON_MOCKS]
  : SECTIONS_WITH_API;
