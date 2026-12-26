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
  Tag,
} from 'lucide-react';

// Simple panel map: the live site is the reference, everything on it is
// edited from here. Everyday work first in plain Arabic; advanced/system
// tools are grouped at the end, nothing removed.
export const dashboardMenu = [
  {
    group: 'ابدأ من هنا',
    items: [
      { id: 'home', label: 'الرئيسية والاختصارات', icon: LayoutDashboard },
      { id: 'messages', label: 'رسائل العملاء', icon: MessageSquare },
      { id: 'leads', label: 'طلبات عروض الأسعار', icon: Target },
    ],
  },
  {
    group: 'محتوى الموقع',
    items: [
      { id: 'hero', label: 'واجهة الموقع والصور الأولى', icon: Sparkles },
      { id: 'services', label: 'الخدمات', icon: Briefcase },
      { id: 'portfolio', label: 'المشاريع ومعرض الأعمال', icon: Image },
      { id: 'blog', label: 'المقالات', icon: FileText },
      { id: 'pages', label: 'الصفحات', icon: FileText },
      { id: 'prices', label: 'الأسعار والسماكات', icon: Tag },
      { id: 'faq', label: 'الأسئلة الشائعة', icon: HelpCircle },
      { id: 'testimonials', label: 'آراء العملاء', icon: Star },
      { id: 'partners', label: 'شركاء النجاح', icon: Users },
      { id: 'homepage_builder', label: 'ترتيب أقسام الرئيسية', icon: LayoutTemplate },
      { id: 'content', label: 'كل النصوص والأقسام', icon: Edit3 },
    ],
  },
  {
    group: 'الصور والملفات',
    items: [
      { id: 'media', label: 'مكتبة الصور', icon: FolderOpen },
      { id: 'bulk_upload', label: 'رفع صور كثيرة للمشاريع', icon: Image },
    ],
  },
  {
    group: 'الإعدادات والظهور في البحث',
    items: [
      { id: 'settings', label: 'بيانات الشركة والتواصل', icon: Settings },
      { id: 'navigation', label: 'روابط القائمة', icon: Navigation },
      { id: 'social', label: 'روابط التواصل الاجتماعي', icon: Share2 },
      { id: 'seo', label: 'عنوان ووصف الموقع في جوجل', icon: Search },
      { id: 'ai_seo', label: 'مساعد تحسين الظهور بالذكاء', icon: Sparkles },
    ],
  },
  {
    group: 'متقدم',
    items: [
      { id: 'forms', label: 'منشئ النماذج', icon: FileText },
      { id: 'conversion_analytics', label: 'تحليلات التحويل', icon: BarChart3 },
      { id: 'performance', label: 'فحص السرعة', icon: Activity },
      { id: 'users', label: 'المسؤولون', icon: Users },
      { id: 'roles', label: 'الصلاحيات والأمان', icon: Shield },
      { id: 'activity', label: 'سجل النشاط', icon: Activity },
      { id: 'backup', label: 'النسخ الاحتياطي', icon: HardDrive },
    ],
  },
];
