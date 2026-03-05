/* =========================================================
   SIDEBAR COMPONENT — Interactive behaviour
   ========================================================= */
(function () {
  'use strict';

  /* ── State ─────────────────────────────────────────────── */
  let isCollapsed  = false;
  let activeItem   = 'drivers';   // currently selected item key
  let openFlyoutId = null;        // id of visible flyout
  let tipTimer     = null;        // tooltip delay timer

  /* ── Element refs ──────────────────────────────────────── */
  const sidebar      = document.getElementById('js-sidebar');
  const sbToggle     = document.getElementById('js-sb-toggle');
  const topbarToggle = document.getElementById('js-topbar-toggle');
  const tooltip      = document.getElementById('js-tooltip');
  const darkBtn      = document.getElementById('js-dark-btn');
  const moreBtn      = document.getElementById('js-more-btn');
  const moreMenu     = document.getElementById('js-more-menu');

  /* ================================================================
     INIT
  ================================================================ */
  function init () {
    restoreState();
    setupToggle();
    setupNav();
    setupFlyouts();
    setupProfile();
    setupTooltips();
    setupDarkMode();
    setupMoreMenu();
    setupOutsideClick();
    applyActiveItem(activeItem);
  }

  /* ================================================================
     SIDEBAR COLLAPSE / EXPAND
  ================================================================ */
  function setupToggle () {
    [sbToggle, topbarToggle].forEach(btn => {
      if (btn) btn.addEventListener('click', toggleSidebar);
    });
  }

  function toggleSidebar () {
    isCollapsed = !isCollapsed;
    sidebar.classList.toggle('collapsed', isCollapsed);
    saveState();

    if (!isCollapsed) {
      // Expanding: close any open flyout
      closeFlyout();
      hideTooltip();
    }
  }

  /* ================================================================
     NAV — ITEM SELECTION
  ================================================================ */
  function setupNav () {
    /* Regular nav links (no sub-menu) */
    document.querySelectorAll('.sb-link[data-item]:not([data-submenu])').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        applyActiveItem(el.dataset.item);
      });
    });

    /* Links that have a sub-menu (expanded mode: toggle submenu) */
    document.querySelectorAll('.sb-link[data-submenu]').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        if (isCollapsed) return;     // handled by flyout logic
        toggleSubmenu(el);
      });
    });

    /* Sub-item links */
    document.querySelectorAll('.sb-sublink[data-item]').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        applyActiveItem(el.dataset.item);
      });
    });

    /* Flyout item links */
    document.querySelectorAll('.flyout-link[data-item]').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        applyActiveItem(el.dataset.item);
        closeFlyout();
      });
    });
  }

  function toggleSubmenu (triggerLink) {
    const submenuId = triggerLink.dataset.submenu;
    const submenu   = document.getElementById(submenuId);
    const item      = triggerLink.closest('.sb-item');
    if (!submenu || !item) return;

    const isOpen = item.classList.contains('open');
    item.classList.toggle('open', !isOpen);
  }

  /* ── Set active item + propagate state ─────────────────── */
  function applyActiveItem (key) {
    activeItem = key;

    /* Clear old active states */
    document.querySelectorAll('.sb-link, .sb-sublink, .flyout-link').forEach(el => {
      el.classList.remove('active', 'parent-active');
    });

    /* Activate matching main link */
    const mainLink = document.querySelector(`.sb-link[data-item="${key}"]`);
    if (mainLink) {
      mainLink.classList.add('active');
    }

    /* Activate matching sub-link + open its parent + mark parent link */
    const subLink = document.querySelector(`.sb-sublink[data-item="${key}"]`);
    if (subLink) {
      subLink.classList.add('active');

      const submenu = subLink.closest('.sb-submenu');
      const item    = subLink.closest('.sb-item');
      if (submenu) submenu.closest('.sb-item')?.classList.add('open');
      if (item) {
        const parentLink = item.querySelector('.sb-link');
        if (parentLink) parentLink.classList.add('parent-active');
      }
    }

    /* Sync flyout active state */
    document.querySelectorAll(`.flyout-link[data-item="${key}"]`).forEach(el => {
      el.classList.add('active');
    });

    /* Update page title */
    const titleEl = document.getElementById('js-page-title');
    if (titleEl) titleEl.textContent = ITEM_TITLES[key] || titleEl.textContent;
  }

  const ITEM_TITLES = {
    dashboard:         'Dashboard',
    analytics:         'Analytics',
    'map-view':        'Map View',
    graph:             'Graph Comparison',
    fleet:             'Fleet management',
    vehicles:          'Vehicles',
    drivers:           'Drivers',
    routes:            'Routes',
    certifications:    'Certifications',
    'digital-passport':'Digital Passport',
    settings:          'Settings',
    signout:           'Sign Out',
  };

  /* ================================================================
     FLYOUT MENUS (collapsed sidebar)
  ================================================================ */
  function setupFlyouts () {
    /* Every nav link with a [data-flyout] attribute triggers a flyout */
    document.querySelectorAll('.sb-link[data-flyout]').forEach(link => {
      link.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        if (!isCollapsed) return;   // expanded: handled by submenu
        const flyoutId = link.dataset.flyout;
        const anchor   = link.closest('.sb-item') || link;
        toggleFlyout(flyoutId, anchor);
      });
    });
  }

  function toggleFlyout (flyoutId, anchor) {
    if (openFlyoutId === flyoutId) {
      closeFlyout();
      return;
    }
    closeFlyout();

    const flyout = document.getElementById(flyoutId);
    if (!flyout) return;

    /* Position: flush left with right edge of collapsed sidebar, vertically centred on anchor */
    const anchorRect = anchor.getBoundingClientRect();
    const flyoutH    = flyout.offsetHeight || estimateFlyoutH(flyout);
    const vpH        = window.innerHeight;

    let top = anchorRect.top + (anchorRect.height / 2) - (flyoutH / 2);
    top = Math.max(8, Math.min(top, vpH - flyoutH - 8));

    flyout.style.top  = top + 'px';
    flyout.style.left = 'var(--sb-collapsed-width)';

    flyout.classList.add('open');
    openFlyoutId = flyoutId;
    hideTooltip();
  }

  function estimateFlyoutH (el) {
    /* Briefly make visible off-screen to measure */
    el.style.visibility = 'hidden';
    el.style.opacity    = '0';
    el.style.display    = 'block';
    const h = el.scrollHeight;
    el.style.display    = '';
    el.style.visibility = '';
    el.style.opacity    = '';
    return h || 200;
  }

  function closeFlyout () {
    if (!openFlyoutId) return;
    const el = document.getElementById(openFlyoutId);
    if (el) el.classList.remove('open');
    openFlyoutId = null;
  }

  /* ================================================================
     PROFILE MENU
  ================================================================ */
  function setupProfile () {
    const profile = document.getElementById('js-profile');
    const moreBtn = document.getElementById('js-profile-more');

    /* Collapsed: clicking the whole strip opens profile flyout */
    if (profile) {
      profile.addEventListener('click', e => {
        if (!isCollapsed) return;
        e.stopPropagation();
        toggleFlyout('flyout-profile', profile);
      });
    }

    /* Expanded: the ··· button opens profile flyout anchored to itself */
    if (moreBtn) {
      moreBtn.addEventListener('click', e => {
        e.stopPropagation();
        const flyout = document.getElementById('flyout-profile');
        if (!flyout) return;

        if (openFlyoutId === 'flyout-profile') {
          closeFlyout();
          return;
        }
        closeFlyout();

        const rect = moreBtn.getBoundingClientRect();
        const flyH = flyout.offsetHeight || 160;
        let top = rect.top - flyH - 8;
        if (top < 8) top = rect.bottom + 8;

        flyout.style.top  = top + 'px';
        flyout.style.left = Math.max(8, rect.left - 216 + rect.width) + 'px';
        flyout.classList.add('open');
        openFlyoutId = 'flyout-profile';
      });
    }
  }

  /* ================================================================
     TOOLTIPS (collapsed sidebar only)
  ================================================================ */
  function setupTooltips () {
    const hoverTargets = [
      ...document.querySelectorAll('.sb-item[data-tooltip]'),
      ...document.querySelectorAll('#js-profile[data-tooltip]'),
      document.querySelector('#js-sb-toggle'),
    ].filter(Boolean);

    hoverTargets.forEach(el => {
      const text = el.dataset.tooltip || 'Expand';
      el.addEventListener('mouseenter', () => {
        if (!isCollapsed) return;
        tipTimer = setTimeout(() => showTooltip(text, el), 200);
      });
      el.addEventListener('mouseleave', () => {
        clearTimeout(tipTimer);
        hideTooltip();
      });
    });
  }

  function showTooltip (text, anchor) {
    const rect = anchor.getBoundingClientRect();
    tooltip.textContent = text;
    tooltip.style.top   = (rect.top + rect.height / 2 - 13) + 'px';
    tooltip.style.left  = (rect.right + 10) + 'px';
    tooltip.classList.add('visible');
  }
  function hideTooltip () { tooltip.classList.remove('visible'); }

  /* ================================================================
     DARK MODE
  ================================================================ */
  function setupDarkMode () {
    if (!darkBtn) return;
    darkBtn.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
      updateDarkIcon(!isDark);
      try { localStorage.setItem('sb-dark', !isDark); } catch (_) {}
    });
  }
  function updateDarkIcon (isDark) {
    const icon = darkBtn?.querySelector('.material-symbols-outlined');
    if (icon) icon.textContent = isDark ? 'light_mode' : 'dark_mode';
  }

  /* ================================================================
     MORE / OVERFLOW MENU (topbar)
  ================================================================ */
  function setupMoreMenu () {
    if (!moreBtn || !moreMenu) return;
    moreBtn.addEventListener('click', e => {
      e.stopPropagation();
      moreMenu.classList.toggle('open');
    });
  }

  /* ================================================================
     OUTSIDE CLICK — close flyouts & more menu
  ================================================================ */
  function setupOutsideClick () {
    document.addEventListener('click', e => {
      /* Close flyout if click is outside flyout AND its trigger */
      if (openFlyoutId) {
        const flyoutEl = document.getElementById(openFlyoutId);
        const triggers = [
          ...document.querySelectorAll('.sb-link[data-flyout]'),
          document.getElementById('js-profile'),
          document.getElementById('js-profile-more'),
        ].filter(Boolean);

        const insideFlyout  = flyoutEl?.contains(e.target);
        const insideTrigger = triggers.some(t => t.contains(e.target));
        if (!insideFlyout && !insideTrigger) closeFlyout();
      }

      /* Close topbar more menu */
      if (moreMenu?.classList.contains('open')) {
        if (!moreBtn?.contains(e.target) && !moreMenu.contains(e.target)) {
          moreMenu.classList.remove('open');
        }
      }
    });
  }

  /* ================================================================
     PERSIST STATE
  ================================================================ */
  function saveState () {
    try { localStorage.setItem('sb-collapsed', isCollapsed); } catch (_) {}
  }
  function restoreState () {
    try {
      if (localStorage.getItem('sb-collapsed') === 'true') {
        isCollapsed = true;
        sidebar?.classList.add('collapsed');
      }
      if (localStorage.getItem('sb-dark') === 'true') {
        document.documentElement.setAttribute('data-theme', 'dark');
        updateDarkIcon(true);
      }
    } catch (_) {}
  }

  /* ── Bootstrap ─────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
