import express from 'express';
import http from 'http';
import compression from 'compression';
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
app.use(express.json({ limit: '8mb' }));

function resolveBaseUrl(req) {
  if (process.env.PUBLIC_SITE_URL || process.env.APP_URL) {
    return String(process.env.PUBLIC_SITE_URL || process.env.APP_URL).replace(/\/$/, '');
  }
  const proto = req.headers['x-forwarded-proto']?.toString().split(',')[0].trim() || req.protocol || 'https';
  const host = req.headers['x-forwarded-host']?.toString().split(',')[0].trim() || req.get('host');
  return host ? `${proto}://${host}` : 'https://glass-alriyad.com';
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
  if (/Missing GEMINI_API_KEY/i.test(message)) return res.status(503).json({ error: 'خدمة الذكاء الاصطناعي غير مهيأة بعد.' });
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
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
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
  ].forEach((r) => upsertEntry(`${baseUrl}${r.path}`, { priority: r.priority, changefreq: r.changefreq }));

  // Ensure default catalog URLs always appear
  DEFAULT_SEO_SERVICES.forEach((s) =>
    upsertEntry(`${baseUrl}/services/${encodeURIComponent(s.slug)}`, { priority: '0.92', changefreq: 'weekly' })
  );
  DEFAULT_SEO_PROJECTS.forEach((p) =>
    upsertEntry(`${baseUrl}/portfolio/${encodeURIComponent(p.slug)}`, { priority: '0.82', changefreq: 'monthly' })
  );
  DEFAULT_SEO_BLOGS.forEach((b) =>
    upsertEntry(`${baseUrl}/blog/${encodeURIComponent(b.slug)}`, { priority: '0.78', changefreq: 'monthly' })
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
              if (!service || service.seoNoIndex || service.isHidden) continue;
              const slug = normalizeSeoSlug(service.slug || service.title);
              if (!slug) continue;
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
              if (!project || project.seoNoIndex || project.isHidden) continue;
              const slug = normalizeSeoSlug(project.slug || project.id || project.title);
              if (!slug) continue;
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
              if (!post || post.seoNoIndex || post.isHidden) continue;
              const slug = normalizeSeoSlug(post.slug || post.title);
              if (!slug) continue;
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
- Arabic Name: شركة زجاج الرياض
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
    app.use((req, res) => {
      setNoCacheHeaders(res);
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }
  server.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));
}
startServer();
