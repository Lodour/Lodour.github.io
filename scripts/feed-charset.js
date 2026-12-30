/* global hexo */

'use strict';

hexo.extend.filter.register('server_middleware', app => {
  app.use((req, res, next) => {
    if (req.url && req.url.split('?')[0].endsWith('/atom.xml')) {
      res.setHeader('Content-Type', 'application/atom+xml; charset=utf-8');
    }
    next();
  });
}, 1);
