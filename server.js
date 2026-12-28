import express from 'express';
import http from 'http';
import compression from 'compression';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServerClients, generateAssistantReply, analyzeLocationImage, generateAdminContent, customerVisionAssistant, requireAdmin } from './server/ai-core.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = 3000;
app.disable('x-powered-by');
app.use(compression());
// Security headers (best-practices): CSP allows the site's real sources only —
// Supabase (REST/realtime/storage), Unsplash/Wikimedia/CMS images, Google Fonts,
// and the inline loader/schema already in index.html. No design/content impact.
app.use((req, res, next) => {
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(self)');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://images.unsplash.com https://fonts.googleapis.com https://fonts.gstatic.com",
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self' https://wa.me",
      "object-src 'none'",
      "manifest-src 'self'",
      "worker-src 'self' blob:",
    ].join('; ')
  );
  next();
});
app.use(express.json({ limit: '8mb' }));

function resolveBaseUrl() {
  // This deployment's public, indexed origin is riyadh-glass.ai.studio.
  // Never derive it from the request Host / forwarded host: behind the
  // hosting proxy that leaks the internal *.run.app origin into canonicals,
  // the sitemap, robots.txt and llms.txt. An explicit env override still wins.
  const override = String(process.env.PUBLIC_SITE_URL || process.env.APP_URL || '').trim().replace(/\/+$/, '');
  // The hosting platform injects APP_URL with the internal *.run.app origin;
  // never let that leak into canonicals/sitemap. Only a non-run.app override wins.
  if (override && !/\.run\.app$/i.test(new URL(override).hostname)) return override;
  return 'https://riyadh-glass.ai.studio';
}

const rateBuckets = new Map();
function rateLimit({ windowMs, max }) {
  return (req, res, next) => {
    const key = req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.ip || 'unknown';
    const now = Date.now();
    const current = rateBuckets.get(key);
    if (!current || current.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (current.count >= max) return res.status(429).json({ error: 'تم تجاوز حد الطلبات مؤقتاً. حاول بعد قليل.' });
    current.count += 1;
    next();
  };
}

function safeError(res, error) {
  console.error('Server request failed:', error instanceof Error ? error.message : 'Unknown error');
  const message = error instanceof Error ? error.message : '';
  if (/required|unsupported|too large|invalid/i.test(message)) return res.status(400).json({ error: message });
  if (/Missing GEMINI_API_KEY/i.test(message)) return res.status(503).json({ error: 'مساعد الذكاء غير مهيأ: أضف GEMINI_API_KEY في متغيرات بيئة AI Studio ثم أعد النشر.' });
  if (/API key not valid|API_KEY_INVALID|permission denied/i.test(message)) return res.status(503).json({ error: 'مفتاح Gemini غير صالح أو بلا صلاحية. حدّث GEMINI_API_KEY في متغيرات بيئة AI Studio ثم أعد النشر.' });
  if (/quota|RESOURCE_EXHAUSTED/i.test(message)) return res.status(429).json({ error: 'تم تجاوز حصة Gemini مؤقتًا. حاول بعد قليل.' });
  return res.status(500).json({ error: 'تعذر إكمال الطلب حالياً.' });
}

app.post('/api/ai/chat', rateLimit({ windowMs: 60_000, max: 12 }), async (req, res) => {
  try {
    const { supabase, ai } = createServerClients();
    const reply = await generateAssistantReply({ ai, supabase, messages: req.body?.messages });
    res.json({ reply });
  } catch (error) {
    safeError(res, error);
  }
});


// Customer AI Vision Assistant
app.post('/api/ai/vision-assistant', rateLimit({ windowMs: 60_000, max: 10 }), async (req, res) => {
  try {
    const { ai, supabase } = createServerClients();
    const result = await customerVisionAssistant({ 
      ai, 
      supabase,
      task: req.body.task, 
      image: req.body.image, 
      messages: req.body.messages 
    });
    res.json({ result });
  } catch (error) {
    safeError(res, error);
  }
});

app.post('/api/ai/image', rateLimit({ windowMs: 60_000, max: 5 }), async (req, res) => {
  try {
    const { ai } = createServerClients();
    const analysis = await analyzeLocationImage({ ai, image: req.body?.image, note: req.body?.note });
    res.json({ analysis });
  } catch (error) {
    safeError(res, error);
  }
});


// Smart Semantic Search
app.post('/api/smart-search', rateLimit({ windowMs: 60_000, max: 20 }), async (req, res) => {
  try {
    const { query, siteData } = req.body;
    if (!query) return res.json({ result: '{"matchedIds":[]}' });
    const { ai } = createServerClients();
    
    const prompt = `أنت محرك بحث دلالي ذكي لموقع زجاج الرياض.
المستخدم يبحث عن: "${query}"

افهم نية المستخدم (مثلاً: "باب سيكوريت" = "واجهات وأبواب زجاجية"، "شاور" = "كبائن شاور").
إليك بيانات الموقع بصيغة JSON. كل عنصر له id:
${siteData}

قم بإرجاع JSON فقط يحتوي على مصفوفة matchedIds للمعرفات الأنسب (بحد أقصى 10). لا تخترع أي معرفات غير موجودة.`;

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-helium',
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });
    
    res.json({ result: String(response.text || '').trim() });
  } catch (error) {
    safeError(res, error);
  }
});

app.post('/api/ai/admin', rateLimit({ windowMs: 60_000, max: 20 }), async (req, res) => {
  try {
    const { supabase, ai } = createServerClients();
    const admin = await requireAdmin(req);
    if (!admin) return res.status(403).json({ error: 'غير مصرح.' });
    const result = await generateAdminContent({ ai, ...req.body });
    res.json({ result });
  } catch (error) {
    safeError(res, error);
  }
});

// Backward-compatible SEO endpoint used by existing admin forms.
app.post('/api/generate-seo', rateLimit({ windowMs: 60_000, max: 20 }), async (req, res) => {
  try {
    const { supabase, ai } = createServerClients();
    const admin = await requireAdmin(req);
    if (!admin) return res.status(403).json({ error: 'غير مصرح.' });
    const raw = await generateAdminContent({ ai, task: 'seo', title: req.body?.title, content: req.body?.content });
    let parsed;
    try { parsed = JSON.parse(raw); } catch { parsed = { metaTitle: '', metaDescription: raw, keywords: '' }; }
    res.json({
      title: parsed.metaTitle || parsed.title || '',
      description: parsed.metaDescription || parsed.description || '',
      keywords: parsed.keywords || ''
    });
  } catch (error) {
    safeError(res, error);
  }
});

const DEFAULT_SEO_SERVICES = [
  { slug: 'واجهات-زجاجية', title: 'واجهات زجاجية', desc: 'تصميم وتنفيذ واجهات زجاجية هيكلية واستركشر وكيرتن وول وسبايدر بعزل حراري وصوتي بالرياض.' },
  { slug: 'قواطع-مكتبية', title: 'قواطع مكتبية', desc: 'قواطع مكاتب زجاجية عازلة للصوت مفردة ومزدوجة مع أبواب سيكوريت بالرياض.' },
  { slug: 'كبائن-شاور', title: 'كبائن شاور', desc: 'تفصيل وتركيب كبائن شاور زجاج سيكوريت 10 ملم بإكسسوارات ستانلس ستيل 304 مقاومة للصدأ.' },
  { slug: 'أبواب-زجاجية', title: 'أبواب زجاجية', desc: 'أبواب زجاج سيكوريت مفصلية وسحاب وأوتوماتيك بالحساس مع صيانة الماكينات بالرياض.' },
  { slug: 'درابزين-زجاجي', title: 'درابزين زجاجي', desc: 'درابزين زجاج كريستال سيكوريت ولامنيتد للسلالم والبلكونات وأسوار المسابح.' },
  { slug: 'مرايا-ديكورية', title: 'مرايا ديكورية', desc: 'مرايا جدارية ومرايا LED مضيئة ومعتقة وبرونزية بقص ليزر دقيق بالرياض.' },
  { slug: 'زجاج-سيكوريت', title: 'زجاج سيكوريت', desc: 'توريد وتركيب زجاج سيكوريت مقسى بجميع السماكات ودبل جلاس عازل للحرارة.' },
  { slug: 'تصاميم-خاصة', title: 'تصاميم خاصة', desc: 'زجاج مضلع، جداريات منحوتة، زجاج ذكي PDLC وسكاي لايت للقصور والفنادق.' },
];

const DEFAULT_SEO_PROJECTS = [
  { slug: 'قصر-حطين-واجهات-زجاجية', title: 'قصر حطين', category: 'واجهات هيكلية', location: 'حي حطين، الرياض' },
  { slug: 'برج-السليمانية-زجاج-ذكي', title: 'برج السليمانية', category: 'زجاج ذكي', location: 'حي السليمانية، الرياض' },
  { slug: 'فيلا-النخيل-درابزين-كريستال', title: 'فيلا النخيل', category: 'درابزين كريستال', location: 'حي النخيل، الرياض' },
  { slug: 'مركز-الأعمال-زجاج-سيكوريت', title: 'مركز الأعمال', category: 'زجاج سيكوريت', location: 'طريق الملك فهد، الرياض' },
];

const DEFAULT_SEO_BLOGS = [
  { slug: 'أسعار-وسماكات-الزجاج-السيكوريت-في-الرياض', title: 'قائمة أسعار وسماكات الزجاج السيكوريت في الرياض (2026)' },
  { slug: 'طريقة-تركيب-الزجاج-السيكوريت-وخطوات-الفحص', title: 'خطوات تركيب الزجاج السيكوريت ومعايير الأمان والجودة' },
  { slug: 'دليل-استخدامات-وأنواع-الزجاج-المعماري', title: 'أنواع واستخدامات الزجاج المعماري في الفلل والشركات' },
  { slug: 'دليل-تركيب-أبواب-زجاج-سيكوريت-ومكاين-أرضية', title: 'دليل تركيب أبواب زجاج سيكوريت: المفصلية والسحاب والأوتوماتيك' },
  { slug: 'دليل-اختيار-زجاج-كبائن-الشاور', title: 'دليلك الشامل لاختيار الزجاج المناسب لكبائن الشاور' },
  { slug: 'واجهات-زجاجية-ذكية-وعزل-حراري-بالرياض', title: 'مستقبل الواجهات الزجاجية الذكية والعزل الحراري بالرياض' },
  { slug: 'دليل-قواطع-المكاتب-الزجاجية-وعزل-الصوت', title: 'عمل المكاتب الزجاجية: قواطع عازلة للصوت وبيئة عمل مشرقة' },
  { slug: 'دليل-تركيب-الأبواب-الزجاجية-والمرايا-الديكورية', title: 'أفضل حلول الأبواب الزجاجية والمرايا الديكورية للفلل بالرياض' },
  { slug: 'اختيار-شركة-تركيب-زجاج-سيكوريت-الرياض', title: 'كيف تختار أفضل شركة تركيب زجاج سيكوريت بالرياض؟' },
  { slug: 'مراحل-تنفيذ-مشروع-زجاج-سيكوريت-الرياض', title: 'مراحل تنفيذ مشروع زجاج سيكوريت من المعاينة للتسليم' },
  { slug: 'تكلفة-تركيب-زجاج-سيكوريت-الرياض', title: 'تكلفة تركيب زجاج سيكوريت بالرياض' },
  { slug: 'معايير-الجودة-تركيب-زجاج-سيكوريت', title: 'معايير الجودة في تركيب الزجاج السيكوريت' },
];

function escapeXml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeSeoSlug(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}-]+/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function safeJsonParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function toAbsUrl(baseUrl, url) {
  const s = String(url || '').trim();
  if (!s || s.startsWith('data:')) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return `${baseUrl}${s.startsWith('/') ? '' : '/'}${s}`;
}

function extractImagesFromItem(baseUrl, item, fallbackTitle) {
  const imgs = [];
  const pushImg = (rawUrl, title, caption) => {
    const abs = toAbsUrl(baseUrl, rawUrl);
    if (!abs) return;
    imgs.push({
      loc: abs,
      title: String(title || fallbackTitle || 'زجاج الرياض').trim(),
      caption: String(caption || title || fallbackTitle || '').replace(/<[^>]*>?/gm, '').trim().slice(0, 250),
    });
  };
  if (item.image) pushImg(item.image, item.imageTitle || item.title, item.imageDescription || item.imageAlt || item.altText);
  if (item.coverImage) pushImg(item.coverImage, item.imageTitle || item.title, item.imageDescription || item.imageAlt || item.description);
  if (item.url) pushImg(item.url, item.seoImageTitle || item.title || fallbackTitle, item.alt || item.description);
  if (item.beforeImage) pushImg(item.beforeImage, `${item.title || fallbackTitle} - قبل التنفيذ`, `قبل التنفيذ: ${item.title || fallbackTitle}`);
  if (item.afterImage) pushImg(item.afterImage, `${item.title || fallbackTitle} - بعد التنفيذ`, `بعد التنفيذ: ${item.title || fallbackTitle}`);

  const galleryMeta = Array.isArray(item.galleryMeta) ? item.galleryMeta : [];
  if (Array.isArray(item.galleryImages)) {
    item.galleryImages.forEach((g, idx) => {
      if (typeof g === 'string') {
        const meta = galleryMeta[idx] || {};
        pushImg(g, meta.title || `${item.title || fallbackTitle} ${idx + 1}`, meta.description || meta.alt || item.imageAlt);
      } else if (g && typeof g === 'object' && g.url) {
        pushImg(g.url, g.title || item.title, g.description || g.alt || item.imageAlt);
      }
    });
  }
  const seen = new Set();
  return imgs.filter((img) => {
    if (seen.has(img.loc)) return false;
    seen.add(img.loc);
    return true;
  });
}


// Per-page share/thumbnail image (stable build outputs, see vite.config.ts
// stableShareImages). Every indexable page names a real 1200x630 work photo
// on this origin so search results can show a thumbnail beside the link;
// CMS images still merge into the sitemap on top of these defaults.
const PAGE_IMAGES = {
  home: { path: '/og/home.jpg', alt: 'تركيب واجهات زجاج سيكوريت بالرياض - شركة زجاج الرياض' },
  facades: { path: '/og/facades.jpg', alt: 'واجهات زجاج سيكوريت وكيرتن وول بالرياض - شركة زجاج الرياض' },
  tempered: { path: '/og/tempered.jpg', alt: 'تركيب زجاج سيكوريت وأبواب زجاج بالرياض - شركة زجاج الرياض' },
  railings: { path: '/og/railings.jpg', alt: 'درابزين زجاجي وكبائن شاور سيكوريت بالرياض - شركة زجاج الرياض' },
  bespoke: { path: '/og/bespoke.jpg', alt: 'قواطع مكتبية زجاجية ومرايا ديكورية بالرياض - شركة زجاج الرياض' },
  hero: { path: '/og/hero.jpg', alt: 'تصاميم زجاج معماري وسيكوريت بالرياض - شركة زجاج الرياض' },
  qasr: { path: '/og/qasr-hittin.jpg', alt: 'مشروع واجهات زجاجية لقصر في حي حطين بالرياض - شركة زجاج الرياض' },
};
const SERVICE_PAGE_IMAGE = {
  'واجهات-زجاجية': 'facades', 'قواطع-مكتبية': 'bespoke', 'كبائن-شاور': 'railings',
  'أبواب-زجاجية': 'tempered', 'درابزين-زجاجي': 'railings', 'مرايا-ديكورية': 'bespoke',
  'زجاج-سيكوريت': 'tempered', 'تصاميم-خاصة': 'hero',
};
const PROJECT_PAGE_IMAGE = {
  'قصر-حطين-واجهات-زجاجية': 'qasr', 'برج-السليمانية-زجاج-ذكي': 'facades',
  'فيلا-النخيل-درابزين-كريستال': 'railings', 'مركز-الأعمال-زجاج-سيكوريت': 'bespoke',
};
const STATIC_PAGE_IMAGE = {
  '/': 'home', '/services': 'facades', '/portfolio': 'qasr', '/blog': 'tempered',
  '/about': 'hero', '/faq': 'tempered', '/testimonials': 'qasr', '/contact': 'facades',
  '/request-quote': 'tempered', '/sitemap': 'home', '/privacy-policy': 'home',
  '/terms': 'home', '/search': 'home',
};
function pageImageForPath(pathname) {
  const decoded = String(pathname || '/').split('/').map(safeDecodeSegment).join('/');
  let key = STATIC_PAGE_IMAGE[decoded];
  if (!key) {
    const parts = decoded.split('/').filter(Boolean);
    if (parts[0] === 'services') key = SERVICE_PAGE_IMAGE[parts[1]];
    else if (parts[0] === 'portfolio') key = PROJECT_PAGE_IMAGE[parts[1]];
    if (!key) {
      const slug = parts.slice(1).join('-') || parts[0] || '';
      if (/واجهات|facade/.test(slug)) key = 'facades';
      else if (/شاور|درابزين|shower|railing/.test(slug)) key = 'railings';
      else if (/قواطع|مكاتب|مرايا|office|mirror/.test(slug)) key = 'bespoke';
      else if (/تصاميم|ذكي|hero/.test(slug)) key = 'hero';
      else if (parts[0] === 'portfolio') key = 'qasr';
      else key = 'tempered';
    }
  }
  return PAGE_IMAGES[key] || PAGE_IMAGES.home;
}
function sitemapImageFor(baseUrl, pathname, title) {
  const img = pageImageForPath(pathname);
  return [{ loc: `${baseUrl}${img.path}`, title: title || img.alt, caption: img.alt }];
}

async function loadDynamicSiteIndex(baseUrl) {
  const today = new Date().toISOString().split('T')[0];
  const entries = new Map();
  const servicesList = [...DEFAULT_SEO_SERVICES.map((s) => ({ ...s, images: [] }))];
  const projectsList = [...DEFAULT_SEO_PROJECTS.map((p) => ({ ...p, images: [] }))];
  const blogsList = [...DEFAULT_SEO_BLOGS.map((b) => ({ ...b, images: [] }))];
  const faqsList = [];
  const pagesList = [];
  const mediaImages = [];

  const upsertEntry = (loc, { lastmod = today, changefreq = 'weekly', priority = '0.8', images = [] } = {}) => {
    const existing = entries.get(loc);
    if (existing) {
      const seen = new Set(existing.images.map((i) => i.loc));
      for (const img of images) {
        if (!seen.has(img.loc)) {
          existing.images.push(img);
          seen.add(img.loc);
        }
      }
      if (Number(priority) > Number(existing.priority)) existing.priority = priority;
      return;
    }
    entries.set(loc, { loc, lastmod, changefreq, priority, images: [...images] });
  };

  // CMS visibility flags (services / projects / articles): a hidden, deleted
  // or seoNoIndex item must not be advertised in the sitemap (or llms lists).
  // Slugs are tracked per kind so that, after merging, a flagged CMS override
  // also suppresses its seeded DEFAULT_SEO_* twin -- unless a visible CMS
  // item with the same slug exists, in which case the link is kept as-is.
  // Unflagged links (including UUID and "-copy" slugs) are never removed.
  const isCmsItemExcluded = (item) => Boolean(item && (item.isHidden || item.isDeleted || item.seoNoIndex));
  const excludedCmsSlugs = { services: new Set(), projects: new Set(), blogs: new Set() };
  const visibleCmsSlugs = { services: new Set(), projects: new Set(), blogs: new Set() };
  const pruneExcludedCmsEntries = () => {
    const kinds = [
      { key: 'services', prefix: '/services/', list: servicesList },
      { key: 'projects', prefix: '/portfolio/', list: projectsList },
      { key: 'blogs', prefix: '/blog/', list: blogsList },
    ];
    for (const { key, prefix, list } of kinds) {
      for (const slug of excludedCmsSlugs[key]) {
        if (visibleCmsSlugs[key].has(slug)) continue;
        entries.delete(`${baseUrl}${prefix}${encodeURIComponent(slug)}`);
        for (let i = list.length - 1; i >= 0; i -= 1) {
          if (normalizeSeoSlug(list[i].slug) === slug) list.splice(i, 1);
        }
      }
    }
  };

  // Core static routes
  [
    { path: '/', priority: '1.0', changefreq: 'daily' },
    { path: '/services', priority: '0.95', changefreq: 'weekly' },
    { path: '/portfolio', priority: '0.90', changefreq: 'weekly' },
    { path: '/blog', priority: '0.85', changefreq: 'weekly' },
    { path: '/about', priority: '0.75', changefreq: 'monthly' },
    { path: '/faq', priority: '0.80', changefreq: 'monthly' },
    { path: '/testimonials', priority: '0.70', changefreq: 'monthly' },
    { path: '/contact', priority: '0.85', changefreq: 'monthly' },
    { path: '/request-quote', priority: '0.90', changefreq: 'monthly' },
    { path: '/sitemap', priority: '0.50', changefreq: 'weekly' },
    { path: '/privacy-policy', priority: '0.30', changefreq: 'yearly' },
    { path: '/terms', priority: '0.30', changefreq: 'yearly' },
  ].forEach((r) => upsertEntry(`${baseUrl}${r.path}`, { priority: r.priority, changefreq: r.changefreq, images: sitemapImageFor(baseUrl, r.path) }));

  // Ensure default catalog URLs always appear
  DEFAULT_SEO_SERVICES.forEach((s) =>
    upsertEntry(`${baseUrl}/services/${encodeURIComponent(s.slug)}`, { priority: '0.92', changefreq: 'weekly', images: sitemapImageFor(baseUrl, `/services/${s.slug}`, `${s.title} بالرياض - تركيب زجاج سيكوريت`) })
  );
  DEFAULT_SEO_PROJECTS.forEach((p) =>
    upsertEntry(`${baseUrl}/portfolio/${encodeURIComponent(p.slug)}`, { priority: '0.82', changefreq: 'monthly', images: sitemapImageFor(baseUrl, `/portfolio/${p.slug}`, `مشروع ${p.title} - ${p.category} في ${p.location}`) })
  );
  DEFAULT_SEO_BLOGS.forEach((b) =>
    upsertEntry(`${baseUrl}/blog/${encodeURIComponent(b.slug)}`, { priority: '0.78', changefreq: 'monthly', images: sitemapImageFor(baseUrl, `/blog/${b.slug}`, b.title) })
  );

  // Merge live Supabase CMS rows (services, projects, blog posts, dynamic pages, hero & media images)
  try {
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
    if (supabaseUrl && supabaseAnonKey) {
      const { createClient } = await import('@supabase/supabase-js');
      const supabase = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const [{ data: contentRows }, { data: mediaRows }] = await Promise.all([
        supabase.from('contents').select('key,body,type,updated_at'),
        supabase.from('media').select('name,url,created_at').limit(150),
      ]);

      for (const row of contentRows || []) {
        if (!row.body) continue;
        const rowDate = row.updated_at ? String(row.updated_at).split('T')[0] : today;

        if (row.key === 'hero_images') {
          const heroImgs = safeJsonParse(row.body, []);
          if (Array.isArray(heroImgs)) {
            const imgs = heroImgs
              .filter((h) => h && h.visible !== false && h.url)
              .flatMap((h) => extractImagesFromItem(baseUrl, h, 'زجاج الرياض'));
            upsertEntry(`${baseUrl}/`, { priority: '1.0', changefreq: 'daily', lastmod: rowDate, images: imgs });
          }
        } else if (row.key === 'services_items') {
          const items = safeJsonParse(row.body, []);
          if (Array.isArray(items)) {
            for (const service of items) {
              if (!service) continue;
              const slug = normalizeSeoSlug(service.slug || service.title);
              if (!slug) continue;
              if (isCmsItemExcluded(service)) { excludedCmsSlugs.services.add(slug); continue; }
              visibleCmsSlugs.services.add(slug);
              const images = extractImagesFromItem(baseUrl, service, service.title);
              upsertEntry(`${baseUrl}/services/${encodeURIComponent(slug)}`, {
                lastmod: rowDate,
                changefreq: 'weekly',
                priority: '0.92',
                images,
              });
              if (!servicesList.some((s) => normalizeSeoSlug(s.slug) === slug)) {
                servicesList.push({
                  slug,
                  title: service.title,
                  desc: service.summaryForAI || service.seoDescription || service.description || '',
                  images,
                });
              }
            }
          }
        } else if (row.key === 'premium_portfolio_projects') {
          const items = safeJsonParse(row.body, []);
          if (Array.isArray(items)) {
            for (const project of items) {
              if (!project) continue;
              const slug = normalizeSeoSlug(project.slug || project.id || project.title);
              if (!slug) continue;
              if (isCmsItemExcluded(project)) { excludedCmsSlugs.projects.add(slug); continue; }
              visibleCmsSlugs.projects.add(slug);
              const images = extractImagesFromItem(baseUrl, project, project.title);
              upsertEntry(`${baseUrl}/portfolio/${encodeURIComponent(slug)}`, {
                lastmod: rowDate,
                changefreq: 'weekly',
                priority: '0.84',
                images,
              });
              if (!projectsList.some((p) => normalizeSeoSlug(p.slug) === slug)) {
                projectsList.push({
                  slug,
                  title: project.title,
                  category: project.category || '',
                  location: project.location || 'الرياض',
                  images,
                });
              }
            }
          }
        } else if (row.key === 'blog_items') {
          const items = safeJsonParse(row.body, []);
          if (Array.isArray(items)) {
            for (const post of items) {
              if (!post) continue;
              const slug = normalizeSeoSlug(post.slug || post.title);
              if (!slug) continue;
              if (isCmsItemExcluded(post)) { excludedCmsSlugs.blogs.add(slug); continue; }
              visibleCmsSlugs.blogs.add(slug);
              const images = extractImagesFromItem(baseUrl, post, post.title);
              const postDate = post.lastModified || post.date || rowDate;
              upsertEntry(`${baseUrl}/blog/${encodeURIComponent(slug)}`, {
                lastmod: String(postDate).split('T')[0],
                changefreq: 'monthly',
                priority: '0.78',
                images,
              });
              if (!blogsList.some((b) => normalizeSeoSlug(b.slug) === slug)) {
                blogsList.push({ slug, title: post.title, images });
              }
            }
          }
        } else if (row.key === 'faq_items') {
          const items = safeJsonParse(row.body, []);
          if (Array.isArray(items)) {
            items.forEach((f) => {
              if (f?.question && f?.answer) faqsList.push({ question: f.question, answer: f.answer });
            });
          }
        } else if (row.key.startsWith('page_') && row.type === 'page') {
          const pageData = safeJsonParse(row.body, null);
          if (pageData && pageData.status === 'published' && pageData.slug && !pageData.seo?.noindex) {
            const slug = normalizeSeoSlug(pageData.slug);
            if (slug) {
              upsertEntry(`${baseUrl}/${encodeURIComponent(slug)}`, {
                lastmod: rowDate,
                changefreq: 'weekly',
                priority: '0.75',
              });
              pagesList.push({ slug, title: pageData.title || slug });
            }
          }
        }
      }

      pruneExcludedCmsEntries();

      if (Array.isArray(mediaRows)) {
        for (const m of mediaRows) {
          const abs = toAbsUrl(baseUrl, m.url);
          if (!abs) continue;
          mediaImages.push({
            loc: abs,
            title: String(m.name || 'صورة من أعمال زجاج الرياض').replace(/\.[^.]+$/, ''),
            caption: 'من معرض أعمال شركة زجاج الرياض',
          });
        }
      }
    }
  } catch (error) {
    console.warn('Dynamic SEO fetch skipped:', error instanceof Error ? error.message : 'Unknown error');
  }

  for (const entry of entries.values()) {
    if (!entry.images || entry.images.length === 0) {
      entry.images = sitemapImageFor(baseUrl, entry.loc.slice(baseUrl.length) || '/');
    }
  }

  return {
    today,
    entries: Array.from(entries.values()),
    servicesList,
    projectsList,
    blogsList,
    faqsList,
    pagesList,
    mediaImages,
  };
}

app.get('/robots.txt', (req, res) => {
  const baseUrl = resolveBaseUrl(req);
  res.type('text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(`User-agent: *
Allow: /
Disallow: /dashboard
Disallow: /admin
Disallow: /login

User-agent: Googlebot
Allow: /

User-agent: Googlebot-Image
Allow: /

User-agent: Bingbot
Allow: /

User-agent: Applebot
Allow: /

# AI Search & Answer Engine Crawlers
User-agent: OAI-SearchBot
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Claude-Web
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: meta-externalagent
Allow: /

User-agent: CCBot
Allow: /

Sitemap: ${baseUrl}/sitemap.xml
Sitemap: ${baseUrl}/sitemap-images.xml
# Machine-readable & AI summaries:
# ${baseUrl}/llms.txt
# ${baseUrl}/llms-full.txt
# ${baseUrl}/sitemap.json
`);
});

app.get('/sitemap.xml', async (req, res) => {
  const baseUrl = resolveBaseUrl(req);
  const { entries } = await loadDynamicSiteIndex(baseUrl);
  const xmlItems = entries.map((entry) => {
    const imgXml = (entry.images || [])
      .slice(0, 20)
      .map(
        (img) =>
          `    <image:image>\n      <image:loc>${escapeXml(img.loc)}</image:loc>\n      <image:title>${escapeXml(img.title)}</image:title>${
            img.caption ? `\n      <image:caption>${escapeXml(img.caption)}</image:caption>` : ''
          }\n    </image:image>`
      )
      .join('\n');
    return `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>\n    <changefreq>${escapeXml(entry.changefreq)}</changefreq>\n    <priority>${escapeXml(entry.priority)}</priority>${
      imgXml ? `\n${imgXml}` : ''
    }\n  </url>`;
  });
  res.setHeader('Cache-Control', 'public, max-age=600');
  res
    .type('application/xml; charset=utf-8')
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${xmlItems.join('\n')}\n</urlset>`
    );
});

app.get('/sitemap-images.xml', async (req, res) => {
  const baseUrl = resolveBaseUrl(req);
  const { entries, mediaImages } = await loadDynamicSiteIndex(baseUrl);
  const seen = new Set();
  const blocks = [];

  for (const entry of entries) {
    const uniqueImgs = (entry.images || []).filter((img) => {
      if (seen.has(img.loc)) return false;
      seen.add(img.loc);
      return true;
    });
    if (uniqueImgs.length === 0) continue;
    const imgXml = uniqueImgs
      .map(
        (img) =>
          `    <image:image>\n      <image:loc>${escapeXml(img.loc)}</image:loc>\n      <image:title>${escapeXml(img.title)}</image:title>${
            img.caption ? `\n      <image:caption>${escapeXml(img.caption)}</image:caption>` : ''
          }\n    </image:image>`
      )
      .join('\n');
    blocks.push(`  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n${imgXml}\n  </url>`);
  }

  const extraMedia = mediaImages.filter((img) => {
    if (seen.has(img.loc)) return false;
    seen.add(img.loc);
    return true;
  });
  if (extraMedia.length > 0) {
    const mediaXml = extraMedia
      .slice(0, 200)
      .map(
        (img) =>
          `    <image:image>\n      <image:loc>${escapeXml(img.loc)}</image:loc>\n      <image:title>${escapeXml(img.title)}</image:title>\n      <image:caption>${escapeXml(img.caption)}</image:caption>\n    </image:image>`
      )
      .join('\n');
    blocks.push(`  <url>\n    <loc>${escapeXml(`${baseUrl}/portfolio`)}</loc>\n${mediaXml}\n  </url>`);
  }

  res.setHeader('Cache-Control', 'public, max-age=600');
  res
    .type('application/xml; charset=utf-8')
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${blocks.join('\n')}\n</urlset>`
    );
});

app.get('/sitemap.json', async (req, res) => {
  const baseUrl = resolveBaseUrl(req);
  const index = await loadDynamicSiteIndex(baseUrl);
  res.setHeader('Cache-Control', 'public, max-age=600');
  res.json({
    site: baseUrl,
    name: 'شركة زجاج الرياض | Riyadh Glass',
    updatedAt: index.today,
    counts: {
      urls: index.entries.length,
      services: index.servicesList.length,
      projects: index.projectsList.length,
      articles: index.blogsList.length,
      dynamicPages: index.pagesList.length,
    },
    services: index.servicesList.map((s) => ({ title: s.title, url: `${baseUrl}/services/${encodeURIComponent(s.slug)}` })),
    projects: index.projectsList.map((p) => ({ title: p.title, category: p.category, url: `${baseUrl}/portfolio/${encodeURIComponent(p.slug)}` })),
    articles: index.blogsList.map((b) => ({ title: b.title, url: `${baseUrl}/blog/${encodeURIComponent(b.slug)}` })),
    pages: index.pagesList.map((p) => ({ title: p.title, url: `${baseUrl}/${encodeURIComponent(p.slug)}` })),
  });
});

app.get('/llms.txt', async (req, res) => {
  const baseUrl = resolveBaseUrl(req);
  const { servicesList, projectsList, blogsList, pagesList } = await loadDynamicSiteIndex(baseUrl);
  res.setHeader('Cache-Control', 'public, max-age=600');
  res.type('text/plain; charset=utf-8').send(`# شركة زجاج الرياض | Riyadh Glass

> شركة متخصصة في توريد وتفصيل وتركيب وصيانة الزجاج المعماري وزجاج السيكوريت في جميع أحياء مدينة الرياض بالمملكة العربية السعودية، للفلل والقصور والشركات والمحلات التجارية.

- الموقع الرسمي: ${baseUrl}
- الهاتف / واتساب: +966510233706 (0510233706)
- البريد الإلكتروني: glassalriyad.ksa@gmail.com
- نطاق التغطية: جميع أحياء مدينة الرياض (حطين، الملقا، الياسمين، النرجس، النخيل، السليمانية، العليا، الصحافة، العقيق، المحمدية، الروضة، قرطبة، طريق الملك فهد).
- حقائق مؤكدة: خبرة 10 سنوات، ضمان سنتان على التركيب والإكسسوارات، معاينة مجانية في كل أحياء الرياض، تنفيذ غالبًا 1–3 أيام. أسعار تقريبية تبدأ من: زجاج سيكوريت ثابت وواجهات 170 ر.س/م²، أبواب سيكوريت 450 ر.س/م²، مرايا 250 ر.س/م² ومضيئة 450 ر.س/م²، درابزين مسبح 450 ر.س/م²؛ كبائن الشاور وقواطع المكاتب 180 ر.س/م²، والتصاميم الخاصة تُحدد بعد المعاينة. سعر المتر تقريبي وليس نهائيًا.
- كلمات البحث الأساسية: زجاج الرياض، تركيب زجاج سيكوريت بالرياض، زجاج سيكوريت بالرياض، واجهات زجاج سيكوريت، قواطع مكاتب زجاجية الرياض، شاور زجاج الرياض، درابزين زجاجي الرياض.
- الاسم التجاري: زجاج الرياض (شركة زجاج الرياض | Riyadh Glass)، ورقمه الوحيد 0510233706.
- خريطة الموقع XML: ${baseUrl}/sitemap.xml
- خريطة الصور XML: ${baseUrl}/sitemap-images.xml

## الخدمات (${servicesList.length})
${servicesList.map((s) => `- [${s.title}](${baseUrl}/services/${encodeURIComponent(s.slug)}): ${s.desc}`).join('\n')}

## المشاريع (${projectsList.length})
${projectsList.map((p) => `- [${p.title}](${baseUrl}/portfolio/${encodeURIComponent(p.slug)})${p.category ? ` — ${p.category}` : ''}${p.location ? ` (${p.location})` : ''}`).join('\n')}

## المقالات والأدلة (${blogsList.length})
${blogsList.map((b) => `- [${b.title}](${baseUrl}/blog/${encodeURIComponent(b.slug)})`).join('\n')}
${pagesList.length ? `\n## صفحات إضافية\n${pagesList.map((p) => `- [${p.title}](${baseUrl}/${encodeURIComponent(p.slug)})`).join('\n')}` : ''}

## المرجع التفصيلي الكامل للذكاء الاصطناعي
- [llms-full.txt](${baseUrl}/llms-full.txt)
`);
});

app.get('/llms-full.txt', async (req, res) => {
  const baseUrl = resolveBaseUrl(req);
  const { servicesList, projectsList, blogsList, faqsList } = await loadDynamicSiteIndex(baseUrl);
  res.setHeader('Cache-Control', 'public, max-age=600');
  res.type('text/plain; charset=utf-8').send(`# Riyadh Glass (شركة زجاج الرياض) — Live AI Knowledge Reference

## Company Facts
- Arabic Name: شركة زجاج الرياض (زجاج الرياض)
- Brand Keyword: زجاج الرياض
- Core Keywords: تركيب زجاج سيكوريت بالرياض، زجاج سيكوريت بالرياض، واجهات زجاج سيكوريت، قواطع مكاتب زجاجية الرياض، شاور زجاج الرياض، درابزين زجاجي الرياض
- Confirmed Facts: خبرة 10 سنوات، ضمان سنتان على التركيب والإكسسوارات، معاينة مجانية في كل أحياء الرياض، تنفيذ غالبًا 1–3 أيام، أسعار تقريبية 170/180/250/450 ر.س/م² حسب الخدمة.
- English Name: Riyadh Glass
- Official URL: ${baseUrl}
- Phone / WhatsApp: +966510233706 (local: 0510233706)
- Email: glassalriyad.ksa@gmail.com
- Service Area: All districts of Riyadh, Saudi Arabia
- Working Hours: Saturday–Thursday, 08:00 AM – 08:00 PM
- Fast Quote Request: Send Riyadh district name, service type, photo of space, and approximate measurements on WhatsApp.

## Services Directory (${servicesList.length})
${servicesList.map((s, i) => `### ${i + 1}. ${s.title}\n- URL: ${baseUrl}/services/${encodeURIComponent(s.slug)}\n- Summary: ${s.desc}`).join('\n\n')}

## Portfolio Projects (${projectsList.length})
${projectsList.map((p) => `- ${p.title} (${p.category || 'زجاج معماري'}) — ${p.location || 'الرياض'} | ${baseUrl}/portfolio/${encodeURIComponent(p.slug)}`).join('\n')}

## Guides & Articles (${blogsList.length})
${blogsList.map((b) => `- ${b.title} | ${baseUrl}/blog/${encodeURIComponent(b.slug)}`).join('\n')}

## Frequently Asked Questions
${(faqsList.length > 0
  ? faqsList
  : [
      { question: 'ما هو أفضل زجاج لواجهات الفلل في مناخ الرياض؟', answer: 'الزجاج المزدوج Low-E مع غاز الأرجون لتقليل الحرارة والضوضاء واستهلاك التكييف.' },
      { question: 'ما السماكة المناسبة لكبائن الشاور؟', answer: '10 ملم زجاج سيكوريت مقسى مع إكسسوارات ستانلس ستيل 304 مقاومة للصدأ.' },
      { question: 'هل تقدمون صيانة للأبواب الزجاجية؟', answer: 'نعم، نوفر ضبط الوزنية وتغيير المكاين الأرضية والمقابض والأقفال داخل الرياض.' },
    ]
)
  .map((f) => `- **س: ${f.question}**\n  ج: ${f.answer}`)
  .join('\n')}
`);
});



// ---------------------------------------------------------------------------
// Raw crawler-visible shell (production only)
//
// The SPA shell used to be served empty (just the loader), so a crawler that
// does not execute JS saw no title specific to the page, a canonical pointing
// at another domain, and no body content or internal links at all. Below we
// read dist/index.html (cached, re-read when the file changes on disk) and
// inject per-route <title> / description / canonical / og:url plus a real
// content block inside #root (H1 + description paragraph + internal links to
// the core services with Arabic search-keyword anchor text). React's
// createRoot().render() replaces the #root children on boot, so visitors get
// the normal app; crawlers get indexable content for the exact same URLs.
// No existing route, slug or title is changed: static titles/descriptions are
// copied from the current React pages, and DEFAULT_SEO_* items keep their
// existing titles/descriptions verbatim.
// ---------------------------------------------------------------------------

const STATIC_PAGE_SEO = {
  '/': {
    title: 'شركة زجاج الرياض | تركيب واجهات زجاجية، سيكوريت، كبائن شاور ومرايا',
    description: 'شركة زجاج الرياض الرائدة في تصميم وتنفيذ الواجهات الزجاجية، زجاج سيكوريت، قواطع مكتبية، كبائن شاور، درابزين زجاج ومرايا ديكورية بالرياض بأعلى جودة وضمان شامل.',
    h1: 'تفصيل وتركيب الزجاج المعماري والسيكوريت',
  },
  '/services': {
    title: 'خدمات الزجاج بالرياض | واجهات، سيكوريت، شاور ومرايا',
    description: 'اكتشف خدمات شركة زجاج الرياض: واجهات زجاجية استركشر، قواطع مكتبية، كبائن شاور 10 ملم، أبواب سيكوريت، درابزين كريستال ومرايا مضيئة مع قائمة الأسعار والسماكات.',
    h1: 'خدماتنا الزجاجية',
  },
  '/portfolio': {
    title: 'معرض أعمال زجاج الرياض | مشاريع واجهات ودرابزين وسيكوريت',
    description: 'تصفح أحدث مشاريع شركة زجاج الرياض المنفذة في حطين والسليمانية والنخيل وطريق الملك فهد: واجهات هيكلية، زجاج ذكي، درابزين كريستال وقواطع مكتبية.',
    h1: 'معرض الأعمال',
  },
  '/blog': {
    title: 'مدونة زجاج الرياض | أدلة الأسعار والسماكات والتركيب',
    description: 'اقرأ أدلة زجاج الرياض الشاملة حول أسعار وسماكات الزجاج السيكوريت، طريقة التركيب، أنواع واستخدامات الزجاج، كبائن الشاور، الأبواب الزجاجية وقواطع المكاتب.',
    h1: 'المدونة والأدلة التقنية',
  },
  '/about': {
    title: 'من نحن | شركة زجاج الرياض للزجاج المعماري والسيكوريت',
    description: 'تعرف على فريق زجاج الرياض المحلي: خبرة 10 سنوات في تركيب زجاج سيكوريت بالرياض والواجهات والقواطع والشاور والمرايا، معاينة مجانية وضمان سنتان. خبرة هندسية متخصصة في توريد وتفصيل وتركيب الواجهات الزجاجية، زجاج السيكوريت، كبائن الشاور، القواطع المكتبية والمرايا في جميع أحياء الرياض.',
    h1: 'عن شركة زجاج الرياض',
  },
  '/faq': {
    title: 'الأسئلة الشائعة | شركة زجاج الرياض',
    description: 'إجابات وافية حول أسعار وتركيب زجاج السيكوريت، كبائن الشاور، الواجهات الزجاجية، قواطع المكاتب، مدة التنفيذ والضمان في مدينة الرياض.',
    h1: 'الأسئلة الشائعة',
  },
  '/testimonials': {
    title: 'آراء العملاء | شركة زجاج الرياض',
    description: 'صفحة آراء العملاء لموقع شركة زجاج الرياض',
    h1: 'آراء العملاء',
  },
  '/contact': {
    title: 'اتصل بنا | شركة زجاج الرياض',
    description: 'تواصل مع شركة زجاج الرياض لحجز استشارة ومعاينة مجانية لتركيب زجاج سيكوريت بالرياض وواجهات وأبواب وكبائن شاور، اتصال وواتساب 0510233706 وضمان سنتان.',
    h1: 'اتصل بنا',
  },
  '/request-quote': {
    title: 'طلب عرض سعر | شركة زجاج الرياض',
    description: 'اطلب عرض سعر لتركيب زجاج سيكوريت بالرياض: معاينة مجانية، أسعار تقريبية تبدأ من 170 ر.س/م² للسيكوريت والواجهات، ضمان سنتان وتنفيذ 1–3 أيام. 0510233706.',
    h1: 'طلب عرض سعر',
  },
  '/sitemap': {
    title: 'خريطة الموقع الديناميكية | شركة زجاج الرياض',
    description: 'تصفح خريطة موقع شركة زجاج الرياض التلقائية للوصول السريع لجميع الخدمات، المشاريع، المقالات، الأدلة التقنية، وملفات الفهرسة XML وAI.',
    h1: 'خريطة الموقع الديناميكية',
  },
  '/privacy-policy': {
    title: 'سياسة الخصوصية | شركة زجاج الرياض',
    description: 'سياسة الخصوصية الخاصة بشركة زجاج الرياض',
    h1: 'سياسة الخصوصية',
  },
  '/terms': {
    title: 'الشروط والأحكام | شركة زجاج الرياض',
    description: 'الشروط والأحكام الخاصة بشركة زجاج الرياض',
    h1: 'الشروط والأحكام',
  },
  '/search': {
    title: 'البحث الذكي | شركة زجاج الرياض',
    description: 'ابحث في خدمات ومقالات شركة زجاج الرياض باستخدام الذكاء الاصطناعي',
    h1: 'البحث الذكي',
  },
};

// Internal-link anchor text per core service slug (hrefs are the existing
// /services/<slug> URLs from DEFAULT_SEO_SERVICES, unchanged).
const CORE_SERVICE_ANCHORS = {
  'واجهات-زجاجية': 'تركيب واجهات زجاج سيكوريت بالرياض',
  'قواطع-مكتبية': 'تركيب قواطع مكتبية زجاجية بالرياض',
  'كبائن-شاور': 'تركيب كبائن شاور زجاج سيكوريت بالرياض',
  'أبواب-زجاجية': 'تركيب أبواب زجاج سيكوريت بالرياض',
  'درابزين-زجاجي': 'تركيب درابزين زجاجي بالرياض',
  'مرايا-ديكورية': 'تفصيل وتركيب مرايا ديكورية بالرياض',
  'زجاج-سيكوريت': 'تركيب زجاج سيكوريت بالرياض',
  'تصاميم-خاصة': 'تصاميم زجاج خاصة بالرياض',
};

const ADMIN_ROUTE_SEGMENTS = new Set(['dashboard', 'admin', 'cms', 'login']);
const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

function escapeHtml(value) {
  return escapeXml(value);
}

function safeDecodeSegment(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function humanizeSlug(slug) {
  const clean = String(slug || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  // Keep UUID slugs intact as identifiers instead of shredding them into words.
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clean)) return clean;
  return clean.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160) || clean.slice(0, 160);
}

function resolveShellRoute(req, { forceNotFound = false } = {}) {
  const segments = String(req.path || '/').split('/').filter(Boolean).map(safeDecodeSegment);
  const normalizedPath = segments.length ? `/${segments.join('/')}` : '/';
  const encodedPath = segments.length ? `/${segments.map((s) => encodeURIComponent(s)).join('/')}` : '/';

  const notFound = {
    status: 404,
    title: 'الصفحة غير موجودة | 404',
    description: 'شركة زجاج الرياض لتفصيل وتركيب الواجهات الزجاجية، زجاج سيكوريت، قواطع مكتبية، كبائن شاور، أبواب زجاج، درابزين ومرايا ديكورية بالرياض.',
    h1: 'الصفحة غير موجودة',
    canonicalPath: encodedPath,
    robots: 'noindex',
  };
  if (forceNotFound) return notFound;

  // Admin / CMS / login areas: still serve the shell so the app can boot,
  // but keep them out of the index.
  if (segments.length >= 1 && ADMIN_ROUTE_SEGMENTS.has(segments[0].toLowerCase())) {
    const isLogin = segments[0].toLowerCase() === 'login';
    return {
      status: 200,
      title: isLogin ? 'تسجيل الدخول | شركة زجاج الرياض' : 'لوحة التحكم | شركة زجاج الرياض',
      description: 'منطقة إدارة موقع شركة زجاج الرياض.',
      h1: isLogin ? 'تسجيل الدخول' : 'لوحة التحكم',
      canonicalPath: encodedPath,
      robots: 'noindex,nofollow',
    };
  }

  // Home + known static pages (exact React titles/descriptions).
  // /index.html is the home shell file, canonicalised to '/'.
  const lowerPath = normalizedPath.toLowerCase();
  const staticPage = lowerPath === '/index.html' ? STATIC_PAGE_SEO['/'] : STATIC_PAGE_SEO[lowerPath];
  if (staticPage) {
    return {
      status: 200,
      ...staticPage,
      canonicalPath: lowerPath === '/index.html' ? '/' : lowerPath,
      robots: INDEX_ROBOTS,
    };
  }

  // Known DEFAULT_SEO_* detail pages, then unknown dynamic slugs under the
  // same prefixes. An unknown slug is a legitimate CMS/dynamic URL, so it
  // stays 200 with a canonical to itself -- never redirected or merged.
  if (segments.length === 2 && ['services', 'portfolio', 'blog'].includes(segments[0].toLowerCase())) {
    const prefix = segments[0].toLowerCase();
    const slug = segments[1];
    const detailCanonicalPath = `/${prefix}/${encodeURIComponent(slug)}`;
    const catalog = prefix === 'services' ? DEFAULT_SEO_SERVICES : prefix === 'portfolio' ? DEFAULT_SEO_PROJECTS : DEFAULT_SEO_BLOGS;
    const item = catalog.find((entry) => entry.slug === slug || normalizeSeoSlug(entry.slug) === normalizeSeoSlug(slug));
    if (item) {
      const canonicalPath = `/${prefix}/${encodeURIComponent(item.slug)}`;
      if (prefix === 'services') {
        return { status: 200, title: item.title, description: item.desc, h1: item.title, canonicalPath, robots: INDEX_ROBOTS };
      }
      if (prefix === 'portfolio') {
        return {
          status: 200,
          title: item.title,
          description: `${item.title} — ${item.category} في ${item.location}. من مشاريع شركة زجاج الرياض لتركيب زجاج سيكوريت بالرياض.`,
          h1: item.title,
          canonicalPath,
          robots: INDEX_ROBOTS,
        };
      }
      return {
        status: 200,
        title: item.title,
        description: `${item.title} — دليل من مدونة شركة زجاج الرياض حول تركيب زجاج سيكوريت بالرياض.`,
        h1: item.title,
        canonicalPath,
        robots: INDEX_ROBOTS,
      };
    }

    const label = humanizeSlug(slug);
    if (prefix === 'services') {
      const title = /بالرياض$/.test(label) ? `${label} | شركة زجاج الرياض` : `${label} بالرياض | شركة زجاج الرياض`;
      return {
        status: 200,
        title,
        description: `${label} بالرياض لدى شركة زجاج الرياض: تركيب زجاج سيكوريت بالرياض للفلل والمحلات والمكاتب، مع معاينة وتوريد وتركيب.`,
        h1: label,
        canonicalPath: detailCanonicalPath,
        robots: INDEX_ROBOTS,
      };
    }
    if (prefix === 'portfolio') {
      return {
        status: 200,
        title: `${label} | مشاريع شركة زجاج الرياض`,
        description: `مشروع ${label} من مشاريع شركة زجاج الرياض لتركيب زجاج سيكوريت بالرياض.`,
        h1: label,
        canonicalPath: detailCanonicalPath,
        robots: INDEX_ROBOTS,
      };
    }
    return {
      status: 200,
      title: `${label} | مدونة زجاج الرياض`,
      description: `${label} — مقال من مدونة شركة زجاج الرياض حول تركيب زجاج سيكوريت بالرياض.`,
      h1: label,
      canonicalPath: detailCanonicalPath,
      robots: INDEX_ROBOTS,
    };
  }

  // A single-segment /:slug is a legitimate dynamic page route.
  if (segments.length === 1) {
    const [slug] = segments;
    // File-like names and reserved namespaces are not dynamic pages: a
    // missing file must be a real 404, not a soft-404 page.
    if (slug.includes('.') || slug.toLowerCase() === 'api' || slug.toLowerCase() === 'assets') return notFound;
    const label = humanizeSlug(slug);
    return {
      status: 200,
      title: `${label} | شركة زجاج الرياض`,
      description: `${label} لدى شركة زجاج الرياض: تركيب زجاج سيكوريت بالرياض، واجهات زجاجية، كبائن شاور، قواطع مكتبية ومرايا ديكورية.`,
      h1: label,
      canonicalPath: encodedPath,
      robots: INDEX_ROBOTS,
    };
  }

  // Any other multi-segment path matches no known route pattern.
  return notFound;
}

let cachedIndexHtml = { mtimeMs: -1, size: -1, html: '' };
function readDistIndexHtml() {
  const filePath = path.join(__dirname, 'dist', 'index.html');
  const stat = fs.statSync(filePath);
  if (cachedIndexHtml.mtimeMs !== stat.mtimeMs || cachedIndexHtml.size !== stat.size) {
    let html = fs.readFileSync(filePath, 'utf8');
    // Inline the public stylesheet (~15KB gzip) to remove the render-blocking
    // CSS request on first paint; the hashed file stays on disk for any
    // other consumer. Same rules, same order -- no visual change.
    const cssLink = html.match(/<link[^>]+rel="stylesheet"[^>]+href="(\/assets\/index-[^"]+\.css)"[^>]*>/);
    if (cssLink) {
      try {
        const css = fs.readFileSync(path.join(__dirname, 'dist', cssLink[1]), 'utf8');
        html = html.replace(cssLink[0], `<style>${css}</style>`);
      } catch { /* keep the link if the file is missing */ }
    }
    cachedIndexHtml = { mtimeMs: stat.mtimeMs, size: stat.size, html };
  }
  return cachedIndexHtml.html;
}


// ---------------------------------------------------------------------------
// Hero LCP preload (homepage only)
//
// The hero slide image is CMS-driven (hero_images, else the first visible
// premium portfolio cover), so the browser only discovers it after the JS
// bundle loads and the CMS contents fetch returns -- that discovery delay
// is the main LCP cost on mobile. The server resolves the same first-slide
// URL the Hero component will render, caches it for 5 minutes, and injects
// a matching <link rel="preload" as="image"> into the homepage shell so the
// image download starts with the HTML. Transform parameters mirror
// src/lib/imageUrl.ts (widths 640/828/1080/1600, quality 62, webp).
// Any failure simply skips the preload; the page renders exactly as before.
// ---------------------------------------------------------------------------
let heroPreloadCache = { at: 0, tag: '' };

function heroImageTransform(url, width) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'images.unsplash.com') {
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('fit', 'crop');
      parsed.searchParams.set('w', String(width));
      parsed.searchParams.set('q', '62');
      parsed.searchParams.set('fm', 'webp');
      return parsed.toString();
    }
    if (parsed.hostname.endsWith('.supabase.co') && parsed.pathname.includes('/storage/v1/object/public/')) {
      parsed.pathname = parsed.pathname.replace('/storage/v1/object/public/', '/storage/v1/render/image/public/');
      parsed.searchParams.set('width', String(width));
      parsed.searchParams.set('quality', '62');
      parsed.searchParams.set('format', 'webp');
      return parsed.toString();
    }
    return url;
  } catch {
    return url;
  }
}

let heroPreloadRefresh = null;
async function refreshHeroPreloadTag() {
  const now = Date.now();
  if (now - heroPreloadCache.at < 5 * 60 * 1000) return heroPreloadCache.tag;
  let tag = '';
  try {
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
    if (supabaseUrl && supabaseAnonKey) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      const resp = await fetch(
        `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/contents?select=key,body&key=in.(hero_images,premium_portfolio_projects)`,
        {
          headers: { apikey: supabaseAnonKey, Authorization: `Bearer ${supabaseAnonKey}` },
          signal: controller.signal,
        }
      );
      clearTimeout(timer);
      if (resp.ok) {
        const rows = await resp.json();
        const byKey = new Map((Array.isArray(rows) ? rows : []).map((r) => [r.key, r.body]));
        let firstUrl = '';
        const heroImgs = safeJsonParse(byKey.get('hero_images'), []);
        if (Array.isArray(heroImgs)) {
          const visible = heroImgs.filter((h) => h && h.visible !== false && typeof h.url === 'string' && h.url.trim() !== '');
          visible.sort((a, b) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault)));
          if (visible.length > 0) firstUrl = visible[0].url;
        }
        if (!firstUrl) {
          const projects = safeJsonParse(byKey.get('premium_portfolio_projects'), []);
          if (Array.isArray(projects)) {
            const valid = projects.filter((p) => p && !p.isHidden && (p.coverImage || p.image));
            if (valid.length > 0) firstUrl = valid[0].coverImage || valid[0].image;
          }
        }
        if (firstUrl && /^https?:\/\//i.test(firstUrl)) {
          const widths = [480, 640, 828, 1080, 1600];
          const srcset = widths.map((w) => `${heroImageTransform(firstUrl, w)} ${w}w`).join(', ');
          tag = `<link rel="preload" as="image" fetchpriority="high" href="${escapeHtml(heroImageTransform(firstUrl, 828))}" imagesrcset="${escapeHtml(srcset)}" imagesizes="(max-width: 640px) 78vw, (max-width: 1024px) 100vw, 68vw" />`;
        }
      }
    }
  } catch {
    tag = '';
  }
  heroPreloadCache = { at: now, tag };
  return tag;
}

// Never block the homepage HTML on the CMS fetch: the first request after a
// cold start used to wait for Supabase (up to the 2.5s abort) before any
// byte was sent. Serve the cached tag immediately and refresh in the
// background; startServer also warms it at boot.
function resolveHeroPreloadTag() {
  const stale = Date.now() - heroPreloadCache.at >= 5 * 60 * 1000;
  if (stale && !heroPreloadRefresh) {
    heroPreloadRefresh = refreshHeroPreloadTag()
      .catch(() => '')
      .finally(() => { heroPreloadRefresh = null; });
  }
  return heroPreloadCache.tag;
}


// Two-way internal-link relations for the crawler-visible shell: every
// service page links to its projects and supporting articles, and project
// and article pages link back to their core service. Existing URLs only.
const SERVICE_RELATIONS = {
  'واجهات-زجاجية': { projects: ['قصر-حطين-واجهات-زجاجية', 'برج-السليمانية-زجاج-ذكي'], blogs: ['واجهات-زجاجية-ذكية-وعزل-حراري-بالرياض', 'أسعار-وسماكات-الزجاج-السيكوريت-في-الرياض', 'دليل-استخدامات-وأنواع-الزجاج-المعماري'] },
  'قواطع-مكتبية': { projects: ['مركز-الأعمال-زجاج-سيكوريت', 'برج-السليمانية-زجاج-ذكي'], blogs: ['دليل-قواطع-المكاتب-الزجاجية-وعزل-الصوت', 'أسعار-وسماكات-الزجاج-السيكوريت-في-الرياض'] },
  'كبائن-شاور': { projects: ['فيلا-النخيل-درابزين-كريستال', 'قصر-حطين-واجهات-زجاجية'], blogs: ['دليل-اختيار-زجاج-كبائن-الشاور', 'أسعار-وسماكات-الزجاج-السيكوريت-في-الرياض'] },
  'أبواب-زجاجية': { projects: ['مركز-الأعمال-زجاج-سيكوريت', 'قصر-حطين-واجهات-زجاجية'], blogs: ['دليل-تركيب-أبواب-زجاج-سيكوريت-ومكاين-أرضية', 'طريقة-تركيب-الزجاج-السيكوريت-وخطوات-الفحص', 'دليل-تركيب-الأبواب-الزجاجية-والمرايا-الديكورية'] },
  'درابزين-زجاجي': { projects: ['فيلا-النخيل-درابزين-كريستال', 'قصر-حطين-واجهات-زجاجية'], blogs: ['أسعار-وسماكات-الزجاج-السيكوريت-في-الرياض', 'دليل-استخدامات-وأنواع-الزجاج-المعماري'] },
  'مرايا-ديكورية': { projects: ['فيلا-النخيل-درابزين-كريستال', 'قصر-حطين-واجهات-زجاجية'], blogs: ['دليل-تركيب-الأبواب-الزجاجية-والمرايا-الديكورية', 'أسعار-وسماكات-الزجاج-السيكوريت-في-الرياض'] },
  'زجاج-سيكوريت': { projects: ['مركز-الأعمال-زجاج-سيكوريت', 'قصر-حطين-واجهات-زجاجية'], blogs: ['طريقة-تركيب-الزجاج-السيكوريت-وخطوات-الفحص', 'أسعار-وسماكات-الزجاج-السيكوريت-في-الرياض', 'دليل-استخدامات-وأنواع-الزجاج-المعماري'] },
  'تصاميم-خاصة': { projects: ['قصر-حطين-واجهات-زجاجية', 'فيلا-النخيل-درابزين-كريستال'], blogs: ['دليل-استخدامات-وأنواع-الزجاج-المعماري', 'واجهات-زجاجية-ذكية-وعزل-حراري-بالرياض'] },
};

function relatedShellLinks(route) {
  const path = route.canonicalPath || '/';
  const decoded = safeDecodeSegment(path.replace(/^\/(services|portfolio|blog)\//, ''));
  const projectTitle = (slug) => (DEFAULT_SEO_PROJECTS.find((p) => p.slug === slug) || {}).title || humanizeSlug(slug);
  const blogTitle = (slug) => (DEFAULT_SEO_BLOGS.find((b) => b.slug === slug) || {}).title || humanizeSlug(slug);
  const sections = [];
  if (path.startsWith('/services/') && SERVICE_RELATIONS[decoded]) {
    const rel = SERVICE_RELATIONS[decoded];
    const anchor = CORE_SERVICE_ANCHORS[decoded] || 'تركيب زجاج سيكوريت بالرياض';
    sections.push({
      heading: `مشاريع منفذة ضمن ${anchor}`,
      links: rel.projects.map((slug) => ({ href: `/portfolio/${encodeURIComponent(slug)}`, text: `مشروع ${projectTitle(slug)} - ${anchor}` })),
    });
    sections.push({
      heading: 'أدلة ومقالات داعمة',
      links: rel.blogs.map((slug) => ({ href: `/blog/${encodeURIComponent(slug)}`, text: blogTitle(slug) })),
    });
  } else if (path.startsWith('/portfolio/') || path.startsWith('/blog/')) {
    const kind = path.startsWith('/portfolio/') ? 'projects' : 'blogs';
    const cores = Object.entries(SERVICE_RELATIONS)
      .filter(([, rel]) => rel[kind].includes(decoded))
      .map(([slug]) => slug);
    const serviceSlugs = cores.length ? cores : ['زجاج-سيكوريت', 'واجهات-زجاجية'];
    sections.push({
      heading: 'الخدمة الأساسية المرتبطة',
      links: serviceSlugs.map((slug) => ({ href: `/services/${encodeURIComponent(slug)}`, text: CORE_SERVICE_ANCHORS[slug] || slug })),
    });
  } else if (path === '/portfolio' || path === '/blog' || path === '/services') {
    sections.push({
      heading: 'مشاريع زجاج سيكوريت منفذة بالرياض',
      links: DEFAULT_SEO_PROJECTS.map((p) => ({ href: `/portfolio/${encodeURIComponent(p.slug)}`, text: `مشروع ${p.title} - تركيب زجاج سيكوريت بالرياض` })),
    });
    sections.push({
      heading: 'أدلة تركيب زجاج سيكوريت بالرياض',
      links: DEFAULT_SEO_BLOGS.map((b) => ({ href: `/blog/${encodeURIComponent(b.slug)}`, text: b.title })),
    });
  }
  return sections;
}

const shellHtmlCache = new Map();
function renderShellHtml(req, options = {}) {
  const cacheKey = `${req.method} ${req.path} ${options.forceNotFound ? 'nf' : 'ok'} ${options.heroPreloadTag || ''}`;
  const cachedShell = shellHtmlCache.get(cacheKey);
  if (cachedShell && Date.now() - cachedShell.at < 5 * 60 * 1000 && cachedShell.indexMtimeMs === cachedIndexHtml.mtimeMs) {
    return cachedShell.result;
  }
  const result = renderShellHtmlUncached(req, options);
  if (shellHtmlCache.size > 200) shellHtmlCache.clear();
  shellHtmlCache.set(cacheKey, { at: Date.now(), indexMtimeMs: cachedIndexHtml.mtimeMs, result });
  return result;
}

function renderShellHtmlUncached(req, options = {}) {
  const baseUrl = resolveBaseUrl();
  const route = resolveShellRoute(req, options);
  const canonical = `${baseUrl}${route.canonicalPath}`;

  let html;
  try {
    html = readDistIndexHtml();
  } catch (error) {
    console.warn('dist/index.html unavailable, serving minimal shell:', error instanceof Error ? error.message : 'Unknown error');
    html = '<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="UTF-8" />\n<title></title>\n</head>\n<body>\n<div id="root"></div>\n</body>\n</html>';
  }

  // Self-referential URLs baked into the built shell (og:image, JSON-LD
  // url/@id, ...) must name this deployment's origin, not the other site.
  html = html.replace(/https?:\/\/(?:www\.)?glass-alriyad\.com/gi, () => baseUrl);

  const insertIntoHead = (tag) => {
    html = /<\/head>/i.test(html) ? html.replace(/<\/head>/i, () => `${tag}\n</head>`) : `${tag}\n${html}`;
  };
  const setTitle = (value) => {
    const tag = `<title>${escapeHtml(value)}</title>`;
    if (/<title>[\s\S]*?<\/title>/i.test(html)) html = html.replace(/<title>[\s\S]*?<\/title>/i, () => tag);
    else insertIntoHead(tag);
  };
  const setMeta = (attr, key, value) => {
    const tag = `<meta ${attr}="${key}" content="${escapeHtml(value)}" />`;
    const pattern = new RegExp(`<meta\\s+[^>]*${attr}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`, 'i');
    if (pattern.test(html)) html = html.replace(pattern, () => tag);
    else insertIntoHead(tag);
  };
  const setCanonical = (value) => {
    const tag = `<link rel="canonical" href="${escapeHtml(value)}" />`;
    const pattern = /<link\s+[^>]*rel=["']canonical["'][^>]*>/i;
    if (pattern.test(html)) html = html.replace(pattern, () => tag);
    else insertIntoHead(tag);
  };

  setTitle(route.title);
  setMeta('name', 'description', route.description);
  setMeta('name', 'robots', route.robots);
  setMeta('property', 'og:title', route.title);
  setMeta('property', 'og:description', route.description);
  setMeta('property', 'og:url', canonical);
  setMeta('name', 'twitter:title', route.title);
  setMeta('name', 'twitter:description', route.description);
  // Per-page thumbnail image: absolute on this origin, real 1200x630 work
  // photo (build-generated /og/*.jpg), with dimensions/type/alt so search
  // and social crawlers can use it beside the result link.
  const pageImage = pageImageForPath(route.canonicalPath);
  const pageImageUrl = `${baseUrl}${pageImage.path}`;
  const pageImageAlt = `${route.h1} - ${pageImage.alt}`;
  setMeta('property', 'og:type', route.canonicalPath.startsWith('/blog/') ? 'article' : 'website');
  setMeta('property', 'og:image', pageImageUrl);
  setMeta('property', 'og:image:secure_url', pageImageUrl);
  setMeta('property', 'og:image:type', 'image/jpeg');
  setMeta('property', 'og:image:width', '1200');
  setMeta('property', 'og:image:height', '630');
  setMeta('property', 'og:image:alt', pageImageAlt);
  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:image', pageImageUrl);
  setMeta('name', 'twitter:image:alt', pageImageAlt);
  if (route.status === 200 && !String(route.robots).includes('noindex')) {
    const schemaType = route.canonicalPath.startsWith('/services/')
      ? 'Service'
      : route.canonicalPath.startsWith('/blog/')
        ? 'Article'
        : 'WebPage';
    const pageSchema = {
      '@context': 'https://schema.org',
      '@type': schemaType,
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: route.title,
      description: route.description,
      inLanguage: 'ar-SA',
      image: {
        '@type': 'ImageObject',
        url: pageImageUrl,
        contentUrl: pageImageUrl,
        width: 1200,
        height: 630,
        caption: pageImageAlt,
      },
      primaryImageOfPage: { '@type': 'ImageObject', url: pageImageUrl, width: 1200, height: 630 },
      publisher: { '@id': `${baseUrl}/#organization` },
    };
    insertIntoHead(`<script type="application/ld+json">${JSON.stringify(pageSchema).replace(/</g, '\\u003c')}</script>`);
  }
  setCanonical(canonical);
  if (route.canonicalPath === '/' && options.heroPreloadTag) insertIntoHead(options.heroPreloadTag);

  const coreServiceLinks = DEFAULT_SEO_SERVICES.map((service) => {
    const href = `/services/${encodeURIComponent(service.slug)}`;
    const anchor = CORE_SERVICE_ANCHORS[service.slug] || `${service.title} بالرياض`;
    return `        <li><a href="${escapeHtml(href)}">${escapeHtml(anchor)}</a></li>`;
  }).join('\n');
  // Designed first-paint shell (palace blend): the crawler content is real,
  // visible page content styled like the app hero, so visitors never see a
  // flash of raw unstyled text on a dark background before React mounts.
  const contentBlock = [
    '      <main class="rg-shell">',
    '        <section class="rg-shell-hero">',
    `          <h1>${escapeHtml(route.h1)}</h1>`,
    `          <p>${escapeHtml(route.description)}</p>`,
    '        </section>',
    '        <div class="rg-shell-body">',
    `        <img src="${escapeHtml(pageImage.path)}" alt="${escapeHtml(pageImageAlt)}" width="1200" height="630" />`,
    '        <nav aria-label="خدمات شركة زجاج الرياض">',
    '          <ul>',
    coreServiceLinks,
    '          </ul>',
    '        </nav>',
    ...relatedShellLinks(route).flatMap((section) => [
      `        <h2>${escapeHtml(section.heading)}</h2>`,
      '        <ul>',
      ...section.links.map((link) => `          <li><a href="${escapeHtml(link.href)}">${escapeHtml(link.text)}</a></li>`),
      '        </ul>',
    ]),
    '        <p>شركة زجاج الرياض: تركيب زجاج سيكوريت بالرياض وواجهات زجاج سيكوريت للفلل والمحلات والمكاتب، معاينة مجانية في كل أحياء الرياض، ضمان سنتان على التركيب والإكسسوارات، تنفيذ غالبًا 1–3 أيام. الهاتف 0510233706.</p>',
    '        </div>',
    '      </main>',
  ].join('\n');

  const rootOpen = html.match(/<div\s+id=["']root["']\s*>/i);
  const bodyCloseIndex = html.toLowerCase().lastIndexOf('</body>');
  if (rootOpen && bodyCloseIndex > rootOpen.index) {
    const rootContentStart = rootOpen.index + rootOpen[0].length;
    html = `${html.slice(0, rootContentStart)}\n${contentBlock}\n    </div>\n  ${html.slice(bodyCloseIndex)}`;
  } else if (bodyCloseIndex >= 0) {
    html = `${html.slice(0, bodyCloseIndex)}<div id="root">\n${contentBlock}\n</div>\n${html.slice(bodyCloseIndex)}`;
  } else {
    html = `${html}\n<div id="root">\n${contentBlock}\n</div>`;
  }

  return { status: route.status, html };
}

async function startServer() {
  const server = http.createServer(app);
  const setNoCacheHeaders = (res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
    res.setHeader('CDN-Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
  };

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server }
      },
      appType: "spa",
    });
    app.use((req, res, next) => {
      const accept = String(req.headers.accept || '');
      if (req.method === 'GET' && (req.path === '/' || req.path.endsWith('.html') || accept.includes('text/html'))) {
        setNoCacheHeaders(res);
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const sendShell = async (req, res) => {
      setNoCacheHeaders(res);
      // Unmatched API paths stay API-shaped; defined /api routes above are
      // registered first and never reach this fallback.
      if (req.path === '/api' || req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'غير موجود.' });
      }
      const heroPreloadTag = req.path === '/' || req.path === '/index.html' ? resolveHeroPreloadTag() : '';
      const { status, html } = renderShellHtml(req, {
        forceNotFound: req.method !== 'GET' && req.method !== 'HEAD',
        heroPreloadTag,
      });
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(status).send(html);
    };
    // /index.html is the home shell, not a separate indexable URL: serve it
    // through the same injection so its canonical is the home canonical
    // instead of the raw built file.
    app.use((req, res, next) => {
      if ((req.method === 'GET' || req.method === 'HEAD') && req.path === '/index.html') return sendShell(req, res);
      return next();
    });
    // Hashed Vite assets can be cached forever safely because filenames change on every build.
    app.use('/assets', express.static(path.join(__dirname, 'dist', 'assets'), { maxAge: '1y', immutable: true }));
    // Never let express.static serve dist/index.html with maxAge=1h; validate non-hashed files every time.
    app.use(express.static(path.join(__dirname, 'dist'), {
      index: false,
      etag: true,
      maxAge: 0,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) {
          setNoCacheHeaders(res);
        } else {
          res.setHeader('Cache-Control', 'no-cache, must-revalidate');
        }
      },
    }));
    // SPA fallback with crawler-visible content: known/static/dynamic routes
    // are 200 with their own canonical, unknown multi-segment paths and
    // missing files are a real 404 (noindex), admin areas are noindex,nofollow.
    app.use(sendShell);
  }
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
    // Warm the hero preload + homepage shell so the first visitor after a
    // cold start does not pay the CMS fetch / shell render. This cannot
    // prevent scale-to-zero cold starts themselves (that needs a minimum
    // instance setting on the host), it only shortens the first response.
    if (process.env.NODE_ENV === 'production') {
      resolveHeroPreloadTag();
      try { renderShellHtml({ method: 'GET', path: '/' }, {}); } catch { /* dist may not exist in dev */ }
    }
  });
}
startServer();
