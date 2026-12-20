import { LayoutDashboard, ClipboardList, ShoppingCart, Wallet, CreditCard, HandCoins, CalendarDays, ChartNoAxesCombined, Settings, type LucideIcon } from 'lucide-react';
import type { MessageKey } from './i18n';
type NavGroup = 'needsGroup' | 'financeGroup' | 'planningGroup' | 'systemGroup';
type NavRoute = {path:string;label:MessageKey;icon:LucideIcon;group:NavGroup|null};
export const routes: readonly NavRoute[] = [
 {path:'/',label:'overview',icon:LayoutDashboard,group:null},
 {path:'/requests',label:'requests',icon:ClipboardList,group:'needsGroup'},
 {path:'/shopping',label:'shopping',icon:ShoppingCart,group:'needsGroup'},
 {path:'/finances',label:'finances',icon:Wallet,group:'financeGroup'},
 {path:'/installments',label:'installments',icon:CreditCard,group:'financeGroup'},
 {path:'/gam-eyat',label:'gamEyat',icon:HandCoins,group:'financeGroup'},
 {path:'/calendar',label:'calendar',icon:CalendarDays,group:'planningGroup'},
 {path:'/reports',label:'reports',icon:ChartNoAxesCombined,group:'planningGroup'},
 {path:'/settings',label:'settings',icon:Settings,group:'systemGroup'}
];
export const navGroups = [null,'needsGroup','financeGroup','planningGroup','systemGroup'] as const;
