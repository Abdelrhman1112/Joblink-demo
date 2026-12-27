import type { CandidateSkill, DemoJob, TaskEvaluationResult, TaskScenario } from '../types';

/**
 * All jobs below are clearly labelled demo data ("بيانات تجريبية") focused
 * exclusively on customer service roles in Egypt for the MVP phase.
 */
export const DEMO_JOBS: DemoJob[] = [
  {
    id: 'job-01',
    title: 'أخصائي خدمة عملاء (دردشة وإيميل)',
    companyName: 'مُعين للتجارة الإلكترونية',
    companyField: 'تجارة إلكترونية · شحن وتوصيل',
    district: 'مدينة نصر',
    city: 'القاهرة',
    workMode: 'حضوري',
    shiftType: 'دوام كامل · ٩ ص – ٥ م (إجازة الجمعة والسبت)',
    monthlySalaryEgp: 9500,
    estimatedRoundTripCostEgp: 55,
    estimatedRoundTripMinutes: 75,
    requiredSkills: [
      'التواصل الواضح',
      'التعاطف مع العملاء',
      'حل المشكلات',
      'دعم الدردشة والسوشيال ميديا',
      'أنظمة إدارة العملاء CRM',
    ],
    replyPromiseDays: 7,
    replyRatePercent: 94,
    realDaySummary:
      'تبدأ يومك بمراجعة تذاكر الطلبات المتأخرة، ثم ترد بالتوازي على محادثات الشات والبريد الإلكتروني وتنسق مع فريق الشحن لتأكيد مواعيد التسليم.',
    hardestParts: [
      'أيام العروض والتخفيضات يرتفع عدد المحادثات المتزامنة إلى 4 محادثات في نفس الوقت.',
      'بعض العملاء يطلبون استرجاعاً فورياً رغم أن شركة الشحن لم تُحدّث الحالة بعد.',
    ],
    isDemo: true,
  },
  {
    id: 'job-02',
    title: 'ممثل دعم فني وعملاء — تطبيق مدفوعات',
    companyName: 'نيل باي للمدفوعات الرقمية',
    companyField: 'تكنولوجيا مالية',
    district: 'القرية الذكية',
    city: 'الجيزة',
    workMode: 'هجين',
    shiftType: 'دوام كامل · ٣ أيام من المكتب ويومان من المنزل',
    monthlySalaryEgp: 12500,
    estimatedRoundTripCostEgp: 80,
    estimatedRoundTripMinutes: 100,
    requiredSkills: [
      'التواصل الواضح',
      'حل المشكلات',
      'تهدئة العملاء الغاضبين',
      'أنظمة إدارة العملاء CRM',
      'برنامج إكسل وجداول البيانات',
    ],
    replyPromiseDays: 7,
    replyRatePercent: 91,
    realDaySummary:
      'تستلم شكاوى التحويلات المعلقة وفشل الدفع، تتحقق من رقم العملية على اللوحة الداخلية، وتُبلّغ العميل بالوقت الحقيقي للاسترداد بهدوء.',
    hardestParts: [
      'الطريق إلى القرية الذكية مزدحم في أوقات الذروة الصباحية.',
      'شكاوى الأموال تتطلب دقة عالية جداً وعدم تقديم وعود قبل تأكيد القسم المالي.',
    ],
    isDemo: true,
  },
  {
    id: 'job-03',
    title: 'أخصائي خدمة عملاء سوشيال ميديا',
    companyName: 'سفرة فريش للأغذية',
    companyField: 'منتجات غذائية وتوصيل يومي',
    district: 'المعادي',
    city: 'القاهرة',
    workMode: 'عن بُعد',
    shiftType: 'دوام كامل · ١٢ ظ – ٨ م (شفت ثابت)',
    monthlySalaryEgp: 8800,
    estimatedRoundTripCostEgp: 0,
    estimatedRoundTripMinutes: 0,
    requiredSkills: [
      'التواصل الواضح',
      'التعاطف مع العملاء',
      'تهدئة العملاء الغاضبين',
      'دعم الدردشة والسوشيال ميديا',
      'الكتابة السريعة والدقيقة',
    ],
    replyPromiseDays: 7,
    replyRatePercent: 89,
    realDaySummary:
      'تتابع تعليقات ورسائل فيسبوك وإنستجرام وواتساب، وتعالج شكاوى جودة الطلبات أو التأخير بسرعة ونبرة دافئة تحافظ على ثقة العميل.',
    hardestParts: [
      'التعليقات العامة على السوشيال ميديا تظهر للجميع وتحتاج رداً سريعاً وحكيماً.',
      'العمل من المنزل يتطلب انضباطاً عالياً بالموعد واستقرار الإنترنت الشخصي.',
    ],
    isDemo: true,
  },
  {
    id: 'job-04',
    title: 'ممثل خدمة عملاء هاتفي (حسابات شركات)',
    companyName: 'مدار لخدمات الاتصالات',
    companyField: 'اتصالات وخدمات أعمال',
    district: 'التجمع الخامس',
    city: 'القاهرة الجديدة',
    workMode: 'حضوري',
    shiftType: 'دوام كامل · شفت صباحي أو مسائي متغير',
    monthlySalaryEgp: 11200,
    estimatedRoundTripCostEgp: 70,
    estimatedRoundTripMinutes: 90,
    requiredSkills: [
      'التواصل الواضح',
      'خدمة العملاء الهاتفية',
      'حل المشكلات',
      'إدارة الوقت وتعدد المهام',
      'أنظمة إدارة العملاء CRM',
    ],
    replyPromiseDays: 7,
    replyRatePercent: 84,
    realDaySummary:
      'تستقبل مكالمات أصحاب الشركات الصغيرة لتحديث الباقات، حل مشاكل الفواتير، ومتابعة طلبات الخطوط الجديدة مع توثيق كل مكالمة.',
    hardestParts: [
      'مستهدف يومي واضح لعدد المكالمات وجودة تقييم العميل بعد المكالمة.',
      'بعض أصحاب العمل يتواصلون وهم مستاؤون بسبب انقطاع الخدمة أثناء شغلهم.',
    ],
    isDemo: true,
  },
  {
    id: 'job-05',
    title: 'أخصائي خدمة عملاء ثنائي اللغة (عربي / إنجليزي)',
    companyName: 'ترافل بريدج للسياحة',
    companyField: 'حجوزات سفر وطيران',
    district: 'مصر الجديدة',
    city: 'القاهرة',
    workMode: 'هجين',
    shiftType: 'دوام كامل · يومان من المنزل أسبوعياً',
    monthlySalaryEgp: 14000,
    estimatedRoundTripCostEgp: 60,
    estimatedRoundTripMinutes: 65,
    requiredSkills: [
      'التواصل الواضح',
      'اللغة الإنجليزية',
      'التعاطف مع العملاء',
      'حل المشكلات',
      'أنظمة إدارة العملاء CRM',
    ],
    replyPromiseDays: 7,
    replyRatePercent: 96,
    realDaySummary:
      'تساعد المسافرين في تعديل مواعيد الطيران، استرجاع قيمة التذاكر، والرد على الاستفسارات بالعربية والإنجليزية عبر الإيميل والهاتف.',
    hardestParts: [
      'حالات تأخير أو إلغاء الرحلات المفاجئة تتطلب سرعة تصرف وهدوء تحت الضغط.',
      'يلزم التعامل باللغة الإنجليزية المكتوبة بطلاقة يومياً مع شركات الطيران.',
    ],
    isDemo: true,
  },
  {
    id: 'job-06',
    title: 'منسّق شكاوى وجودة خدمة عملاء',
    companyName: 'بيوتك للأجهزة المنزلية',
    companyField: 'تجزئة وأجهزة منزلية',
    district: 'الدقي',
    city: 'الجيزة',
    workMode: 'حضوري',
    shiftType: 'دوام كامل · ١٠ ص – ٦ م (إجازة الجمعة)',
    monthlySalaryEgp: 9000,
    estimatedRoundTripCostEgp: 40,
    estimatedRoundTripMinutes: 50,
    requiredSkills: [
      'تهدئة العملاء الغاضبين',
      'حل المشكلات',
      'التعاطف مع العملاء',
      'العمل الجماعي والمتابعة',
      'برنامج إكسل وجداول البيانات',
    ],
    replyPromiseDays: 7,
    replyRatePercent: 88,
    realDaySummary:
      'تتولى الشكاوى التي تم تصعيدها بعد أول تواصل، تتابع مع الفنيين ومراكز الصيانة حتى إغلاق الشكوى تماماً وتسجل الأسباب في ملف إكسل.',
    hardestParts: [
      'كل حالة تصلك تكون قد مرّت بتجربة غير مريحة مسبقاً مع العميل.',
      'التنسيق بين مواعيد الفنيين وتوقعات العميل يحتاج متابعة دقيقة يومية.',
    ],
    isDemo: true,
  },
  {
    id: 'job-07',
    title: 'ممثل خدمة عملاء ومتابعة تجديد الاشتراكات',
    companyName: 'أفق للتعليم الإلكتروني',
    companyField: 'منصة تعليمية وتدريب',
    district: 'سموحة',
    city: 'الإسكندرية',
    workMode: 'هجين',
    shiftType: 'دوام كامل · ١١ ص – ٧ م',
    monthlySalaryEgp: 8500,
    estimatedRoundTripCostEgp: 35,
    estimatedRoundTripMinutes: 45,
    requiredSkills: [
      'التواصل الواضح',
      'التعاطف مع العملاء',
      'إقناع العملاء والبيع المساعد',
      'دعم الدردشة والسوشيال ميديا',
      'العمل الجماعي والمتابعة',
    ],
    replyPromiseDays: 7,
    replyRatePercent: 93,
    realDaySummary:
      'ترشد الطلاب وأولياء الأمور لاختيار الكورسات المناسبة، تحل مشاكل الدخول للمنصة، وتتابع من قرب انتهاء اشتراكهم لمعرفة احتياجاتهم.',
    hardestParts: [
      'ذروة ضغط الرسائل في بداية كل فصل دراسي وأيام الامتحانات.',
      'الموازنة بين مساعدة العميل بصدق وتحقيق معدل تجديد شهري معقول.',
    ],
    isDemo: true,
  },
  {
    id: 'job-08',
    title: 'أخصائي خدمة عملاء (لوجستيات وتتبع شحنات)',
    companyName: 'سهم إكسبرس',
    companyField: 'شحن وتوصيل سريع',
    district: 'الشيخ زايد',
    city: 'الجيزة',
    workMode: 'حضوري',
    shiftType: 'دوام كامل · ٩ ص – ٥ م',
    monthlySalaryEgp: 9800,
    estimatedRoundTripCostEgp: 65,
    estimatedRoundTripMinutes: 85,
    requiredSkills: [
      'حل المشكلات',
      'تهدئة العملاء الغاضبين',
      'إدارة الوقت وتعدد المهام',
      'خدمة العملاء الهاتفية',
      'العمل الجماعي والمتابعة',
    ],
    replyPromiseDays: 7,
    replyRatePercent: 79,
    realDaySummary:
      'تتابع مسار الشحنات المتأخرة مع المناديب والمخازن، وتتواصل مع التجار والعملاء لتوضيح موعد الوصول الجديد وتقليل الإلغاءات.',
    hardestParts: [
      'كثرة المكالمات السريعة في ساعات التسليم بين ١٢ ظهراً و٤ عصراً.',
      'بعض التأخيرات تكون خارج إرادتك (زحام أو عنوان غير واضح) لكن العميل ينتظر حلاً فورياً.',
    ],
    isDemo: true,
  },
];

export const TASK_SCENARIOS: TaskScenario[] = [
  {
    id: 'delayed-refund',
    title: 'طلب متأخر وعميل يطلب استرداد المبلغ فوراً',
    channel: 'دردشة فورية (شات)',
    customerLabel: 'عميل غاضب — متجر إلكتروني',
    customerMessage:
      '«بقالى 9 أيام مستني الأوردر ومحدش بيرد عليا! كل ما أكلمكم تقولولي جاري المتابعة، ده مش شغل أبداً. أنا دفعت بالفيزا ومش عايز المنتج خلاص، رجعولي فلوسي حالاً النهاردة وإلا هعمل شكوى رسمية!»',
    contextNotes: [
      'حالة الطلب على النظام: متوقف في مخزن التوزيع منذ يومين بسبب عنوان ناقص.',
      'السياسة المتاحة: إمكانية إعادة التوصيل غداً مجاناً مع قسيمة 100 جنيه، أو إلغاء الطلب واسترداد المبلغ خلال 3–5 أيام عمل.',
    ],
    targetHint: 'اكتب ردّك كما لو كنت ستُرسله للعميل فعلاً (يفضل من 40 إلى 180 كلمة).',
  },
  {
    id: 'double-charge',
    title: 'خصم المبلغ مرتين من البطاقة البنكية',
    channel: 'بريد إلكتروني / تذكرة دعم',
    customerLabel: 'عميل قلق وغاضب — تطبيق دفع',
    customerMessage:
      '«إزاي التطبيق يخصم مني 1,850 جنيه مرتين لنفس الفاتورة؟! دي فلوس التزامات عندي آخر الشهر ومش مقبول إنكم تسحبوها بالغلط. عايز أعرف إمتى هترجع ومش عايز رد آلي!»',
    contextNotes: [
      'معاينة النظام: عملية واحدة ناجحة، وعملية ثانية معلّقة (Pending) لدى البنك.',
      'السياسة المتاحة: توثيق رقم العملية، رفع طلب عاجل للقسم المالي، ومتابعة العميل خلال 24 ساعة مع مدة استرداد بنكي معتادة 3–7 أيام عمل.',
    ],
    targetHint: 'وضح للعميل ما حدث ببساطة، اعترف بقلقه، وحدّد خطوة المتابعة والمدة الزمنية.',
  },
  {
    id: 'damaged-gift',
    title: 'وصول منتج تالف قبل مناسبة بساعات',
    channel: 'رسالة واتساب',
    customerLabel: 'عميل مستاء — متجر هدايا',
    customerMessage:
      '«الكرتونة وصلت مكسورة والهدية جواها اتخدشت! أنا طالبها عشان عيد ميلاد أختي النهاردة بالليل ومش هينفع أقدمها بالشكل ده. يعني إيه مفيش فحص قبل الشحن؟!»',
    contextNotes: [
      'المخزون الحالي: نفس المنتج متوفر في أقرب فرع على بُعد 25 دقيقة.',
      'السياسة المتاحة: إرسال مندوب استبدال سريع خلال 3 ساعات مجاناً بعد استلام صورة التلف، أو استرداد فوري للقيمة.',
    ],
    targetHint: 'قدّم اعتذاراً حقيقياً دون مبررات، ثم اعرض حلاً سريعاً ينقذ مناسبة العميل.',
  },
  {
    id: 'bilingual-flight-change',
    title: 'تعديل رحلة طيران عاجلة باللغة الإنجليزية (للوظيفة ثنائية اللغة)',
    channel: 'English Email · Bilingual Role',
    customerLabel: 'Urgent Traveler — Travel & Aviation Support',
    language: 'en',
    customerMessage:
      '"Hi, my connecting flight was just moved forward by 3 hours and my booking reference #TB-4821 won’t let me select the earlier leg online. I fly out of Cairo tonight at 11 PM—can you confirm if I can be rebooked without a penalty fee?"',
    contextNotes: [
      'حالة الحجز على النظام: التذكرة ضمن فئة Flex، ويُسمح بتعديل مجاني واحد لمرة واحدة قبل الإقلاع بـ 4 ساعات.',
      'السياسة المتاحة: إرسال تأكيد مبدئي برفع طلب إعادة الحجز لشركة الطيران والرد النهائي خلال ساعتين، دون وعد برقم مقعد محدد قبل التأكيد.',
    ],
    targetHint:
      'Write your reply in clear, polite English (40–160 words) acknowledging the urgency, stating the free Flex rebooking policy, and giving the 2-hour confirmation timeline.',
    rubricSummary:
      'معيار عادل للمهمة الإنجليزية: وضوح الصياغة الإنجليزية (30%)، التعاطف والهدوء (35%)، والالتزام بسياسة التعديل والمدة الزمنية (35%).',
  },
];

/**
 * Sample CV skills used only when a user explicitly clicks "جرّب بسيرة ذاتية تجريبية"
 * to test the full flow without uploading a PDF. Clearly labelled as demo.
 */
export const DEMO_CV_SKILLS: CandidateSkill[] = [
  {
    id: 'demo-skill-1',
    label: 'التواصل الواضح',
    source: 'cv',
    verified: false,
    evidence: '«مساعدة زوار المكتبة والإجابة على استفساراتهم بوضوح خلال فترة التدريب الصيفي»',
  },
  {
    id: 'demo-skill-2',
    label: 'التعاطف مع العملاء',
    source: 'cv',
    verified: false,
    evidence: '«متطوع في تنظيم فعاليات الطلاب واستقبال شكاوى واقتراحات الحضور بصبر وهدوء»',
  },
  {
    id: 'demo-skill-3',
    label: 'دعم الدردشة والسوشيال ميديا',
    source: 'cv',
    verified: false,
    evidence: '«إدارة رسائل صفحة جمعية طلابية على فيسبوك وإنستجرام والرد خلال اليوم نفسه»',
  },
  {
    id: 'demo-skill-4',
    label: 'الكتابة السريعة والدقيقة',
    source: 'cv',
    verified: false,
    evidence: '«إدخال وتنظيم بيانات أكثر من 300 مشارك بدقة وسرعة على الكمبيوتر»',
  },
  {
    id: 'demo-skill-5',
    label: 'العمل الجماعي والمتابعة',
    source: 'cv',
    verified: false,
    evidence: '«التنسيق مع 3 فرق مختلفة لتنفيذ جدول التسجيلات ومتابعة الحضور يومياً»',
  },
];

/**
 * Saved offline example used ONLY as a fallback when live AI evaluation fails.
 * Must be clearly labelled «مثال محفوظ وليس تقييماً حياً» and never added to a real Skills Passport.
 */
export function getSavedTaskExample(scenarioId: string): TaskEvaluationResult {
  const scenario = TASK_SCENARIOS.find((s) => s.id === scenarioId) ?? TASK_SCENARIOS[0];
  if (scenario.language === 'en') {
    return {
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      responseText:
        'Hello, I understand how stressful a sudden flight change before tonight’s departure is. Since your booking #TB-4821 is on a Flex fare, you are eligible for one free schedule change. I am submitting your rebooking request to the airline now and will send you the confirmed itinerary within 2 hours.',
      evaluatedAt: '2026-12-26T12:00:00.000Z',
      totalScore: 86,
      criteria: [
        {
          key: 'clarity',
          label: 'وضوح الصياغة الإنجليزية',
          weightPercent: 30,
          score: 85,
          reason: 'مثال توضيحي: لغة إنجليزية واضحة ومباشرة مع ذكر رقم الحجز والمدة الزمنية.',
          evidenceQuote: 'will send you the confirmed itinerary within 2 hours',
        },
        {
          key: 'empathy',
          label: 'التعاطف',
          weightPercent: 35,
          score: 88,
          reason: 'مثال توضيحي: يقدّر توتر المسافر قبل موعد السفر الليلة.',
          evidenceQuote: 'I understand how stressful a sudden flight change before tonight’s departure is',
        },
        {
          key: 'problemSolving',
          label: 'حل المشكلات',
          weightPercent: 35,
          score: 85,
          reason: 'مثال توضيحي: يوضح أهلية التعديل المجاني لفئة Flex دون وعود غير مؤكدة.',
          evidenceQuote: 'eligible for one free schedule change. I am submitting your rebooking request',
        },
      ],
      strengths: [
        'إنجليزية واضحة ومهذبة مناسبة لدعم السفر',
        'التزام دقيق بحدود سياسة Flex والمدة الزمنية',
      ],
      improvementTip: 'أضف إشارة لعدم تأكيد رقم مقعد محدد إلا بعد رد شركة الطيران.',
      demonstratedSkills: [
        {
          label: 'اللغة الإنجليزية',
          evidenceQuote: 'Since your booking #TB-4821 is on a Flex fare, you are eligible for one free schedule change.',
        },
      ],
      aiNotice: 'مثال محفوظ وليس تقييماً حياً — للعرض فقط ولا يُضاف إلى جواز المهارات الحقيقي.',
      isSavedExample: true,
    };
  }
  return {
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    responseText:
      'أهلاً بحضرتك يا فندم، أعتذر لك بصدق عن هذا التأخير وأتفهم انزعاجك تماماً. راجعت حالة الطلب الآن وسأتابع مع الفريق المختص فوراً لتنفيذ الحل المتاح حسب اختيارك خلال المدة المحددة، وسأؤكد لك الخطوة التالية هنا.',
    evaluatedAt: '2026-12-26T12:00:00.000Z',
    totalScore: 84,
    criteria: [
      {
        key: 'clarity',
        label: 'الوضوح',
        weightPercent: 30,
        score: 80,
        reason: 'مثال توضيحي: يذكر الخطوة التالية بوضوح دون مصطلحات معقدة.',
        evidenceQuote: 'راجعت حالة الطلب الآن وسأتابع مع الفريق المختص فوراً',
      },
      {
        key: 'empathy',
        label: 'التعاطف',
        weightPercent: 35,
        score: 88,
        reason: 'مثال توضيحي: يبدأ باعتراف هادئ بمشاعر العميل واحترام انزعاجه.',
        evidenceQuote: 'أعتذر لك بصدق عن هذا التأخير وأتفهم انزعاجك تماماً',
      },
      {
        key: 'problemSolving',
        label: 'حل المشكلات',
        weightPercent: 35,
        score: 84,
        reason: 'مثال توضيحي: يقدّم خيارات متوافقة مع السياسة دون وعود غير مسموحة.',
        evidenceQuote: 'لتنفيذ الحل المتاح حسب اختيارك خلال المدة المحددة',
      },
    ],
    strengths: [
      'نبرة مهذبة وغير دفاعية',
      'التزام واضح بمتابعة الحالة',
    ],
    improvementTip: 'اذكر المدة الزمنية الدقيقة بالأيام أو الساعات (مثلاً: خلال 3–5 أيام عمل) لزيادة وضوح الرد.',
    demonstratedSkills: [
      {
        label: 'تهدئة العملاء الغاضبين',
        evidenceQuote: 'أعتذر لك بصدق عن هذا التأخير وأتفهم انزعاجك تماماً',
      },
    ],
    aiNotice: 'مثال محفوظ وليس تقييماً حياً — للعرض فقط ولا يُضاف إلى جواز المهارات الحقيقي.',
    isSavedExample: true,
  };
}
