/* =========================================================
   LA SYNAGOGUE DE LA RÉCONCILIATION — JS COMMUN
   <script src="js/main.js" defer></script>  (../js/main.js ou ../../js/main.js)
========================================================= */
(() => {
    'use strict';

    const script = document.currentScript;
    const ROOT = script && script.src ? script.src.replace(/js\/main\.js.*$/, '') : './';
    const $ = (s, p = document) => p.querySelector(s);
    const $$ = (s, p = document) => [...p.querySelectorAll(s)];
    const store = {
        get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
        set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* stockage indisponible */ } }
    };

    /* ---------- Menu mobile ---------- */
    const menuToggle = $('#menuToggle');
    const closeMenu = $('#closeMenu');
    const sideMenu = $('#sideMenu');
    const menuOverlay = $('#menuOverlay');

    if (menuToggle && sideMenu && menuOverlay) {
        const setMenu = (open) => {
            sideMenu.classList.toggle('open', open);
            menuOverlay.classList.toggle('open', open);
            document.body.classList.toggle('menu-open', open);
            menuToggle.setAttribute('aria-expanded', String(open));
            sideMenu.setAttribute('aria-hidden', String(!open));
        };
        menuToggle.addEventListener('click', () => setMenu(true));
        if (closeMenu) closeMenu.addEventListener('click', () => setMenu(false));
        menuOverlay.addEventListener('click', () => setMenu(false));
        $$('.mobile-menu a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    }

    /* ---------- Sous-menu multimédia (mobile) ---------- */
    const multimediaToggle = $('#multimediaToggle');
    const multimediaSubmenu = $('#multimediaSubmenu');
    if (multimediaToggle && multimediaSubmenu) {
        multimediaToggle.addEventListener('click', () => {
            const open = multimediaToggle.classList.toggle('open');
            multimediaSubmenu.classList.toggle('open', open);
            multimediaToggle.setAttribute('aria-expanded', String(open));
        });
    }

    /* ---------- Sous-menu communauté (mobile) ---------- */
    const communityToggle = $('#communityToggle');
    const communitySubmenu = $('#communitySubmenu');
    if (communityToggle && communitySubmenu) {
        communityToggle.addEventListener('click', () => {
            const open = communityToggle.classList.toggle('open');
            communitySubmenu.classList.toggle('open', open);
            communityToggle.setAttribute('aria-expanded', String(open));
        });
    }

    /* ---------- Activation / désactivation d'Aylo (sidebar) ---------- */
    const ayloToggle = $('#ayloSidebarToggle');
    const ayloStatus = $('#ayloSidebarStatus');

    const getStoredAyloEnabled = () => {
        const muted = store.get('aylo_muted');
        if (muted !== null) return muted !== 'true';
        return store.get('aylo_enabled') !== 'false';
    };

    const syncAyloSidebarUI = (enabled) => {
        const isEnabled = Boolean(enabled);
        document.body.classList.toggle('aylo-disabled', !isEnabled);

        if (ayloToggle) {
            ayloToggle.setAttribute('aria-checked', String(isEnabled));
            ayloToggle.classList.toggle('active', isEnabled);
            ayloToggle.classList.toggle('is-active', isEnabled);
            ayloToggle.classList.toggle('is-muted', !isEnabled);
        }
        if (ayloStatus) {
            ayloStatus.textContent = isEnabled ? 'Activé' : 'Désactivé';
        }
    };

    const applyAyloState = (enabled, emitEvent = true) => {
        const isEnabled = Boolean(enabled);
        store.set('aylo_muted', String(!isEnabled));
        store.set('aylo_enabled', String(isEnabled));
        syncAyloSidebarUI(isEnabled);

        if (emitEvent) {
            if (window.Aylo) {
                if (isEnabled && typeof window.Aylo.unmute === 'function') window.Aylo.unmute();
                if (!isEnabled && typeof window.Aylo.mute === 'function') window.Aylo.mute();
            }
            document.dispatchEvent(new CustomEvent('aylo:toggle', { detail: { enabled: isEnabled } }));
        }
    };

    syncAyloSidebarUI(getStoredAyloEnabled());

    if (ayloToggle) {
        ayloToggle.addEventListener('click', () => {
            const nextState = ayloToggle.getAttribute('aria-checked') !== 'true';
            applyAyloState(nextState, true);
        });
    }

    document.addEventListener('aylo:state', (e) => {
        if (e.detail && typeof e.detail.muted === 'boolean') {
            store.set('aylo_enabled', String(!e.detail.muted));
            syncAyloSidebarUI(!e.detail.muted);
        }
    });

    /* ---------- Thème clair / sombre (header) ---------- */
    const themeToggle = $('#themeToggle');

    const updateThemeIcon = (dark) => {
        if (themeToggle) {
            themeToggle.innerHTML = '<i class="fa-solid ' + (dark ? 'fa-sun' : 'fa-moon') + '"></i>';
        }
    };
    const setTheme = (theme) => {
        const dark = theme === 'dark';
        document.body.classList.toggle('dark', dark);
        store.set('theme', dark ? 'dark' : 'light');
        updateThemeIcon(dark);
    };
    const toggleTheme = () => setTheme(document.body.classList.contains('dark') ? 'light' : 'dark');

    setTheme(store.get('theme') === 'dark' ? 'dark' : 'light');
    if (themeToggle) themeToggle.addEventListener('click', toggleTheme);

    /* ---------- Lien actif automatique (toutes les pages) ---------- */
    const clean = (p) => p.toLowerCase().replace(/index\.html$/, '');
    $$('.nav-link, .bottom-nav-item').forEach((a) => {
        const href = a.getAttribute('href');
        if (!href) return;
        let u;
        try { u = new URL(href, location.href); } catch { return; }
        if (u.hash) return;
        a.classList.toggle('active', clean(u.pathname) === clean(location.pathname));
    });

    /* ---------- Slider du hero ---------- */
    const slides = $$('.hero-slide');
    const dots = $$('.hero-dots button');
    if (slides.length && dots.length) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let current = 0;
        let timer = null;

        const show = (i) => {
            slides.forEach((s, n) => s.classList.toggle('active', n === i));
            dots.forEach((d, n) => {
                d.classList.toggle('active', n === i);
                d.setAttribute('aria-current', String(n === i));
            });
            current = i;
        };
        const stop = () => { clearInterval(timer); timer = null; };
        const start = () => { if (!timer && !reduce) timer = setInterval(() => show((current + 1) % slides.length), 7000); };

        dots.forEach((d, i) => d.addEventListener('click', () => { show(i); stop(); start(); }));
        const go = (dir) => { show((current + dir + slides.length) % slides.length); stop(); start(); };
        $$('.hero-arrow').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.dir) || 0)));
        const hero = $('.hero-international');
        if (hero) {
            hero.addEventListener('mouseenter', stop);
            hero.addEventListener('mouseleave', start);

            let sx = null;
            hero.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
            hero.addEventListener('touchend', (e) => {
                if (sx === null) return;
                const dx = e.changedTouches[0].clientX - sx;
                sx = null;
                if (Math.abs(dx) > 50) { go(dx < 0 ? 1 : -1); }
            }, { passive: true });
        }
        document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
        show(0);
        start();
    }

    /* ---------- Service Worker (chemin relatif à la racine du site) ---------- */
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register(ROOT + 'sw.js').catch((err) => console.log('SW error:', err));
        });
    }
})();
