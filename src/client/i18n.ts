export const messages = {
 en: { overview:'Overview', requests:'Requests', shopping:'Shopping', finances:'Finances', installments:'Installments', gamEyat:"Gam’eyat", calendar:'Calendar', reports:'Reports', settings:'Settings', workspace:'Household workspace', welcome:'Your household, simplified.', description:'Manage household needs and finances in one place.', pending:'Coming soon', empty:'This module is not implemented yet.', activity:'No activity yet', activityDescription:'Household activity will appear here when features are available.', navigation:'Main navigation', skip:'Skip to content', language:'Language', menu:'Menu', close:'Close menu', foundation:'Application foundation', balance:'Available balance', expenses:'Monthly expenses', payments:'Upcoming payments', notFound:'Page not found', home:'Return to overview' },
 ar: { overview:'نظرة عامة', requests:'الطلبات', shopping:'المشتريات', finances:'الماليات', installments:'الأقساط', gamEyat:'الجمعيات', calendar:'التقويم', reports:'التقارير', settings:'الإعدادات', workspace:'مساحة البيت', welcome:'كل أمور بيتك ببساطة', description:'إدارة احتياجات البيت والماليات في مكان واحد.', pending:'قريبًا', empty:'هذه الوحدة لم تُنفذ بعد.', activity:'لا يوجد نشاط بعد', activityDescription:'سيظهر نشاط البيت هنا عند توفر الخصائص.', navigation:'القائمة الرئيسية', skip:'انتقل إلى المحتوى', language:'اللغة', menu:'القائمة', close:'إغلاق القائمة', foundation:'أساس التطبيق', balance:'الرصيد المتاح', expenses:'مصروفات الشهر', payments:'الدفعات القادمة', notFound:'الصفحة غير موجودة', home:'العودة إلى النظرة العامة' }
} as const;
export type Locale = keyof typeof messages;
export type MessageKey = keyof typeof messages.en;
export function initialLocale(): Locale {
 try { const value = localStorage.getItem('baytna.locale'); if (value === 'ar' || value === 'en') return value; } catch {}
 return 'ar';
}
