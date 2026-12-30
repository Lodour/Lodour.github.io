/* global hexo */

'use strict';

const DEFAULT_OG_IMAGE = 'https://blog.rollroll.me/assets/favicon/android-chrome-512x512.png';

hexo.extend.filter.register('after_render:html', str => {
  // Inject fallback OG / Twitter share image when page has no article image
  if (/property="og:title"/.test(str) && !/property="og:image"/.test(str)) {
    const fallbackTags =
      `<meta property="og:image" content="${DEFAULT_OG_IMAGE}">\n` +
      `<meta name="twitter:image" content="${DEFAULT_OG_IMAGE}">`;
    if (/<meta\s+name="twitter:card"[^>]*>/i.test(str)) {
      str = str.replace(/(<meta\s+name="twitter:card"[^>]*>)/i, `$1\n${fallbackTags}`);
    } else {
      str = str.replace(/<\/head>/i, `${fallbackTags}\n</head>`);
    }
  }

  // Add native lazy-loading and async decoding to images inside main content
  return str.replace(
    /(<div class="main-inner\b[\s\S]*?<\/main>)/,
    mainInner => mainInner.replace(/<img\b([^>]*)>/gi, (match, attrs) => {
      if (/\bsite-author-image\b/.test(attrs)) return match;
      let nextAttrs = attrs;
      if (!/\bloading=/.test(nextAttrs)) nextAttrs += ' loading="lazy"';
      if (!/\bdecoding=/.test(nextAttrs)) nextAttrs += ' decoding="async"';
      return `<img${nextAttrs}>`;
    })
  );
});
