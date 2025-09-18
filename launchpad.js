<script>
(() => {
  // Only run on /v2/location/{id}/launchpad
  const isLaunchpadRoute = () => /\/v2\/location\/[^/]+\/launchpad\/?$/.test(location.pathname);
  const CONTAINER_SEL = '.launchpad-center-containter';

  // Dynamic location ID
  const getLocationId = () => {
    const m = location.pathname.match(/\/v2\/location\/([^/]+)\/launchpad\/?$/);
    return m ? m[1] : null;
  };

  // Images to match for removal
  const IMG_PATTERNS = [
    /preview-production-assets\/yext\/assets\/Listing_Icon\.svg(?:\?.*)?$/i,
    /static\.leadconnectorhq\.com\/pmd\/img\/icon-wordpress-logo\.jpg(?:\?.*)?$/i,
  ];

  function safelyEditWhatsApp(container) {
    const id = getLocationId();
    if (!id) return;

    const wa = container.querySelector('#whatsapp-connect');
    if (!wa) return;

    // 1) Update the text inside the existing item-info (no structural changes)
    const info = wa.querySelector('.item-info');
    if (info) {
      const html = `
        <div class="font-normal text-sm text-gray-500">
          Set up phone number<br>
          <span class="text-xs font-normal">Connect your Phone Number.</span>
        </div>
      `;
      // Only replace the inner content of .item-info, not parents
      info.innerHTML = html;
    }

    // 2) Rewire the existing button to navigate to the manage page
    const href = `/v2/location/${id}/settings/phone_number?tab=manage`;
    const btn = wa.querySelector('#launchpad-whatsapp-connect, button.green-btn, a.green-btn');
    if (btn) {
      // Convert to link behavior safely
      btn.onclick = (e) => { e.preventDefault?.(); e.stopPropagation?.(); location.href = href; };
      // If it's an <a>, set href too
      if (btn.tagName === 'A') btn.setAttribute('href', href);
      // Update label
      const span = btn.querySelector('span') || btn;
      span.textContent = 'Manage';
      // Make sure it's visible/active
      btn.removeAttribute('disabled');
      btn.style.pointerEvents = 'auto';
    }
  }

  function removeSpecificChatConnects(container) {
    container.querySelectorAll('#chat-connect').forEach(node => {
      const img = node.querySelector('img[src]');
      const src = img?.getAttribute('src') || '';
      if (IMG_PATTERNS.some(re => re.test(src))) {
        try { node.remove(); } catch { node.style.display = 'none'; }
      }
    });
  }

  function apply(container) {
    safelyEditWhatsApp(container);
    removeSpecificChatConnects(container);
  }

  function startScoped(container) {
    apply(container);
    // Observe only inside container (lightweight)
    const mo = new MutationObserver(muts => {
      for (const m of muts) {
        if (m.type === 'childList' || (m.type === 'attributes' && m.attributeName === 'src')) {
          apply(container);
          break;
        }
      }
    });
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

  // Hook SPA nav without touching history state
  addEventListener('popstate', init);
  ['pushState','replaceState'].forEach(fn => {
    const orig = history[fn];
    history[fn] = function () { const r = orig.apply(this, arguments); queueMicrotask(init); return r; };
  });

  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init, { once: true }); else init();
})();
</script>
