/**
  * Customiser App Embed
  * --------------------
  * Injects a "Customise" button into product pages (if tagged "customiser-enabled").
  * - Button launches a modal with iframe pointing to app resolver.
  * - Communicates with iframe via postMessage.
  * - Handles Add-to-Cart and Checkout requests from iframe.
  * - Auto-wires into Shopify product forms, even across re-renders.
  *
  * Dev notes:
  * - Requires window.CUSTOMISER_APP_URL to be set (see app-embed.liquid)
  * - Disable CUSTOMISER_DEBUG in production.
  */

(() => {
  const LOG = (...a) => (window.CUSTOMISER_DEBUG ? console.log("[Customiser Embed]", ...a) : void 0);

  // ======= CONFIG =======
  const APP_URL = window.CUSTOMISER_APP_URL || "";
  const BUTTON_TEXT = "Customise";
  const BYPASS = "ngrok-skip-browser-warning=true"; // harmless on prod

  if (!APP_URL) {
    console.error("[Customiser Embed] window.CUSTOMISER_APP_URL not set");
  }

  // --- in embed.js, near top-level ---
function openCartDrawerOrRefresh() {
  // Try common patterns to open/refresh the drawer
  try { document.dispatchEvent(new CustomEvent("cart:refresh")); } catch {}
  try { document.dispatchEvent(new CustomEvent("theme:cart:refresh")); } catch {}
  // Some themes expose buttons/toggles; click if present:
  const toggle = document.querySelector('[data-cart-toggle], [data-drawer-toggle="cart"], button[aria-controls*="CartDrawer"]');
  if (toggle) { toggle.click(); return; }
  // Fallback: go to cart page
  if (!document.body.classList.contains("cart-open")) {
    window.location.href = "/cart";
  }
}

async function ajaxAddToCart(items) {
  // items: [{ id: "1234567890", quantity: 1, properties: { ... } }, ...]
  const res = await fetch("/cart/add.js", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ items }),
    credentials: "same-origin",
  });
  if (!res.ok) throw new Error(`Add failed: ${res.status}`);
  return res.json();
}

// Listen for messages from the iframe customiser
window.addEventListener("message", async (e) => {
  const data = e?.data;
  if (!data || data.source !== "customiser") return;

  try {
    if (data.type === "ADD_TO_CART" && Array.isArray(data.items)) {
      await ajaxAddToCart(data.items);
      openCartDrawerOrRefresh();
      closeModal();
    }
    if (data.type === "GO_TO_CHECKOUT") {
      // Use the theme cart's checkout flow:
      window.location.assign("/checkout");
    }
    if (data.type === "CLOSE") {
      closeModal();
    }
  } catch (err) {
    console.warn("[Customiser Embed] add-to-cart failed", err);
    // fallback to cart page
    window.location.href = "/cart";
  }
});

  // ======= Utils =======
  const $ = (sel, root = document) => root.querySelector(sel);
  const toGID = (numeric) => `gid://shopify/ProductVariant/${String(numeric)}`;

  const isVisible = (el) => {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return (
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      rect.width > 0 &&
      rect.height > 0
    );
  };

  // Pick the "primary" product form heuristically
  function findPrimaryForm() {
    // Prefer a form within <main> if present
    let form =
      $('main form[action^="/cart/add"]') ||
      $('form[action^="/cart/add"]');

    // If multiple forms exist, pick the first visible one with a proper ATC button
    const forms = Array.from(document.querySelectorAll('form[action^="/cart/add"]'));
    if (forms.length > 1) {
      const eligible = forms.filter((f) => {
        const atc = f.querySelector('button[name="add"], [type="submit"][name="add"]');
        return atc && isVisible(f);
      });
      if (eligible.length) {
        form = eligible[0];
      }
    }
    return form || null;
  }

  // Where to place the button:
  //  - before dynamic checkout container if present (shopify-payment-button),
  //  - otherwise right after the Add to Cart button
  function insertButtonAtGoodSpot(form, btn) {
    const dynamicCheckout = form.querySelector(
      ".shopify-payment-button, [data-shopify='payment-button']"
    );
    const atc = form.querySelector('button[name="add"], [type="submit"][name="add"]');

    if (atc && atc.parentElement) {
      // place the customise button **before** Add to Cart
      atc.parentElement.insertBefore(btn, atc);
      return;
    }
    if (dynamicCheckout && dynamicCheckout.parentElement) {
      // fallback: before dynamic checkout if no ATC found
      dynamicCheckout.parentElement.insertBefore(btn, dynamicCheckout);
      return;
    }

    // fallback: end of form
    form.appendChild(btn);
  }

  function createOrGetButton(form) {
    let btn = form.querySelector("[data-customiser-btn]");
    if (btn) return btn;

    btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = BUTTON_TEXT;
    btn.disabled = true;
    btn.setAttribute("data-customiser-btn", "true");
    btn.style.cssText = `
      display:inline-flex; align-items:center; justify-content:center; gap:.5rem;
      height:48px; padding:0 16px; border-radius:9999px; border:2px solid #111;
      background:#fff; color:#111; font-weight:600; cursor:not-allowed; opacity:.5;
      margin-left:8px; margin-bottom:20px;
    `;
    btn.addEventListener("click", () => {
      const url = btn.getAttribute("data-customiser-url");
      if (url) openModal(url);
    });

    insertButtonAtGoodSpot(form, btn);
    return btn;
  }

  function setButtonState(btn, enabled, iframeUrl = null) {
    if (!btn) return;
    btn.disabled = !enabled;
    btn.style.cursor = enabled ? "pointer" : "not-allowed";
    btn.style.opacity = enabled ? "1" : ".5";
    if (enabled && iframeUrl) {
      btn.setAttribute("data-customiser-url", iframeUrl);
      LOG("Button enabled", iframeUrl);
    } else {
      btn.removeAttribute("data-customiser-url");
      LOG("Button disabled");
    }
  }

  // ======= Lookup (resolver; friendly fallback handled server-side) =======
  async function lookupVariant(gid) {
    const url = `${APP_URL}/public/customiser/resolve?variantId=${encodeURIComponent(gid)}&embed=1&${BYPASS}`;
    return url; // We just open the resolver; it redirects if found, or renders fallback page if not.
  }

  // ======= Modal (single instance) =======
  let overlay, modal, iframe, closeBtn;

  function ensureModal() {
    if (modal) return;

    overlay = document.createElement("div");
    overlay.style.cssText = `
      position:fixed; inset:0; background:rgba(0,0,0,.35);
      z-index:2147483000; opacity:0; pointer-events:none; transition:opacity .2s ease;
    `;

    modal = document.createElement("div");
    modal.style.cssText = `
      position:fixed; inset:5vh 5vw; background:#fff; border-radius:12px; box-shadow:0 10px 40px rgba(0,0,0,.25);
      z-index:2147483001; opacity:0; transform:translateY(10px); pointer-events:none;
      transition:opacity .2s ease, transform .2s ease; display:flex; flex-direction:column;
    `;

    closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "×";
    closeBtn.setAttribute("aria-label", "Close customiser");
    closeBtn.style.cssText = `
      position:absolute; top:8px; right:12px; width:40px; height:40px; border:none; background:transparent;
      font-size:28px; line-height:1; cursor:pointer;
    `;
    closeBtn.addEventListener("click", closeModal);
    overlay.addEventListener("click", closeModal);

    iframe = document.createElement("iframe");
    iframe.style.cssText = "border:none; width:100%; height:100%; border-radius:12px; flex:1 1 auto;";

    window.addEventListener("message", (e) => {
      if (typeof e.data === "string" && e.data === "close-customiser") closeModal();
    });

    modal.appendChild(closeBtn);
    modal.appendChild(iframe);
    document.body.appendChild(overlay);
    document.body.appendChild(modal);
  }

  function openModal(url) {
    ensureModal();
    iframe.src = url;
    overlay.style.pointerEvents = "auto";
    modal.style.pointerEvents = "auto";
    requestAnimationFrame(() => {
      overlay.style.opacity = "1";
      modal.style.opacity = "1";
      modal.style.transform = "translateY(0)";
      document.documentElement.style.overflow = "hidden";
    });
  }

  function closeModal() {
    if (!modal) return;
    overlay.style.opacity = "0";
    modal.style.opacity = "0";
    modal.style.transform = "translateY(10px)";
    overlay.style.pointerEvents = "none";
    modal.style.pointerEvents = "none";
    document.documentElement.style.overflow = "";
  }

  // ======= Wiring (only ONE form) =======
  let wiredForm = null;
  let detachFns = [];

  function cleanupWiring() {
    detachFns.forEach((fn) => {
      try { fn(); } catch {}
    });
    detachFns = [];
    wiredForm = null;
  }

  function wirePrimaryForm() {
    const form = findPrimaryForm();
    if (!form) {
      LOG("No product form found (yet)");
      return;
    }
    if (wiredForm === form) return;

    // If wiring a different form, clean the old one + remove any stray buttons not inside the new form
    cleanupWiring();
    document.querySelectorAll("[data-customiser-btn]").forEach((el) => {
      if (!form.contains(el)) el.remove();
    });

    wiredForm = form;
    LOG("Wiring form", wiredForm);

    // Create or reuse button
    const btn = createOrGetButton(form);

    // Figure out the variant input (some themes use input or select)
    const idInput =
      form.querySelector('input[name="id"]') ||
      form.querySelector('select[name="id"]');

    async function evaluateAndToggle() {
      try {
        const numericVariantId = idInput?.value;
        if (!numericVariantId) {
          setButtonState(btn, false);
          return;
        }
        const gid = toGID(numericVariantId);
        const resolverUrl = await lookupVariant(gid);
        setButtonState(btn, true, resolverUrl);
      } catch (e) {
        LOG("lookup failed", e);
        setButtonState(btn, false);
      }
    }

    // initial
    evaluateAndToggle();

    // listen to changes
    const onChange = () => evaluateAndToggle();
    idInput?.addEventListener("change", onChange);
    detachFns.push(() => idInput?.removeEventListener("change", onChange));

    // mutation observer (themes sometimes mutate value attr)
    const mo = new MutationObserver(() => evaluateAndToggle());
    if (idInput) mo.observe(idInput, { attributes: true, attributeFilter: ["value"] });
    detachFns.push(() => mo.disconnect());

    // Some themes emit a custom event
    const onVariantChange = () => evaluateAndToggle();
    form.addEventListener("variant:change", onVariantChange);
    detachFns.push(() => form.removeEventListener("variant:change", onVariantChange));
  }

  function init() {
    wirePrimaryForm();

    // Re-run when sections re-render
    const pageMO = new MutationObserver(() => {
      const old = wiredForm;
      const next = findPrimaryForm();
      if (next && next !== old) {
        wirePrimaryForm();
      } else if (!next && old) {
        // form disappeared (e.g., quick view closed) → cleanup buttons
        cleanupWiring();
        document.querySelectorAll("[data-customiser-btn]").forEach((el) => el.remove());
      }
    });
    pageMO.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
