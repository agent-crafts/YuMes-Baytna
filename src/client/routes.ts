import type { MessageKey } from './i18n';
export const routes = [
 {path:'/',label:'overview'}, {path:'/requests',label:'requests'}, {path:'/shopping',label:'shopping'}, {path:'/finances',label:'finances'}, {path:'/installments',label:'installments'}, {path:'/gam-eyat',label:'gamEyat'}, {path:'/calendar',label:'calendar'}, {path:'/reports',label:'reports'}, {path:'/settings',label:'settings'}
] as const satisfies readonly {path:string;label:MessageKey}[];
