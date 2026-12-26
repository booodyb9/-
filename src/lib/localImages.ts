// Build-time resized variants of the bundled photos (vite-imagetools/sharp).
// The originals in src/assets/images are ~750-950KB each and cannot be
// replaced through the GitHub connector (binary push is rejected), so the
// build generates small WebP copies instead: cards download a ~400-640px
// variant (~15-45KB) instead of the full 1000px JPEG (~80-130KB live).
// Same photos, same framing; only bytes change.

import qasrHittinImg from '../assets/images/portfolio_qasr_hittin_1798206860978.jpg?w=640&format=webp&quality=68';
import qasrHittinSrcSet from '../assets/images/portfolio_qasr_hittin_1798206860978.jpg?w=400;640;828;1000&format=webp&quality=68&as=srcset';
import serviceFacadesImg from '../assets/images/service_facades_1798206861288.jpg?w=640&format=webp&quality=68';
import serviceFacadesSrcSet from '../assets/images/service_facades_1798206861288.jpg?w=400;640;828;1000&format=webp&quality=68&as=srcset';
import serviceRailingsImg from '../assets/images/service_railings_1798206859277.jpg?w=640&format=webp&quality=68';
import serviceRailingsSrcSet from '../assets/images/service_railings_1798206859277.jpg?w=400;640;828;1000&format=webp&quality=68&as=srcset';
import serviceTemperedImg from '../assets/images/service_tempered_1798206860942.jpg?w=640&format=webp&quality=68';
import serviceTemperedSrcSet from '../assets/images/service_tempered_1798206860942.jpg?w=400;640;828;1000&format=webp&quality=68&as=srcset';
import serviceBespokeImg from '../assets/images/service_bespoke_1798206861033.jpg?w=640&format=webp&quality=68';
import serviceBespokeSrcSet from '../assets/images/service_bespoke_1798206861033.jpg?w=400;640;828;1000&format=webp&quality=68&as=srcset';

export {
  qasrHittinImg,
  serviceFacadesImg,
  serviceRailingsImg,
  serviceTemperedImg,
  serviceBespokeImg,
};

const LOCAL_SRCSETS: Record<string, string> = {
  [qasrHittinImg]: qasrHittinSrcSet,
  [serviceFacadesImg]: serviceFacadesSrcSet,
  [serviceRailingsImg]: serviceRailingsSrcSet,
  [serviceTemperedImg]: serviceTemperedSrcSet,
  [serviceBespokeImg]: serviceBespokeSrcSet,
};

// Responsive srcset for a bundled photo URL (as stored in catalog/CMS
// defaults), or undefined for remote/CMS-uploaded images, which keep using
// the runtime transforms in imageUrl.ts.
export function localImageSrcSet(
  url: string | undefined | null
): string | undefined {
  if (!url || typeof url !== 'string') return undefined;
  return LOCAL_SRCSETS[url];
}
