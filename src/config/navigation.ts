import type { LucideIcon } from "lucide-react";
import {
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  MessageSquareWarning,
  ReceiptText,
  Siren,
  Sparkles,
} from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  description?: string;
}

/**
 * Central navigation registry.
 * Add new admin modules here and create a matching route under /dashboard/<id>.
 */
export const ADMIN_NAV_ITEMS: NavItem[] = [
  {
    id: "overview",
    label: "Overview",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    id: "events",
    label: "Events",
    href: "/dashboard/events",
    icon: CalendarDays,
  },
  {
    id: "surveys",
    label: "Surveys",
    href: "/dashboard/surveys",
    icon: ClipboardList,
  },
  {
    id: "complaints",
    label: "Complaints",
    href: "/dashboard/complaints",
    icon: MessageSquareWarning,
  },
  {
    id: "fines",
    label: "Fines",
    href: "/dashboard/fines",
    icon: ReceiptText,
  },
  {
    id: "air-raid",
    label: "Air Raid",
    href: "/dashboard/air-raid",
    icon: Siren,
  },
  {
    id: "ai",
    label: "AI",
    href: "/dashboard/ai",
    icon: Sparkles,
  },
];
