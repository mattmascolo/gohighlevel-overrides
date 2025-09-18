<script>
(() => {
  const isLaunchpadRoute = () => /\/v2\/location\/[^/]+\/launchpad\/?$/.test(location.pathname);
  const CONTAINER_SEL = '.launchpad-center-containter';

  const getLocationId = () => {
    const m = location.pathname.match(/\/v2\/location\/([^/]+)\/launchpad\/?$/);
    return m ? m[1] : null;
  };

  const IMG_PATTERNS = [
    /preview-production-assets\/yext\/assets\/Listing_Icon\.svg(?:\?.*)?$/i,
    /static\.leadconnectorhq\.com\/pmd\/img\/icon-wordpress-logo\.jpg(?:\?.*)?$/i,
  ];

  let scheduled = false;
  const schedule = (fn) => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; try { fn(); } catch {} });
  };

  function safelyEditWhatsApp(container) {
    const id = getLocationId();
    if (!id) return;
    const wa = container.querySelector('#whatsapp-connect');
    if (!wa) return;
    if (wa.dataset.m3PhoneManaged === '1') return;

    // Update the copy
    const info = wa.querySelector('.item-info');
    if (info) {
      info.innerHTML = `
        <div class="font-normal text-sm text-gray-500">
          Set up phone number<br>
          <span class="text-xs font-normal">Connect your Phone Number.</span>
        </div>
      `;
    }

    // Use the same button, but remove the app's identifier and add our own navigation
    const href = `/v2/location/${id}/settings/phone_number?tab=manage`;
    const btn = wa.querySelector('#launchpad-whatsapp-connect, a.green-btn, button.green-btn');
    if (btn) {
      // Remove the id and any same-named class to avoid built-in handler hooks
      if (btn.id === 'launchpad-whatsapp-connect') btn.removeAttribute('id');
      btn.classList.remove('launchpad-whatsapp-connect');

      // Our navigation
      btn.addEventListener('click', (e) => {
        e.preventDefault?.();
        e.stopPropagation?.();
        location.href = href;
      }, { once: false });

      // Label/attrs
      const span = btn.querySelector('span') || btn;
      span.textContent = 'Manage';
      btn.setAttribute('aria-label', 'Manage Phone Number');
      btn.removeAttribute('disabled');
      btn.style.pointerEvents = 'auto';
      // If it's an <a>, set href too for middle-click/long-press
      if (btn.tagName === 'A') btn.setAttribute('href', href);
    }

    wa.dataset.m3PhoneManaged = '1';
  }

  function hideSpecificChatConnects(container) {
    container.querySelectorAll('#chat-connect').forEach(node => {
      if (node.dataset.m3Hidden === '1') return;
      const img = node.querySelector('img[src]');
      const src = img?.getAttribute('src') || '';
      if (IMG_PATTERNS.some(re => re.test(src))) {
        node.style.display = 'none';
        node.dataset.m3Hidden = '1';
      }
    });
  }

  function apply(container) {
    safelyEditWhatsApp(container);
    hideSpecificChatConnects(container);
  }

  function startScoped(container) {
    apply(container);
    const mo = new MutationObserver(() => schedule(() => apply(container)));
    mo.observe(container, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
  }

  function init() {
    if (!isLaunchpadRoute()) return;
    const container = document.querySelector(CONTAINER_SEL);
    if (container) startScoped(container);
    else {
      const waiter = new MutationObserver(() => {
        const c = document.querySelector(CONTAINER_SEL);
        if (c) { waiter.disconnect(); startScoped(c); }
      });
      waiter.observe(document.documentElement, { subtree: true, childList: true });
    }
  }

  addEventListener('popstate', () => schedule(init));
  ['pushState','replaceState'].forEach(fn => {
    const orig = history[fn];
    history[fn] = function () { const r = orig.apply(this, arguments); schedule(init); return r; };
  });

  if (document.readyState === 'loading') {
    addEventListener('DOMContentLoaded', () => schedule(init), { once: true });
  } else {
    schedule(init);
  }
})();
</script>
