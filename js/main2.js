/* =========================================================
   LA SYNAGOGUE DE LA RÉCONCILIATION — JS COMMUN
   <script src="js/main.js" defer></script>  (../js/main.js dans /pages)
========================================================= */
(() => {
    'use strict';

    const script = document.currentScript;
    const ROOT = script && script.src ? script.src.replace(/js\/main\.js.*$/, '') : '/';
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

    /* ---------- Thème clair / sombre ---------- */
    const themeToggle = $('#themeToggle');
    const drawerThemeToggle = $('#drawerThemeToggle');

    const updateThemeIcons = (dark) => {
        if (themeToggle) themeToggle.innerHTML = '<i class="fa-solid ' + (dark ? 'fa-sun' : 'fa-moon') + '"></i>';
        if (drawerThemeToggle) {
            drawerThemeToggle.innerHTML = dark
                ? '<i class="fa-solid fa-sun"></i><span>Mode clair</span>'
                : '<i class="fa-solid fa-moon"></i><span>Mode sombre</span>';
        }
    };
    const setTheme = (theme) => {
        const dark = theme === 'dark';
        document.body.classList.toggle('dark', dark);
        store.set('theme', dark ? 'dark' : 'light');
        updateThemeIcons(dark);
    };
    const toggleTheme = () => setTheme(document.body.classList.contains('dark') ? 'light' : 'dark');

    setTheme(store.get('theme') === 'dark' ? 'dark' : 'light');
    if (themeToggle) themeToggle.addEventListener('click', toggleTheme);
    if (drawerThemeToggle) drawerThemeToggle.addEventListener('click', toggleTheme);

    /* ---------- Lien actif automatique (toutes les pages) ---------- */
    const clean = (p) => p.replace(/index\.html$/, '');
    $$('.nav-link, .bottom-nav-item').forEach((a) => {
        const u = new URL(a.getAttribute('href'), location.href);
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
        $$('.hero-arrow').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.dir))));
        const hero = $('.hero-international');
        if (hero) {
            hero.addEventListener('mouseenter', stop);
            hero.addEventListener('mouseleave', start);

            /* Glisser du doigt pour changer d'image */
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
        navigator.serviceWorker.register(ROOT + 'sw.js').catch((err) => console.log('SW error:', err));
    }
})();


