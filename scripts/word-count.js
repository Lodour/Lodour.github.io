/* global hexo */

'use strict';

const CJK_RE = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\u{20000}-\u{2FA1F}]/gu;
const LATIN_WORD_RE = /[A-Za-z0-9]+(?:(?:['’-][A-Za-z0-9]+)|(?:\.[0-9]+))*/g;

function getConfig() {
  return Object.assign({
    symbols: true,
    time: false,
    total_symbols: false,
    total_time: false,
    exclude_codeblock: true,
    wpm: 300,
    suffix: '分钟'
  }, hexo.config.symbols_count_time);
}

function countWords(html, excludeCodeblock) {
  if (!html) return 0;
  let text = String(html);

  if (excludeCodeblock) {
    text = text
      .replace(/<figure\b[^>]*class="[^"]*\bhighlight\b[^"]*"[\s\S]*?<\/figure>/gi, ' ')
      .replace(/<pre\b[\s\S]*?<\/pre>/gi, ' ');
  }

  text = text
    .replace(/<(script|style|svg|noscript|mjx-container)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<a\b[^>]*class="[^"]*\bfootnote-backref\b[^"]*"[\s\S]*?<\/a>/gi, ' ')
    .replace(/<sup\b[^>]*class="[^"]*\bfootnote-ref\b[^"]*"[\s\S]*?<\/sup>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(?:39|x27);|&apos;/gi, "'")
    .replace(/&(?:#x?[0-9a-f]+|[a-z]+);/gi, ' ')
    .replace(/https?:\/\/[^\s<>"')]+/gi, ' ');

  const cjkMatches = text.match(CJK_RE);
  const latinMatches = text.match(LATIN_WORD_RE);
  return (cjkMatches ? cjkMatches.length : 0) + (latinMatches ? latinMatches.length : 0);
}

function formatChineseCount(count) {
  const n = Math.max(0, Math.round(Number(count) || 0));
  if (n >= 10000) {
    const wan = (Math.round(n / 1000) / 10).toString().replace(/\.0$/, '');
    return `${wan} 万字`;
  }
  return `${n} 字`;
}

function formatReadingTime(minutes, suffix) {
  const mins = Math.max(1, Math.round(Number(minutes) || 0));
  const unit = suffix || '分钟';
  if (mins < 60) return `${mins} ${unit}`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `${hours} 小时` : `${hours} 小时 ${rem} ${unit}`;
}

function getPostCount(post) {
  if (!post) return 0;
  if (typeof post.length === 'number' && Number.isFinite(post.length)) {
    return post.length;
  }
  const config = getConfig();
  return countWords(post.content || post._content || '', Boolean(config.exclude_codeblock));
}

function getTotalCount(site) {
  if (!site || !site.posts) return 0;
  let total = 0;
  site.posts.forEach(post => {
    total += getPostCount(post);
  });
  return total;
}

const config = getConfig();

if (config.symbols || config.time || config.total_symbols || config.total_time) {
  hexo.extend.filter.register('after_post_render', data => {
    data.length = countWords(data.content || '', Boolean(config.exclude_codeblock));
    return data;
  }, 15);
}

if (config.symbols) {
  const symbolsCount = post => formatChineseCount(getPostCount(post));
  hexo.extend.helper.register('symbolsCount', symbolsCount);
  hexo.extend.helper.register('wordcount', symbolsCount);
}

if (config.time) {
  const symbolsTime = (post, awl, wpm = config.wpm, suffix = config.suffix) => {
    return formatReadingTime(getPostCount(post) / (wpm || 300), suffix);
  };
  hexo.extend.helper.register('symbolsTime', symbolsTime);
  hexo.extend.helper.register('min2read', symbolsTime);
}

if (config.total_symbols) {
  const symbolsCountTotal = site => formatChineseCount(getTotalCount(site));
  hexo.extend.helper.register('symbolsCountTotal', symbolsCountTotal);
  hexo.extend.helper.register('totalcount', symbolsCountTotal);
}

if (config.total_time) {
  hexo.extend.helper.register('symbolsTimeTotal', (site, awl, wpm = config.wpm, suffix = config.suffix) => {
    return formatReadingTime(getTotalCount(site) / (wpm || 300), suffix);
  });
}
