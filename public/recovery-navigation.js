
    (function() {
      // Mobile Drawer Controller
      var btn = document.querySelector('[data-drawer-open]');
      var drawer = document.getElementById('astro-mobile-drawer');
      var closes = document.querySelectorAll('[data-drawer-close]');
      if (btn && drawer) {
        function open() {
          drawer.hidden = false;
          drawer.removeAttribute('inert');
          drawer.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
          document.body.style.overflow = 'hidden';
        }
        function close() {
          drawer.classList.remove('is-open');
          drawer.hidden = true;
          drawer.setAttribute('inert', '');
          btn.setAttribute('aria-expanded', 'false');
          document.body.style.overflow = '';
        }
        btn.addEventListener('click', open);
        closes.forEach(function(c) { c.addEventListener('click', close); });
        document.addEventListener('keydown', function(e) {
          if (e.key === 'Escape' && !drawer.hidden) close();
        });
      }

      // Persistent Scroll-to-Top Controller:
      // Smoothly reveals once the user scrolls past 220px and remains visible on every inner page
      // until returning to the top.
      var topBtn = document.getElementById('astro-scroll-top');
      if (topBtn) {
        function updateScrollTop() {
          var scrolled = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
          if (scrolled > 220) {
            topBtn.classList.add('is-visible');
          } else {
            topBtn.classList.remove('is-visible');
          }
        }
        topBtn.addEventListener('click', function() {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        window.addEventListener('scroll', updateScrollTop, { passive: true });
        updateScrollTop();
      }
    })();
  
window.addEventListener('pagehide',()=>{document.querySelector('#ebced-form')?.reset();document.querySelector('#result')?.replaceChildren()});
