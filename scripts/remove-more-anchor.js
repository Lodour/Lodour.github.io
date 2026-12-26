/* global hexo */

'use strict';

hexo.extend.filter.register('after_render:html', str => {
  return str.replace(
    /(<div class="post-button">\s*<a\b[^>]*?\bhref="[^"]+)#more(")/g,
    '$1$2'
  );
});
