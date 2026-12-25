import {
  LayoutDashboard,
  ClipboardList,
  Tags,
  ShoppingCart,
  Wallet,
  CreditCard,
  HandCoins,
  CalendarDays,
  ChartNoAxesCombined,
  Settings,
  House,
  type LucideIcon,
} from "lucide-react";
import type { MessageKey } from "./i18n";
type NavGroup = "needsGroup" | "financeGroup" | "planningGroup" | "systemGroup";
type NavRoute = {
  path: string;
  label: MessageKey;
  icon: LucideIcon;
  group: NavGroup | null;
};
export const routes: readonly NavRoute[] = [
  { path: "/", label: "overview", icon: LayoutDashboard, group: null },
  {
    path: "/requests",
    label: "requests",
    icon: ClipboardList,
    group: "needsGroup",
  },
  { path: "/request-catalog", label: "requestCatalog", icon: Tags, group: "needsGroup" },
  {
    path: "/shopping",
    label: "shopping",
    icon: ShoppingCart,
    group: "needsGroup",
  },
  { path: "/finances", label: "finances", icon: Wallet, group: "financeGroup" },
  {
    path: "/installments",
    label: "installments",
    icon: CreditCard,
    group: "financeGroup",
  },
  {
    path: "/gam-eyat",
    label: "gamEyat",
    icon: HandCoins,
    group: "financeGroup",
  },
  {
    path: "/calendar",
    label: "calendar",
    icon: CalendarDays,
    group: "planningGroup",
  },
  {
    path: "/reports",
    label: "reports",
    icon: ChartNoAxesCombined,
    group: "planningGroup",
  },
  { path: "/family", label: "myFamilies", icon: House, group: "systemGroup" },
  {
    path: "/settings",
    label: "settings",
    icon: Settings,
    group: "systemGroup",
  },
];
export const navGroups = [
  null,
  "needsGroup",
  "financeGroup",
  "planningGroup",
  "systemGroup",
] as const;

export const mobileTabs = ["/", "/requests", "/finances", "/calendar"].map(
  (path) => routes.find((route) => route.path === path)!,
);
export const quickActions = [
  { label: "newRequest", path: "/requests" },
  { label: "newExpense", path: "/finances" },
  { label: "newIncome", path: "/finances" },
  { label: "newInstallment", path: "/installments" },
  { label: "newGamEya", path: "/gam-eyat" },
  { label: "newCommitment", path: "/calendar" },
] as const satisfies readonly { label: MessageKey; path: string }[];
