import type { Content } from '../pages/dashboard/types';
import { safeParseJson } from './safeJson';

export interface SiteSettings {
  companyName?: string;
  phoneNumber?: string;
  whatsappNumber?: string;
  email?: string;
  address?: string;
  addressDetails?: string;
  workingHours?: string;
  workingHoursFriday?: string;
  logoUrl?: string;
  faviconUrl?: string;
  defaultMetaTitle?: string;
  defaultMetaDescription?: string;
  defaultKeywords?: string;
  ogImage?: string;
  twitterUrl?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  socialLinks?: Record<string, string>;
  [key: string]: unknown;
}

function arrayKeyValueToObject(value: unknown): Record<string, unknown> {
  if (!Array.isArray(value)) return {};
  return value.reduce<Record<string, unknown>>((acc, item) => {
    if (item && typeof item === 'object' && 'key' in item) {
      const row = item as { key: string; value?: unknown };
      acc[row.key] = row.value;
    }
    return acc;
  }, {});
}

function asRecord(value: unknown): Record<string, unknown> {
  if (Array.isArray(value)) {
    // Key/value rows ([{key, value}]) become a plain object; a single-row
    // array ([{...fields}]) unwraps to that row.
    if (value.some((item) => item && typeof item === 'object' && 'key' in item)) {
      return arrayKeyValueToObject(value);
    }
    const first = value.find((item) => item && typeof item === 'object');
    return (first as Record<string, unknown>) || {};
  }
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function firstNonEmpty(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value;
  }
  return undefined;
}

// seo_settings is saved by ContentManager as an object
// {defaultMetaTitle, defaultMetaDescription, defaultKeywords, ogImage},
// but older saves (and the CMS defaults) are a one-row array
// [{title, description, keywords, ogImage}]. Accept both so previously
// saved values are never lost.
function normalizeSeoSettings(value: unknown): Record<string, unknown> {
  const raw = asRecord(value);
  const { title, description, keywords, ...rest } = raw;
  return {
    ...rest,
    defaultMetaTitle: firstNonEmpty(raw.defaultMetaTitle, title),
    defaultMetaDescription: firstNonEmpty(raw.defaultMetaDescription, description),
    defaultKeywords: firstNonEmpty(raw.defaultKeywords, keywords),
    ogImage: firstNonEmpty(raw.ogImage),
  };
}

// social_links is saved by ContentManager as an object
// {platform: url}, but older saves (and the CMS defaults) are an array
// [{platform, url, icon}]. Accept both.
function normalizeSocialLinks(value: unknown): Record<string, string> {
  const links: Record<string, string> = {};
  if (Array.isArray(value)) {
    for (const item of value) {
      if (!item || typeof item !== 'object') continue;
      const row = item as { platform?: unknown; url?: unknown };
      if (typeof row.platform === 'string' && row.platform.trim() && typeof row.url === 'string' && row.url.trim()) {
        links[row.platform.trim().toLowerCase()] = row.url;
      }
    }
    return links;
  }
  if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      // Values are url strings, or {url, icon} when an icon was kept.
      const url =
        typeof entry === 'string'
          ? entry
          : entry && typeof entry === 'object'
            ? (entry as { url?: unknown }).url
            : undefined;
      if (typeof url !== 'string' || !url.trim()) continue;
      // Accept both {twitter: url} and {twitterUrl: url} shapes.
      const platform = key.replace(/Url$/, '').toLowerCase();
      links[platform] = url;
    }
  }
  return links;
}

export function getSiteSettings(contents: Content[]): SiteSettings {
  const getBody = (key: string) => contents.find((c) => c.key === key)?.body;

  const site = asRecord(safeParseJson<unknown>(getBody('site_settings'), {}));
  const company = asRecord(safeParseJson<unknown>(getBody('company_info'), {}));
  const seo = normalizeSeoSettings(safeParseJson<unknown>(getBody('seo_settings'), {}));
  const socials = normalizeSocialLinks(safeParseJson<unknown>(getBody('social_links'), {}));

  const socialLinks: Record<string, string> = {
    ...(typeof site.socialLinks === 'object' && site.socialLinks
      ? normalizeSocialLinks(site.socialLinks)
      : {}),
    ...socials,
  };
  // SiteSettings saves twitterUrl/instagramUrl/facebookUrl inside
  // site_settings; fold them in so consumers of socialLinks (SEO sameAs)
  // see them too.
  for (const platform of ['twitter', 'instagram', 'facebook'] as const) {
    const url = firstNonEmpty(site[`${platform}Url`]);
    if (url) socialLinks[platform] = url;
  }

  return {
    ...company,
    ...seo,
    ...site,
    // Empty strings saved in one place must not wipe values saved in the
    // other (site_settings vs seo_settings); site_settings wins when set.
    defaultMetaTitle: firstNonEmpty(site.defaultMetaTitle, seo.defaultMetaTitle, 'شركة زجاج الرياض | تركيب زجاج سيكوريت وواجهات بالرياض'),
    defaultMetaDescription: firstNonEmpty(site.defaultMetaDescription, seo.defaultMetaDescription, 'تركيب زجاج سيكوريت بالرياض وواجهات زجاج سيكوريت وأبواب وكبائن شاور وقواطع مكتبية ودرابزين ومرايا، معاينة مجانية وضمان سنتان على التركيب والإكسسوارات. للتواصل 0510233706.'),
    defaultKeywords: firstNonEmpty(site.defaultKeywords, seo.defaultKeywords, 'تركيب زجاج سيكوريت بالرياض, زجاج سيكوريت بالرياض, واجهات زجاج سيكوريت, أبواب زجاج سيكوريت, كبائن شاور, قواطع مكتبية زجاجية, درابزين زجاجي, مرايا ديكورية الرياض'),
    ogImage: firstNonEmpty(site.ogImage, seo.ogImage),
    twitterUrl: firstNonEmpty(site.twitterUrl, socialLinks.twitter),
    instagramUrl: firstNonEmpty(site.instagramUrl, socialLinks.instagram),
    facebookUrl: firstNonEmpty(site.facebookUrl, socialLinks.facebook),
    companyName: String(site.companyName ?? company.companyName ?? company.name ?? 'زجاج الرياض'),
    phoneNumber: String(site.phoneNumber ?? company.phoneNumber ?? company.phone ?? '0510233706'),
    whatsappNumber: String(site.whatsappNumber ?? company.whatsappNumber ?? company.whatsapp ?? site.phoneNumber ?? company.phone ?? '966510233706'),
    email: String(site.email ?? company.email ?? 'glassalriyad.ksa@gmail.com'),
    address: String(site.address ?? company.address ?? 'الرياض، المملكة العربية السعودية'),
    addressDetails: String(site.addressDetails ?? company.address_details ?? 'توريد وتركيب في جميع أحياء مدينة الرياض'),
    workingHours: String(site.workingHours ?? company.working_hours ?? 'طوال أيام الأسبوع لاستقبال الطلبات والاستفسارات'),
    workingHoursFriday: String(site.workingHoursFriday ?? company.working_hours_friday ?? ''),
    socialLinks
  };
}

export function normalizePhoneForHref(value?: string) {
  if (!value) return '';
  return value.replace(/[^0-9+]/g, '');
}

export function normalizeWhatsAppNumber(value?: string) {
  if (!value) return '';
  return value.replace(/\D/g, '');
}
