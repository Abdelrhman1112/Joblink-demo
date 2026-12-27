import type { FirstGig } from '../types';

/**
 * Clearly labelled demo micro-tasks for the "First Gig" feature (MVP).
 * All payments take place outside the app directly between company and seeker.
 */
export const DEMO_GIGS: FirstGig[] = [
  {
    id: 'gig-01',
    title: 'تصنيف 30 تذكرة شكوى وتلخيص أبرز 3 أسباب للتأخير',
    companyName: 'مُعين للتجارة الإلكترونية',
    field: 'تجارة إلكترونية · خدمة عملاء',
    scope:
      'قراءة 30 شكوى تجريبية من ملف واحد، تصنيف كل شكوى (تأخير شحن / منتج تالف / استرداد)، وكتابة ملخص من صفحة واحدة بأكثر 3 أسباب تكراراً.',
    deadline: 'خلال 3 أيام',
    payEgp: 450,
    relatedSkills: ['حل المشكلات', 'برنامج إكسل وجداول البيانات'],
    status: 'open',
    isDemo: true,
  },
  {
    id: 'gig-02',
    title: 'كتابة 5 قوالب رد جاهزة لشكاوى الدفع المعلّق',
    companyName: 'نيل باي للمدفوعات الرقمية',
    field: 'تكنولوجيا مالية · دعم فني',
    scope:
      'إعداد 5 ردود جاهزة باللهجة المصرية المهذبة لحالات التحويل المعلّق، مع توضيح خطوات المتابعة والمدة الزمنية بدون وعود غير مسموحة.',
    deadline: 'خلال 4 أيام',
    payEgp: 600,
    relatedSkills: ['التواصل الواضح', 'التعاطف مع العملاء'],
    status: 'open',
    isDemo: true,
  },
  {
    id: 'gig-03',
    title: 'مراجعة 20 تعليق سوشيال ميديا واقتراح ردود هادئة',
    companyName: 'سفرة فريش للأغذية',
    field: 'أغذية وتوصيل · سوشيال ميديا',
    scope:
      'صياغة ردود قصيرة ومطمئنة لـ 20 تعليقاً عاماً لعملاء مستائين على فيسبوك وإنستجرام مع توجيه الحالات الحساسة للرسائل الخاصة.',
    deadline: 'خلال يومين',
    payEgp: 350,
    relatedSkills: ['تهدئة العملاء الغاضبين', 'دعم الدردشة والسوشيال ميديا'],
    status: 'open',
    isDemo: true,
  },
];
