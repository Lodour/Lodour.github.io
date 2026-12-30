(() => {
  'use strict';

  const READ_MORE_BTN_SELECTOR = '.post-button a.btn';
  let pending = null;
  let savedScrollTo = null;
  let hasSavedScrollTo = false;

  const normalizePath = pathname => (pathname || '/').replace(/\/index\.html$/, '/').replace(/\/?$/, '/');

  const restoreScrollTo = () => {
    if (hasSavedScrollTo && window.pjax && window.pjax.options) {
      window.pjax.options.scrollTo = savedScrollTo;
    }
    hasSavedScrollTo = false;
    savedScrollTo = null;
  };

  const init = () => {
    document.addEventListener('click', event => {
      const link = event.target instanceof Element ? event.target.closest('a') : null;
      if (!link) return;

      const isReadMore = link.matches(READ_MORE_BTN_SELECTOR);
      if (
        !isReadMore ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        link.origin !== window.location.origin ||
        !window.pjax ||
        !window.pjax.options
      ) {
        restoreScrollTo();
        pending = null;
        return;
      }

      const postButton = link.closest('.post-button');
      const prevEl = postButton ? postButton.previousElementSibling : null;
      const anchorViewportY = prevEl
        ? prevEl.getBoundingClientRect().bottom
        : (postButton ? postButton.getBoundingClientRect().top : link.getBoundingClientRect().top);

      if (!hasSavedScrollTo) {
        savedScrollTo = window.pjax.options.scrollTo;
        hasSavedScrollTo = true;
      }
      window.pjax.options.scrollTo = false;

      pending = {
        anchorViewportY,
        targetPath: normalizePath(link.pathname)
      };
    }, true);

    document.addEventListener('pjax:error', () => {
      restoreScrollTo();
      pending = null;
    });

    document.addEventListener('pjax:success', () => {
      const state = pending;
      pending = null;
      restoreScrollTo();

      if (!state || normalizePath(window.location.pathname) !== state.targetPath) {
        return;
      }

      const moreEl = document.getElementById('more');
      const postBody = document.querySelector('.post-body');
      const postBlock = document.querySelector('.main-inner .post-block');
      if (!moreEl || !postBody) return;

      const refEl = moreEl.previousElementSibling;
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (refEl) {
        const refRect = refEl.getBoundingClientRect();
        const refDocY = refRect.bottom + window.scrollY;
        const rawTargetY = refDocY - state.anchorViewportY;

        if (rawTargetY >= 0) {
          window.scrollTo({ top: rawTargetY, behavior: 'instant' });

          if (state.anchorViewportY > window.innerHeight * 0.72) {
            const comfortableY = Math.max(0, refDocY - window.innerHeight * 0.45);
            if (!reducedMotion) {
              window.requestAnimationFrame(() => {
                window.scrollTo({ top: comfortableY, behavior: 'smooth' });
              });
            }
          }
        } else if (rawTargetY < -4) {
          window.scrollTo({ top: 0, behavior: 'instant' });

          if (!reducedMotion && postBlock) {
            const currentRefBottom = refEl.getBoundingClientRect().bottom;
            const delta = state.anchorViewportY - currentRefBottom;
            if (delta > 4) {
              postBlock.style.transition = 'none';
              postBlock.style.transform = `translateY(${delta}px)`;
              postBlock.getBoundingClientRect();

              let cleaned = false;
              const cleanup = () => {
                if (cleaned) return;
                cleaned = true;
                postBlock.style.transition = '';
                postBlock.style.transform = '';
                postBlock.removeEventListener('transitionend', onTransitionEnd);
              };
              const onTransitionEnd = e => {
                if (e.target === postBlock && e.propertyName === 'transform') {
                  cleanup();
                }
              };
              postBlock.addEventListener('transitionend', onTransitionEnd);
              window.setTimeout(cleanup, 420);

              window.requestAnimationFrame(() => {
                postBlock.style.transition = 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1)';
                postBlock.style.transform = 'translateY(0)';
              });
            }
          }
        } else {
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
      }

      if (!reducedMotion) {
        postBody.classList.add('read-more-reveal');
        window.setTimeout(() => {
          postBody.classList.remove('read-more-reveal');
        }, 420);
      }

      const focusTarget = moreEl.nextElementSibling || postBody;
      if (!focusTarget.hasAttribute('tabindex')) {
        focusTarget.setAttribute('tabindex', '-1');
      }
      focusTarget.classList.add('read-more-focus');
      focusTarget.focus({ preventScroll: true });

      if (window.NexT && window.NexT.utils) {
        window.NexT.utils.updateSidebarPosition();
        window.NexT.utils.updateActiveNav();
      }
      window.dispatchEvent(new Event('scroll'));
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
