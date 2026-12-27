export interface CanonicalSkill {
  label: string;
  aliases: string[];
  learningHint: string;
}

/**
 * Shared customer service skills taxonomy used strictly for normalization
 * and deterministic code-based job matching. AI may only return skills that
 * appear directly in the candidate's CV or practical task response.
 */
export const CUSTOMER_SERVICE_SKILLS: CanonicalSkill[] = [
  {
    label: 'التواصل الواضح',
    aliases: ['التواصل', 'مهارات التواصل', 'تواصل واضح', 'communication', 'clear communication', 'verbal communication', 'written communication', 'التواصل الفعال', 'تواصل كتابي', 'تواصل شفهي'],
    learningHint: 'درّب نفسك على تلخيص حل المشكلة في 3 جمل قصيرة وواضحة بدون مصطلحات معقدة.',
  },
  {
    label: 'التعاطف مع العملاء',
    aliases: ['التعاطف', 'empathy', 'customer empathy', 'فهم مشاعر العميل', 'الاستماع الفعال', 'active listening', 'الصبر مع العملاء', 'الذكاء العاطفي'],
    learningHint: 'ابدأ كل رد باعتراف هادئ بمشاعر العميل قبل عرض الخطوات العملية.',
  },
  {
    label: 'حل المشكلات',
    aliases: ['problem solving', 'معالجة المشكلات', 'حل الشكاوى', 'troubleshooting', 'complaint handling', 'التفكير التحليلي'],
    learningHint: 'اقترح خطوتين محددتين بمدة زمنية واضحة مع بديل لو لم يناسب الحل الأول.',
  },
  {
    label: 'تهدئة العملاء الغاضبين',
    aliases: ['de-escalation', 'التعامل مع العملاء الغاضبين', 'امتصاص الغضب', 'إدارة الغضب', 'handling angry customers', 'إدارة المواقف الصعبة', 'حل النزاعات', 'conflict resolution'],
    learningHint: 'حافظ على نبرة هادئة، تجنّب إلقاء اللوم على العميل أو الأقسام الأخرى، وركّز على الخطوة القادمة.',
  },
  {
    label: 'أنظمة إدارة العملاء CRM',
    aliases: ['crm', 'zendesk', 'freshdesk', 'salesforce', 'hubspot', 'نظام التذاكر', 'إدارة التذاكر', 'ticketing system', 'ticketing', 'زيندسك', 'فريش ديسك', 'سي ار ام'],
    learningHint: 'تعلّم أساسيات تسجيل التذاكر وتصنيف الأولويات على Zendesk أو Freshdesk (نسخة مجانية يومين تكفي).',
  },
  {
    label: 'الكتابة السريعة والدقيقة',
    aliases: ['typing', 'fast typing', 'سرعة الكتابة', 'الكتابة على الكيبورد', 'دقة الكتابة', 'touch typing', 'كتابة سريعة'],
    learningHint: 'خصّص 15 دقيقة يومياً على مواقع اختبار سرعة الكتابة بالعربية والإنجليزية للوصول إلى 40 كلمة/دقيقة.',
  },
  {
    label: 'اللغة الإنجليزية',
    aliases: ['english', 'انجليزي', 'إنجليزي', 'اللغة الانجليزية', 'english communication', 'b1 english', 'b2 english', 'c1 english', 'لغة إنجليزية'],
    learningHint: 'احفظ 30 جملة أساسية للترحيب والاعتذار ومتابعة الطلبات باللغة الإنجليزية المكتوبة.',
  },
  {
    label: 'إدارة الوقت وتعدد المهام',
    aliases: ['time management', 'multitasking', 'إدارة الوقت', 'تنظيم الوقت', 'تعدد المهام', 'تحت الضغط', 'العمل تحت الضغط', 'work under pressure'],
    learningHint: 'درّب نفسك على فرز الرسائل حسب الأولوية: عاجل (دفع/شحنة) ثم استفسارات عامة.',
  },
  {
    label: 'برنامج إكسل وجداول البيانات',
    aliases: ['excel', 'microsoft excel', 'google sheets', 'اكسل', 'إكسل', 'جداول البيانات', 'ms office', 'مايكروسوفت اوفيس', 'spreadsheets'],
    learningHint: 'أتقِن البحث والفرز ودوال COUNTIF وVLOOKUP لتتبع شكاوى وطلبات العملاء بسهولة.',
  },
  {
    label: 'دعم الدردشة والسوشيال ميديا',
    aliases: ['chat support', 'live chat', 'social media support', 'دعم الشات', 'خدمة عملاء سوشيال ميديا', 'الرد على الرسائل', 'إدارة الصفحات', 'whatsapp business', 'واتساب بيزنس'],
    learningHint: 'تدرّب على الرد المتعدد السريع عبر الشات مع الحفاظ على دقة كل معلومة ونبرة ودودة.',
  },
  {
    label: 'خدمة العملاء الهاتفية',
    aliases: ['call center', 'phone support', 'كول سنتر', 'الدعم الهاتفي', 'استقبال المكالمات', 'voice support', 'telesales', 'مكالمات العملاء'],
    learningHint: 'تدرّب على وضوح الصوت، ابتسامة النبرة، وإعادة تأكيد رقم الطلب واسم العميل.',
  },
  {
    label: 'إقناع العملاء والبيع المساعد',
    aliases: ['upselling', 'cross-selling', 'sales', 'مبيعات', 'المبيعات', 'إقناع العملاء', 'الإقناع', 'retention', 'الاحتفاظ بالعملاء', 'negotiation', 'التفاوض'],
    learningHint: 'اقترح بدائل مناسبة فقط بعد حل مشكلة العميل الأساسية ليبقى واثقاً بك.',
  },
  {
    label: 'العمل الجماعي والمتابعة',
    aliases: ['teamwork', 'follow-up', 'العمل الجماعي', 'المتابعة', 'روح الفريق', 'التعاون', 'follow up', 'التنسيق بين الأقسام'],
    learningHint: 'وثّق ملاحظات واضحة عند تحويل أي شكوى للفريق الفني حتى لا يعيد العميل الشرح.',
  },
];

export const CANONICAL_SKILL_LABELS = CUSTOMER_SERVICE_SKILLS.map((s) => s.label);
