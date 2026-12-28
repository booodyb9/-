import {
  qasrHittinImg,
  serviceFacadesImg,
  serviceRailingsImg,
  serviceTemperedImg,
  serviceBespokeImg,
} from '../lib/localImages';
import { safeParseJson } from '../lib/safeJson';
import {
  DEFAULT_EMAIL,
  DEFAULT_PHONE,
  mergeBlogForCms,
  mergePortfolioForCms,
  mergeServicesForCms,
  GLASS_PRICE_GUIDE,
  GLASS_THICKNESS_GUIDE,
} from './seoCatalog';
import type { Content } from '../pages/dashboard/types';

export interface MediaMetaEntry {
  displayName?: string;
  alt?: string;
  title?: string;
  description?: string;
}

export const DEFAULT_HERO_CONTENT_HTML = `<h1>تفصيل وتركيب<br><span style="color:#a37e28;">الزجاج المعماري والسيكوريت</span></h1><p>واجهات زجاجية واستركشر، أبواب سيكوريت مفصلية وسحاب، قواطع مكتبية، كبائن شاور، درابزين زجاج، ومرايا ديكورية — تنفيذ دقيق وإكسسوارات أصلية مع معاينة مجانية وتقدير سريع عبر الواتساب.</p>`;

export const DEFAULT_HERO_IMAGES = [
  {
    id: 'hero-1',
    url: qasrHittinImg,
    alt: 'تركيب واجهات زجاجية هيكلية واستركشر فاخرة لفلل وقصور حي حطين في الرياض',
    seoImageTitle: 'واجهات زجاجية واستركشر بالرياض',
    imageDescription: 'تنفيذ فلل وقصور ومعارض باستخدام الزجاج الهيكلي العازل للحرارة في جميع أحياء الرياض.',
    visible: true,
    isDefault: true,
    title: 'واجهات زجاجية واستركشر',
    description: 'تنفيذ فلل وقصور ومعارض • الرياض',
    ctaText: 'اطلب استشارة مجانية',
    ctaLink: '#contact',
  },
  {
    id: 'hero-2',
    url: serviceFacadesImg,
    alt: 'واجهات كيرتن وول وزجاج سبايدر عازل للحرارة والصوت للمباني التجارية بالرياض',
    seoImageTitle: 'واجهات كيرتن وول وسبايدر بالرياض',
    imageDescription: 'زجاج مزدوج دبل جلاس عازل للحرارة والصوت مع قطاعات ألمنيوم أصلية.',
    visible: true,
    isDefault: false,
    title: 'واجهات كيرتن وول وسبايدر',
    description: 'زجاج مزدوج عازل للحرارة والصوت',
    ctaText: 'استكشف الواجهات',
    ctaLink: '/services/واجهات-زجاجية',
  },
  {
    id: 'hero-3',
    url: serviceRailingsImg,
    alt: 'تفصيل درابزين زجاجي كريستال وكبائن شاور سيكوريت فاخرة بإكسسوارات ستانلس ستيل بالرياض',
    seoImageTitle: 'درابزين كريستال وكبائن شاور بالرياض',
    imageDescription: 'زجاج سيكوريت مقسى 10–12 ملم بإكسسوارات ستانلس ستيل 304 مقاومة للصدأ.',
    visible: true,
    isDefault: false,
    title: 'درابزين كريستال وكبائن شاور',
    description: 'إكسسوارات ستانلس ستيل مقاومة للصدأ',
    ctaText: 'استعرض الدرابزين',
    ctaLink: '/services/درابزين-زجاجي',
  },
  {
    id: 'hero-4',
    url: serviceTemperedImg,
    alt: 'تركيب قواطع مكتبية زجاجية عازلة للصوت وأبواب زجاج سيكوريت مفصلية وسحاب للشركات بالرياض',
    seoImageTitle: 'قواطع مكتبية وأبواب سيكوريت بالرياض',
    imageDescription: 'حلول تقسيم مكاتب عازلة للصوت مع خيارات زجاج شفاف أو مصنفر.',
    visible: true,
    isDefault: false,
    title: 'قواطع مكتبية وأبواب سيكوريت',
    description: 'تصميم عصري مع خيارات خصوصية ومصنفر',
    ctaText: 'اطلب عرض سعر للشركات',
    ctaLink: '/services/قواطع-مكتبية',
  },
  {
    id: 'hero-5',
    url: serviceBespokeImg,
    alt: 'تفصيل مرايا ديكورية فاخرة بإضاءة LED وتصاميم زجاج معماري خاصة في الرياض',
    seoImageTitle: 'مرايا ديكورية وتصاميم خاصة بالرياض',
    imageDescription: 'قص ليزر CNC وتفصيل دقيق حسب مقاسات موقعك بالرياض.',
    visible: true,
    isDefault: false,
    title: 'مرايا ديكورية وتصاميم خاصة',
    description: 'قص وتفصيل دقيق حسب مقاسات موقعك',
    ctaText: 'تصفح المرايا الديكورية',
    ctaLink: '/services/مرايا-ديكورية',
  },
];

export const DEFAULT_FEATURES_ITEMS = [
  { id: 'feat-1', title: 'تميز في أعمال الزجاج المعماري', description: 'خبرة 10 سنوات هندسية وتنفيذية راسخة في أعمال الزجاج المعماري والسيكوريت بالرياض.', icon: 'award' },
  { id: 'feat-2', title: 'تنفيذ في كل أحياء الرياض', description: 'معاينة مجانية وتنفيذ خلال 1–3 أيام تقريبًا للفلل والقصور ومقار الشركات والمعارض التجارية في كل أحياء الرياض.', icon: 'calendar' },
  { id: 'feat-3', title: 'ضمان وجودة معتمدة', description: 'زجاج مقسى معتمد وإكسسوارات أصلية مع ضمان سنتان على التركيب والإكسسوارات.', icon: 'badge' },
];

export const DEFAULT_PROCESS_ITEMS = [
  {
    id: 'proc-1',
    title: 'الاستشارة والاتفاق',
    description: 'تواصل معنا لمناقشة متطلبات مشروعك، وسنقدم لك أفضل الحلول والخيارات المناسبة لميزانيتك وتفضيلاتك.',
  },
  {
    id: 'proc-2',
    title: 'أخذ المقاسات',
    description: 'يقوم فريقنا الفني بزيارة الموقع لأخذ المقاسات الدقيقة والرفع المساحي لضمان دقة التصنيع.',
  },
  {
    id: 'proc-3',
    title: 'التصنيع والقص',
    description: 'يتم قص وتجهيز الزجاج في مصانعنا بأحدث التقنيات لضمان أعلى معايير الجودة والصلابة.',
  },
  {
    id: 'proc-4',
    title: 'التركيب',
    description: 'يقوم فريق التركيب المتخصص لدينا بتركيب الزجاج والإكسسوارات باحترافية عالية وفي الوقت المحدد.',
  },
  {
    id: 'proc-5',
    title: 'التسليم والضمان',
    description: 'يتم تنظيف الموقع وتسليم العمل مع ضمان سنتان على التركيب والإكسسوارات.',
  },
];

export const DEFAULT_PROJECT_STATS = [
  { id: 'stat-1', value: 'مجانية', label: 'معاينة في كل أحياء الرياض', icon: 'checkcircle' },
  { id: 'stat-2', value: '1–3', label: 'أيام تنفيذ تقريبًا', icon: 'clock' },
  { id: 'stat-3', value: '10', label: 'سنوات خبرة', icon: 'users' },
  { id: 'stat-4', value: 'سنتان', label: 'ضمان التركيب والإكسسوارات', icon: 'award' },
];

export const DEFAULT_TESTIMONIALS_ITEMS = [
  {
    id: 'test-1',
    name: 'مؤسسة أبعاد التطوير',
    role: 'مشروع واجهات تجارية',
    content: 'تعاملنا مع شركة زجاج الرياض في تنفيذ واجهات مشروعنا التجاري. احترافية عالية في العمل، التزام دقيق بالمواعيد، وجودة تنفيذ تفوق التوقعات.',
    rating: 5,
    image: '',
  },
  {
    id: 'test-2',
    name: 'عبدالله السالم',
    role: 'فيلا سكنية - الملقا',
    content: 'قمت بتركيب نوافذ وكبائن شاور للفيلا. الشغل جداً نظيف ومرتب، والفريق متعاون جداً في تقديم الاستشارات والتعديلات المطلوبة. أنصح بالتعامل معهم.',
    rating: 5,
    image: '',
  },
  {
    id: 'test-3',
    name: 'شركة رؤية المستقبل',
    role: 'قواطع مكتبية',
    content: 'احترافية في التعامل وسرعة في الإنجاز. تم تركيب القواطع الزجاجية لمكاتبنا في وقت قياسي وبجودة عالية جداً تعكس صورة احترافية للشركة.',
    rating: 5,
    image: '',
  },
];

export const DEFAULT_FAQ_ITEMS = [
  {
    id: 'faq-1',
    question: 'ما هي أنواع الزجاج المستخدمة في الواجهات؟',
    answer: 'نستخدم بشكل أساسي زجاج السيكوريت (المقسى) لمتانته العالية ومقاومته للكسر، والزجاج المزدوج (Double Glass) لعزله الممتاز للحرارة والصوت. يتم اختيار النوع بناءً على متطلبات المشروع والمواصفات الهندسية.',
  },
  {
    id: 'faq-2',
    question: 'كم تستغرق عملية التركيب؟',
    answer: 'التنفيذ عادة خلال 1–3 أيام تقريبًا حسب حجم المشروع وتفاصيله، والمشاريع الكبيرة جدًا قد تحتاج مدة أطول تُحدد بعد المعاينة المجانية وأخذ المقاسات في أي حي بالرياض.',
  },
  {
    id: 'faq-3',
    question: 'كيف يمكنني الحفاظ على نظافة ولمعان الزجاج؟',
    answer: 'ينصح بتنظيف الزجاج بانتظام باستخدام منظفات الزجاج المخصصة وقطعة قماش ناعمة (مايكروفايبر). تجنب استخدام المواد الكاشطة أو الأدوات الحادة التي قد تخدش السطح لتجنب تلفه.',
  },
  {
    id: 'faq-4',
    question: 'هل تقدمون ضماناً على أعمالكم؟',
    answer: 'نعم، نقدم ضمان سنتان على التركيب والإكسسوارات، مع معاينة مجانية في كل أحياء الرياض قبل بدء التنفيذ.',
  },
  {
    id: 'faq-6',
    question: 'كم أسعار الزجاج السيكوريت والواجهات والأبواب والمرايا بالرياض؟',
    answer: 'الأسعار تقريبية وتبدأ من: زجاج سيكوريت وواجهات 170 ر.س/م² تقريبًا، أبواب سيكوريت 450 ر.س/م² تقريبًا، مرايا 250 ر.س/م² تقريبًا ومرايا مضيئة 450 ر.س/م² تقريبًا، ودرابزين مسبح 450 ر.س/م² تقريبًا. أما كبائن الشاور وقواطع المكاتب والتصاميم الخاصة فيُحدد سعرها بعد المعاينة المجانية حسب المقاسات والإكسسوارات.',
  },
  {
    id: 'faq-5',
    question: 'هل توفرون خدمة الصيانة الدورية؟',
    answer: 'نعم، لدينا فريق متخصص لخدمات الصيانة الدورية والإصلاحات الطارئة لجميع أنواع الواجهات والأبواب الزجاجية، سواء للمشاريع التي قمنا بتنفيذها أو للمشاريع الأخرى.',
  },
];

export const DEFAULT_TRUSTED_PARTNERS = [
  { id: 'part-1', name: 'NEOM', logo: 'https://upload.wikimedia.org/wikipedia/commons/4/41/Neom_logo.svg' },
  { id: 'part-2', name: 'Al Othaim', logo: 'https://upload.wikimedia.org/wikipedia/commons/0/0d/Al_Othaim_Markets_Logo.svg' },
  { id: 'part-3', name: 'Qiddiya', logo: 'https://upload.wikimedia.org/wikipedia/ar/5/5a/Qiddiya_Logo.png' },
  { id: 'part-4', name: 'Sabic', logo: 'https://upload.wikimedia.org/wikipedia/commons/d/df/SABIC_logo.svg' },
];

export const DEFAULT_NAVIGATION_LINKS = [
  { id: 'nav-1', label: 'الرئيسية', href: '/' },
  { id: 'nav-2', label: 'من نحن', href: '/about' },
  { id: 'nav-3', label: 'الخدمات', href: '/services' },
  { id: 'nav-4', label: 'أعمالنا', href: '/portfolio' },
  { id: 'nav-5', label: 'المدونة', href: '/blog' },
  { id: 'nav-6', label: 'الأسئلة الشائعة', href: '/faq' },
  { id: 'nav-7', label: 'خريطة الموقع', href: '/sitemap' },
];

export const DEFAULT_SEO_SETTINGS = [
  {
    id: 'seo-1',
    title: 'زجاج الرياض | تفصيل وتركيب الزجاج المعماري والسيكوريت بالرياض',
    description:
      'تركيب زجاج سيكوريت بالرياض وواجهات زجاج سيكوريت وأبواب وكبائن شاور وقواطع مكتبية ودرابزين ومرايا، معاينة مجانية في كل أحياء الرياض وضمان سنتان على التركيب والإكسسوارات وتنفيذ 1–3 أيام. للتواصل 0510233706.',
    keywords:
      'تركيب زجاج سيكوريت بالرياض, زجاج سيكوريت بالرياض, واجهات زجاج سيكوريت, أبواب زجاج سيكوريت, كبائن شاور زجاج, قواطع مكتبية زجاجية, درابزين زجاجي, مرايا ديكورية الرياض, معرض أعمال زجاج الرياض, طلب عرض سعر زجاج سيكوريت',
    ogImage: qasrHittinImg,
  },
];

export const DEFAULT_COMPANY_INFO = [
  { id: 'ci-1', key: 'phone', value: DEFAULT_PHONE, label: 'رقم الهاتف', icon: 'Phone' },
  { id: 'ci-2', key: 'whatsapp', value: '966510233706', label: 'رقم الواتساب', icon: 'MessageCircle' },
  { id: 'ci-3', key: 'email', value: DEFAULT_EMAIL, label: 'البريد الإلكتروني', icon: 'Mail' },
  { id: 'ci-4', key: 'address', value: 'الرياض، المملكة العربية السعودية', label: 'العنوان', icon: 'MapPin' },
  { id: 'ci-5', key: 'working_hours', value: 'طوال أيام الأسبوع لاستقبال الطلبات والاستفسارات', label: 'أوقات العمل', icon: 'Clock' },
];

export const DEFAULT_SOCIAL_LINKS = [
  { id: 'soc-1', platform: 'whatsapp', url: 'https://wa.me/966510233706', icon: 'MessageCircle' },
  { id: 'soc-2', platform: 'instagram', url: 'https://instagram.com/', icon: 'Instagram' },
  { id: 'soc-3', platform: 'twitter', url: 'https://x.com/', icon: 'Twitter' },
];

export const DEFAULT_SERVICES_INTRO_HTML = `<h2>خدماتنا</h2><p>حلول زجاجية متكاملة للواجهات، المكاتب، الشاورات، الأبواب، الدرابزين والمرايا في جميع أحياء الرياض.</p>`;
export const DEFAULT_BLOG_INTRO_HTML = `<h2>المدونة وأدلة الزجاج والأسعار</h2><p>مقالات متخصصة عن سماكات وأسعار الزجاج السيكوريت، كبائن الشاور، القواطع المكتبية، والأبواب الزجاجية بالرياض.</p>`;
export const DEFAULT_FEATURES_INTRO_HTML = `<h2>لماذا زجاج الرياض؟</h2><p>خبرة 10 سنوات، خامات أصلية معتمدة، معاينة مجانية في كل أحياء الرياض، تنفيذ خلال 1–3 أيام تقريبًا، وضمان سنتان على التركيب والإكسسوارات.</p>`;
export const DEFAULT_ABOUT_HTML = `<h2>عن شركة زجاج الرياض</h2><p>نحن شركة متخصصة بخبرة 10 سنوات في تصميم وتوريد وتركيب جميع أعمال الزجاج المعماري والسيكوريت في مدينة الرياض، نخدم الفلل والقصور والمقار التجارية في كل أحياء الرياض بمعاينة مجانية وتنفيذ خلال 1–3 أيام تقريبًا وضمان سنتان على التركيب والإكسسوارات.</p>`;
export const DEFAULT_CONTACT_HTML = `<h2>تواصل معنا لطلب معاينة مجانية</h2><p>فريقنا جاهز للرد على استفساراتكم وتقديم تسعيرة دقيقة حسب مقاسات مشروعكم في كافة أحياء الرياض.</p>`;
export const DEFAULT_FOOTER_HTML = `<p>شركة زجاج الرياض — شريكك الموثوق لتفصيل وتركيب الواجهات الزجاجية، أبواب السيكوريت، كبائن الشاور، القواطع المكتبية، الدرابزين والمرايا الديكورية في الرياض.</p>`;
export const DEFAULT_MAINTENANCE_HTML = `<h2>نصائح العناية وصيانة الزجاج</h2><p>استخدم منظفات مخصصة للزجاج وقطعة قماش مايكروفايبر ناعمة للحفاظ على لمعان الزجاج وخلوه من الخدوش والتكلسات.</p>`;
export const DEFAULT_VISUALIZER_HTML = `<h2>متخيل الزجاج الذكي</h2><p>استعرض خيارات السماكات والألوان والشفافية لاختيار النوع الأنسب لواجهتك أو مكتبك أو كابينة الشاور.</p>`;

export function getDefaultSectionBody(key: string): string {
  switch (key) {
    case 'hero_content':
      return DEFAULT_HERO_CONTENT_HTML;
    case 'hero_images':
      return JSON.stringify(DEFAULT_HERO_IMAGES);
    case 'services_intro':
      return DEFAULT_SERVICES_INTRO_HTML;
    case 'services_items':
      return JSON.stringify(mergeServicesForCms([]));
    case 'features_intro':
      return DEFAULT_FEATURES_INTRO_HTML;
    case 'features_items':
      return JSON.stringify(DEFAULT_FEATURES_ITEMS);
    case 'process_items':
      return JSON.stringify(DEFAULT_PROCESS_ITEMS);
    case 'project_stats':
      return JSON.stringify(DEFAULT_PROJECT_STATS);
    case 'testimonials_items':
      return JSON.stringify(DEFAULT_TESTIMONIALS_ITEMS);
    case 'faq_items':
      return JSON.stringify(DEFAULT_FAQ_ITEMS);
    case 'trusted_partners':
      return JSON.stringify(DEFAULT_TRUSTED_PARTNERS);
    case 'blog_intro':
      return DEFAULT_BLOG_INTRO_HTML;
    case 'blog_items':
      return JSON.stringify(mergeBlogForCms([]));
    case 'premium_portfolio_projects':
      return JSON.stringify(mergePortfolioForCms([]));
    case 'price_guide':
      return JSON.stringify(GLASS_PRICE_GUIDE);
    case 'thickness_guide':
      return JSON.stringify(GLASS_THICKNESS_GUIDE);
    case 'navigation_links':
      return JSON.stringify(DEFAULT_NAVIGATION_LINKS);
    case 'seo_settings':
      return JSON.stringify(DEFAULT_SEO_SETTINGS);
    case 'company_info':
      return JSON.stringify(DEFAULT_COMPANY_INFO);
    case 'social_links':
      return JSON.stringify(DEFAULT_SOCIAL_LINKS);
    case 'about_content':
      return DEFAULT_ABOUT_HTML;
    case 'contact_content':
      return DEFAULT_CONTACT_HTML;
    case 'footer_content':
      return DEFAULT_FOOTER_HTML;
    case 'maintenance_content':
      return DEFAULT_MAINTENANCE_HTML;
    case 'visualizer_content':
      return DEFAULT_VISUALIZER_HTML;
    default:
      return '';
  }
}

export function getMergedSectionBody(key: string, type: 'rich_text' | 'array', existingBody?: string): string {
  if (key === 'services_items') {
    const parsed = safeParseJson<any[]>(existingBody, []);
    return JSON.stringify(mergeServicesForCms(Array.isArray(parsed) ? parsed : []));
  }
  if (key === 'blog_items') {
    const parsed = safeParseJson<any[]>(existingBody, []);
    return JSON.stringify(mergeBlogForCms(Array.isArray(parsed) ? parsed : []));
  }
  if (key === 'premium_portfolio_projects') {
    const parsed = safeParseJson<any[]>(existingBody, []);
    return JSON.stringify(mergePortfolioForCms(Array.isArray(parsed) ? parsed : []));
  }

  if (type === 'rich_text') {
    if (existingBody && existingBody.trim() && existingBody.trim() !== '<p><br></p>') {
      return existingBody;
    }
    return getDefaultSectionBody(key);
  }

  const parsed = safeParseJson<any[]>(existingBody, []);
  if (Array.isArray(parsed) && parsed.length > 0) {
    return existingBody!;
  }
  const fallback = getDefaultSectionBody(key);
  return fallback || '[]';
}

export function getSectionStatus(
  key: string,
  type: 'rich_text' | 'array',
  contents: Content[]
): { source: 'db' | 'merged' | 'default' | 'empty'; count: number } {
  const existing = contents.find((c) => c.key === key);
  const rawBody = existing?.body;

  if (key === 'services_items') {
    const parsed = safeParseJson<any[]>(rawBody, []);
    const activeDb = Array.isArray(parsed) ? parsed.filter((x) => x && !x.isDeleted) : [];
    const merged = mergeServicesForCms(Array.isArray(parsed) ? parsed : []);
    const hasDefaults = merged.some((x) => x._isDefault);
    if (activeDb.length === 0 && merged.length > 0) return { source: 'default', count: merged.length };
    if (hasDefaults) return { source: 'merged', count: merged.length };
    return { source: 'db', count: merged.length };
  }

  if (key === 'blog_items') {
    const parsed = safeParseJson<any[]>(rawBody, []);
    const activeDb = Array.isArray(parsed) ? parsed.filter((x) => x && !x.isDeleted) : [];
    const merged = mergeBlogForCms(Array.isArray(parsed) ? parsed : []);
    const hasDefaults = merged.some((x) => x._isDefault);
    if (activeDb.length === 0 && merged.length > 0) return { source: 'default', count: merged.length };
    if (hasDefaults) return { source: 'merged', count: merged.length };
    return { source: 'db', count: merged.length };
  }

  if (type === 'rich_text') {
    if (rawBody && rawBody.trim() && rawBody.trim() !== '<p><br></p>') return { source: 'db', count: 1 };
    const def = getDefaultSectionBody(key);
    return def ? { source: 'default', count: 1 } : { source: 'empty', count: 0 };
  }

  const parsed = safeParseJson<any[]>(rawBody, []);
  if (Array.isArray(parsed) && parsed.length > 0) return { source: 'db', count: parsed.length };
  const def = safeParseJson<any[]>(getDefaultSectionBody(key), []);
  if (Array.isArray(def) && def.length > 0) return { source: 'default', count: def.length };
  return { source: 'empty', count: 0 };
}

export function getMediaMetaMap(contents: Content[]): Record<string, MediaMetaEntry> {
  const raw = contents.find((c) => c.key === 'media_meta')?.body;
  const parsed = safeParseJson<Record<string, MediaMetaEntry>>(raw, {});
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}
