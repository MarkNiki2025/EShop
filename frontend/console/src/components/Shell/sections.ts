import {
  Activity,
  Boxes,
  type LucideIcon,
  MailWarning,
  Package,
  Rows3,
  Zap,
} from "lucide-react";

type Section = { path: string; label: string; icon: LucideIcon };

export const SECTIONS: Section[] = [
  { path: "/events", label: "Події", icon: Activity },
  { path: "/orders", label: "Замовлення", icon: Package },
  { path: "/products", label: "Товари", icon: Boxes },
  { path: "/topics", label: "Топіки", icon: Rows3 },
  { path: "/dead-letters", label: "Зламані повідомлення", icon: MailWarning },
  { path: "/chaos", label: "Хаос", icon: Zap },
];
