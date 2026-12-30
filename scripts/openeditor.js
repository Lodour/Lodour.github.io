/* global hexo */

'use strict';

const { execFile } = require('child_process');

hexo.on('new', data => {
  if (process.platform === 'darwin' && data && data.path) {
    execFile('open', ['-a', '/Applications/Typora.app', data.path], () => {});
  }
});
