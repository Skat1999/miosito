(function () {
  const STORAGE_KEY = "sp_cookie_consent_v1";
  const COOKIE_NAME = "sp_cookie_consent";
  const COOKIE_MAX_AGE = 60 * 60 * 24 * 180; // 180 days

  const bannerTemplate = `
    <div class="cookie-banner" role="dialog" aria-live="polite" aria-label="Preferenze cookie">
      <p class="cookie-banner__title">Preferenze cookie</p>
      <p class="cookie-banner__text">
        Questo sito utilizza cookie tecnici necessari al funzionamento e, con il tuo consenso, cookie opzionali.
        Puoi modificare la scelta in qualsiasi momento dal pulsante "Reset cookie".
      </p>
      <div class="cookie-banner__actions">
        <button type="button" class="cookie-btn cookie-btn--ghost" data-cookie-action="reject">Rifiuta opzionali</button>
        <button type="button" class="cookie-btn cookie-btn--primary" data-cookie-action="accept">Accetta</button>
      </div>
      <a class="cookie-banner__link" href="/cookie-policy.html">Leggi la Cookie Policy</a>
    </div>
  `;

  function setCookie(name, value, maxAge) {
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
  }

  function deleteCookie(name) {
    document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
  }

  function saveConsent(value) {
    localStorage.setItem(STORAGE_KEY, value);
    setCookie(COOKIE_NAME, value, COOKIE_MAX_AGE);
  }

  function clearConsent() {
    localStorage.removeItem(STORAGE_KEY);
    deleteCookie(COOKIE_NAME);
  }

  function closeBanner() {
    const existing = document.querySelector(".cookie-banner-wrap");
    if (existing) existing.remove();
  }

  function openBanner() {
    if (document.querySelector(".cookie-banner-wrap")) return;
    const wrap = document.createElement("div");
    wrap.className = "cookie-banner-wrap";
    wrap.innerHTML = bannerTemplate;
    document.body.appendChild(wrap);

    wrap.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const action = target.getAttribute("data-cookie-action");
      if (!action) return;
      if (action === "accept") saveConsent("accepted");
      if (action === "reject") saveConsent("rejected");
      closeBanner();
    });
  }

  function bindResetButtons() {
    const resetButtons = document.querySelectorAll("[data-cookie-reset]");
    resetButtons.forEach((button) => {
      button.addEventListener("click", () => {
        clearConsent();
        openBanner();
      });
    });
  }

  function init() {
    bindResetButtons();
    const current = localStorage.getItem(STORAGE_KEY);
    if (!current) openBanner();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
