import {
  LayoutDashboard,
  ClipboardList,
  LayoutGrid,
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
  subtitle: MessageKey;
  icon: LucideIcon;
  group: NavGroup | null;
};
export const routes: readonly NavRoute[] = [
  {
    path: "/",
    label: "overview",
    subtitle: "overviewSubtitle",
    icon: LayoutDashboard,
    group: null,
  },
  {
    path: "/requests",
    label: "requests",
    subtitle: "requestsSubtitle",
    icon: ClipboardList,
    group: "needsGroup",
  },
  {
    path: "/request-catalog",
    label: "requestCatalog",
    subtitle: "requestCatalogSubtitle",
    icon: LayoutGrid,
    group: "needsGroup",
  },
  {
    path: "/shopping",
    label: "shopping",
    subtitle: "shoppingSubtitle",
    icon: ShoppingCart,
    group: "needsGroup",
  },
  {
    path: "/finances",
    label: "finances",
    subtitle: "financesSubtitle",
    icon: Wallet,
    group: "financeGroup",
  },
  {
    path: "/installments",
    label: "installments",
    subtitle: "installmentsSubtitle",
    icon: CreditCard,
    group: "financeGroup",
  },
  {
    path: "/gam-eyat",
    label: "gamEyat",
    subtitle: "gamEyatSubtitle",
    icon: HandCoins,
    group: "financeGroup",
  },
  {
    path: "/calendar",
    label: "calendar",
    subtitle: "calendarSubtitle",
    icon: CalendarDays,
    group: "planningGroup",
  },
  {
    path: "/reports",
    label: "reports",
    subtitle: "reportsSubtitle",
    icon: ChartNoAxesCombined,
    group: "planningGroup",
  },
  {
    path: "/family",
    label: "myFamilies",
    subtitle: "myFamiliesSubtitle",
    icon: House,
    group: "systemGroup",
  },
  {
    path: "/settings",
    label: "settings",
    subtitle: "settingsSubtitle",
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
