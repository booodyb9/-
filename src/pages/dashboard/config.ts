import {
  LayoutDashboard,
  FileText,
  Image,
  Briefcase,
  Settings,
  Users,
  Shield,
  Activity,
  HardDrive,
  MessageSquare,
  Star,
  HelpCircle,
  Navigation,
  LayoutTemplate,
  Search,
  Share2,
  FolderOpen,
  Target,
  BarChart3,
  Edit3,
  Sparkles,
} from 'lucide-react';

export const dashboardMenu = [
  {
    group: 'الرئيسية والمتابعة',
    items: [
      { id: 'home', label: 'نظرة عامة واختصارات CMS', icon: LayoutDashboard },
      { id: 'messages', label: 'صندوق الرسائل', icon: MessageSquare },
      { id: 'leads', label: 'العملاء المحتملون (CRM)', icon: Target },
      { id: 'conversion_analytics', label: 'تحليلات التحويل', icon: BarChart3 },
    ],
  },
  {
    group: 'إدارة محتوى الموقع (CMS)',
    items: [
      { id: 'hero', label: 'البانر وأقسام الرئيسية', icon: Sparkles },
      { id: 'homepage_builder', label: 'ترتيب وإظهار الأقسام', icon: LayoutTemplate },
      { id: 'services', label: 'الخدمات', icon: Briefcase },
      { id: 'portfolio', label: 'معرض الأعمال والمشاريع', icon: Image },
      { id: 'pages', label: 'الصفحات الديناميكية', icon: FileText },
      { id: 'blog', label: 'المدونة والمقالات', icon: FileText },
      { id: 'testimonials', label: 'آراء العملاء', icon: Star },
      { id: 'faq', label: 'الأسئلة الشائعة', icon: HelpCircle },
      { id: 'partners', label: 'شركاء النجاح', icon: Users },
      { id: 'content', label: 'كل النصوص والأقسام', icon: Edit3 },
    ],
  },
  {
    group: 'الوسائط والنماذج',
    items: [
      { id: 'media', label: 'مكتبة الوسائط والملفات', icon: FolderOpen },
      { id: 'bulk_upload', label: 'رفع صور متعدد للمشاريع', icon: Image },
      { id: 'forms', label: 'منشئ النماذج (Forms)', icon: FileText },
    ],
  },
  {
    group: 'الـ SEO وإعدادات الموقع',
    items: [
      { id: 'settings', label: 'الإعدادات العامة والهوية', icon: Settings },
      { id: 'ai_seo', label: 'مساعد SEO بالذكاء الاصطناعي', icon: Search },
      { id: 'seo', label: 'بيانات الميتا و SEO', icon: Search },
      { id: 'navigation', label: 'القوائم والروابط العلوية', icon: Navigation },
      { id: 'social', label: 'روابط التواصل الاجتماعي', icon: Share2 },
      { id: 'performance', label: 'فحص السرعة والأداء', icon: Activity },
    ],
  },
  {
    group: 'النظام والأمان',
    items: [
      { id: 'users', label: 'المسؤولون (Admins)', icon: Users },
      { id: 'roles', label: 'الصلاحيات والأمان', icon: Shield },
      { id: 'activity', label: 'سجل النشاطات', icon: Activity },
      { id: 'backup', label: 'النسخ الاحتياطي', icon: HardDrive },
    ],
  },
];
