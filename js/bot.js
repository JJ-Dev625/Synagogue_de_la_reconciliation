/* ==========================================================================
   AYLO Église — mascotte libre et guide (comportement inspiré du Veilleur Bot)
   Il marche, saute, salue, dort, parle dans une bulle, désigne un élément
   (anneau doré) et s'en approche. Visite guidée, menu, silence, glisser-déposer.
   <script src="js/bot.js" defer></script>   (la racine du site est détectée)
   API : window.Aylo.say(html, opts) · goTo(sel) · hide() · tour() · menu() · mute() · unmute() · isMuted()
   Les messages acceptent du HTML : échapper toute donnée utilisateur.
   ========================================================================== */
(() => {
    'use strict';

    /* ---------- Outils ---------- */
    const script = document.currentScript;
    const ROOT = script && script.src ? script.src.replace(/js\/bot\.js.*$/, '') : '';
    const url = (p) => (/^(https?:|#|mailto:|tel:)/.test(p) ? p : ROOT + p);
    const $ = (s, p = document) => p.querySelector(s);
    const $$ = (s, p = document) => [...p.querySelectorAll(s)];
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const rand = (a, b) => a + Math.random() * (b - a);
    const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
    const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    const safe = (fn, d = null) => { try { return fn(); } catch { return d; } };
    const store = { get: (k) => safe(() => localStorage.getItem(k)), set: (k, v) => safe(() => localStorage.setItem(k, v)) };
    const session = { get: (k) => safe(() => sessionStorage.getItem(k)), set: (k, v) => safe(() => sessionStorage.setItem(k, v)) };
    const plain = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent || ''; };
    const norm = (p) => p.replace(/index\.html$/, '');

    /* ---------- Image (nom du fichier ici) ---------- */
    const IMG = url('images/aylo.jpg');
    const RATIO = 370 / 600;
    const KEY_MUTED = 'aylo_muted', KEY_SEEN = 'aylo_seen';

    /* ---------- Config par page ----------
       welcome : message d'accueil · tip : conseil spontané { sel, text }
       actions : boutons propres à la page · tour : étapes { sel, title, text }
       Sans "tour", la visite est fabriquée à partir des sections de la page. */
    const L = {
        live:       { label: '📡 Culte en direct',        href: 'pages/multimedia/direct.html' },
        contact:    { label: '🙏 Prière / nous écrire',   href: 'pages/contact.html' },
        programme:  { label: '📅 Programmes et cultes',   href: 'pages/programme.html' },
        apropos:    { label: '⛪ Découvrir la vision',    href: 'pages/a-propos.html' },
        communaute: { label: '🤝 Rejoindre un département', href: 'pages/communaute/index.html' },
        medias:     { label: '🎬 Bibliothèque médias',    href: 'pages/multimedia/index.html' }
    };
    const PAGES = {
        index: {
            welcome: 'Bienvenue sur le portail de <strong>La Synagogue de la Réconciliation</strong> ! Je suis <strong>AYLO</strong>, votre guide. Je peux vous faire visiter la page ou vous accompagner où vous voulez.',
            tip: { sel: '.pour-vous-section .section-heading', text: 'Premier pas ? Les cartes <strong>« Pour vous »</strong> vous mènent à la prière du salut, à la prière ou aux départements.' },
            actions: [{ label: '🙏 Prière du salut', href: 'pages/contact.html' }, { label: '🤝 Intégrer la famille', href: 'pages/communaute/index.html' }, L.live],
            tour: [
                { sel: '.logo', title: 'Votre repère', text: 'Ce logo vous ramène à l’accueil depuis n’importe quelle page.' },
                { sel: '.desktop-nav', title: 'Le menu principal', text: 'L’Église, Programmes, Communauté, Médias et Contact.' },
                { sel: '#menuToggle', title: 'Le menu', text: 'Touchez ce bouton : l’Église, les programmes, les départements, les médias et l’interrupteur Aylo.' },
                { sel: '.live-badge-btn', title: 'Culte en direct', text: 'Quand ce badge rouge pulse, suivez le culte en direct.' },
                { sel: '#themeToggle', title: 'Clair ou sombre', text: 'Changez l’apparence du site. Votre choix est mémorisé.' },
                { sel: '.hero-actions', title: 'Pour commencer', text: 'Rejoignez le culte en direct ou découvrez la vision de l’Église.' },
                { sel: '.pour-vous-section .section-heading', title: 'Pour vous', text: 'Prière du salut, besoin de prière, intégrer la famille, servir : choisissez votre prochain pas.' },
                { sel: '.responsables-section .section-heading', title: 'Les responsables', text: 'Faites connaissance avec le Docteur Salomon et la Prophétesse Elysée.' },
                { sel: '.communautes-banner-section .section-heading', title: 'Les communautés', text: 'Louange, jeunesse, intercession, Ecodim, sécurité &amp; accueil, audiovisuel : trouvez votre département.' },
                { sel: '.bottom-nav', title: 'Navigation rapide', text: 'Sur téléphone, cette barre donne un accès direct aux pages essentielles.' }
            ]
        },
        'a-propos': { welcome: 'Vous êtes sur la page de l’Église. Je vous la fais visiter ?', actions: [L.programme, L.communaute, L.live] },
        programme:  { welcome: 'Ici, les horaires des cultes et des rencontres.',               actions: [L.live, L.contact, L.apropos] },
        contact:    { welcome: 'Une prière à confier ou un message ? Vous êtes au bon endroit.', actions: [L.programme, L.communaute, L.live] },
        'pour-vous':{ welcome: 'Explorez les parcours et démarches qui vous correspondent.',  actions: [L.contact, L.communaute, L.live] },
        communaute: { welcome: 'Chaque département est un foyer de service. Je vous aide à vous repérer.', actions: [L.contact, L.programme, L.live] },
        louange:    { welcome: 'Chant, instruments, direction musicale et répétitions au service de Dieu.', actions: [L.communaute, L.contact, L.live] },
        jeunes:     { welcome: 'Découvrez la dynamique et les rencontres de la jeunesse.',      actions: [L.communaute, L.contact, L.live] },
        intercession:{ welcome: 'Un espace dédié à la prière et à l’intercession pour l’Église et les nations.', actions: [L.communaute, L.contact, L.live] },
        ecodim:     { welcome: 'L’accueil et l’encadrement des enfants : chaque génération compte.', actions: [L.communaute, L.contact, L.live] },
        'securite-accueil': { welcome: 'Accueil, orientation, vigilance et ordre lors des rassemblements.', actions: [L.communaute, L.contact, L.live] },
        audiovisuel:{ welcome: 'Son, image, diffusion et supports multimédia au service des cultes.', actions: [L.communaute, L.medias, L.live] },
        multimedia: { welcome: 'Direct, photos, vidéos et documents : je peux vous orienter.',  actions: [L.live, L.programme, L.contact] },
        direct:     {
            welcome: 'Voici l’espace du <strong>direct</strong>. Vous pouvez consulter le flux ou partager le lien.',
            tip: { sel: '.direct-player-shell', text: 'Quand une diffusion est active, le lecteur apparaît ici.' },
            actions: [L.programme, { label: '🎥 Voir les vidéos', href: 'pages/multimedia/videos.html' }, L.contact]
        },
        photos:     { welcome: 'Parcourez les galeries photos par année et par événement.',    actions: [L.medias, { label: '🎥 Voir les vidéos', href: 'pages/multimedia/videos.html' }, L.live] },
        videos:     { welcome: 'Retrouvez nos prédications, enseignements et moments forts.',  actions: [L.live, { label: '📄 Documents', href: 'pages/multimedia/documents.html' }, L.contact] },
        documents:  { welcome: 'Filtrez nos supports d’enseignement, programmes et ressources.', actions: [L.medias, L.programme, L.contact] }
    };
    const file = location.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
    const page = Object.assign({ welcome: 'Je suis là pour vous guider sur le site.', actions: [L.live, L.programme, L.contact] }, PAGES[document.body.dataset.page || file] || {});

    /* ---------- Lecture de la page ---------- */
    const visible = (el) => {
        if (!el) return false;
        const r = el.getBoundingClientRect(), st = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none';
    };
    const findVisible = (sel) => { for (const s of [].concat(sel)) { const el = $(s); if (visible(el)) return el; } return null; };
    const userTyping = () => { const a = document.activeElement; return !!a && /^(INPUT|TEXTAREA)$/.test(a.tagName); };
    const samePage = (href) => { const u = safe(() => new URL(url(href), location.href)); return !!u && norm(u.pathname) === norm(location.pathname) && !u.hash; };

    const readSections = () => $$('main section').map((el) => {
        const h2 = $('.section-heading h2, h2', el), h1 = $('h1', el);
        const label = (el.dataset.aylo || (h2 ? h2.textContent : h1 ? 'Accueil' : '')).replace(/\s+/g, ' ').trim();
        return { el, head: $('.section-heading, h1', el) || el, label: label.length > 38 ? label.slice(0, 36) + '…' : label };
    }).filter((s) => s.label && visible(s.el));

    const tourSteps = () => page.tour
        ? page.tour.map((s) => ({ el: findVisible(s.sel), text: '<strong>' + s.title + '</strong><br>' + s.text })).filter((s) => s.el)
        : readSections().map((s) => ({ el: s.head, text: 'Voici la section <strong>« ' + s.label + ' »</strong>.' }));

    const seen = (k, persist) => persist ? !!(safe(() => JSON.parse(store.get(KEY_SEEN) || '{}'), {}))[k] : session.get('aylo_' + k) === '1';
    const mark = (k, persist) => {
        if (!persist) return session.set('aylo_' + k, '1');
        const o = safe(() => JSON.parse(store.get(KEY_SEEN) || '{}'), {});
        o[k] = true; store.set(KEY_SEEN, JSON.stringify(o));
    };

    /* ---------- Visage : expressions dessinées sur l'écran du robot ---------- */
    const Y = '#FFE600';
    const eye = (cx, cy, rx = 15, ry = 16) => '<ellipse class="eye" cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + Y + '"/>';
    const arc = (d) => '<path d="' + d + '" fill="none" stroke="' + Y + '" stroke-width="8" stroke-linecap="round"/>';
    const SMILE = arc('M129 88 Q151 108 173 88');
    const EXPR = {
        happy:     eye(119, 65) + eye(176, 60) + SMILE,
        wink:      eye(119, 65) + arc('M163 64 Q176 48 189 64') + SMILE,
        joy:       arc('M105 70 Q119 52 133 70') + arc('M163 66 Q176 48 189 66') + '<path d="M127 86 Q151 114 175 86 Z" fill="' + Y + '"/>',
        surprised: eye(119, 65, 17, 20) + eye(176, 60, 17, 20) + '<ellipse cx="151" cy="96" rx="9" ry="11" fill="' + Y + '"/>',
        thinking:  eye(124, 59) + eye(181, 54) + arc('M138 96 L164 96'),
        talking:   eye(119, 65) + eye(176, 60) + '<ellipse class="mouth" cx="151" cy="92" rx="14" ry="9" fill="' + Y + '"/>',
        sleepy:    arc('M105 66 Q119 78 133 66') + arc('M163 61 Q176 73 189 61') + arc('M141 95 L161 95') +
                   '<text class="zz" x="236" y="34" fill="#D4AF37" font-size="28" font-weight="800">z</text>'
    };
    const FACE = '<svg class="aylo-face" viewBox="0 0 370 600" aria-hidden="true">' +
        '<rect x="99.4" y="44.7" width="103.8" height="62.4" rx="26" fill="#070908"/>' +
        '<g transform="translate(154.2 67.7) scale(1.004) translate(-147.5 -62.5)"><g class="expr"></g></g></svg>';

    /* ---------- État & DOM ---------- */
    let root, bubble, ghostEl, typedEl, actionsEl, bodyBtn, srEl, spot, face;
    let W = 92, H = 150, pos = { x: 0, y: 0 }, side = null;
    let speaking = false, busy = false, dragging = false, sleeping = false, muted = false, tourActive = false;
    let progScroll = false, skipTyping = false, token = 0, spotEl = null, lastAuto = 0, autoCount = 0;
    let typingT, hideT, roamT, idleT, moodT;

    /* ---------- Synchronisation interrupteur sidebar ---------- */
    function syncSidebarSwitch() {
        const toggle = $('#ayloSidebarToggle');
        const status = $('#ayloSidebarStatus');
        const active = !muted;
        if (toggle) {
            toggle.setAttribute('aria-checked', String(active));
            toggle.classList.toggle('is-active', active);
            toggle.classList.toggle('is-muted', muted);
        }
        if (status) {
            status.textContent = active ? 'Activé' : 'Désactivé';
        }
        if (root) {
            root.classList.toggle('is-muted', muted);
            root.hidden = muted;
        }
    }

    function bindSidebarSwitch() {
        const toggle = $('#ayloSidebarToggle');
        if (!toggle || toggle.dataset.ayloBound === '1') return;
        toggle.dataset.ayloBound = '1';
        toggle.addEventListener('click', () => {
            if (muted) unmute();
            else mute();
        });
    }

    function build() {
        root = document.createElement('div');
        root.className = 'aylo';
        root.dataset.bubble = 'above';
        root.dataset.facing = 'right';
        root.setAttribute('role', 'complementary');
        root.setAttribute('aria-label', 'AYLO, assistant');
        root.innerHTML =
            '<div class="aylo-bubble"><button type="button" class="aylo-close" aria-label="Fermer la bulle">×</button>' +
            '<div class="aylo-text"><div class="aylo-ghost" aria-hidden="true"></div><div class="aylo-typed" aria-hidden="true"></div></div>' +
            '<div class="aylo-actions"></div></div>' +
            '<button type="button" class="aylo-body" aria-haspopup="true" aria-label="AYLO : ouvrir le menu d’aide (glissez pour me déplacer)">' +
            '<span class="aylo-tilt"><span class="aylo-sprite"><img class="aylo-img" src="' + IMG + '" alt="" draggable="false">' + FACE + '</span></span></button>' +
            '<span class="aylo-sr" role="status" aria-live="polite"></span>';
        spot = document.createElement('div');
        spot.className = 'aylo-spot';
        spot.setAttribute('aria-hidden', 'true');
        document.body.append(spot, root);
        bubble = $('.aylo-bubble', root); ghostEl = $('.aylo-ghost', root); typedEl = $('.aylo-typed', root);
        actionsEl = $('.aylo-actions', root); bodyBtn = $('.aylo-body', root); srEl = $('.aylo-sr', root); face = $('.expr', root);
        setMood('happy');
    }

    function size() {
        H = innerWidth <= 650 ? 128 : 150;
        W = Math.round(H * RATIO);
        root.style.width = W + 'px';
        root.style.height = H + 'px';
    }

    /* ---------- Humeur ---------- */
    const rest = () => (sleeping ? 'sleepy' : 'happy');
    function setMood(m, ms) {
        face.innerHTML = EXPR[m] || EXPR.happy;
        clearTimeout(moodT);
        if (ms) moodT = setTimeout(() => setMood(rest()), ms);
    }
    function flash(cls, ms) {
        root.classList.remove(cls);
        void root.offsetWidth;
        root.classList.add(cls);
        setTimeout(() => root.classList.remove(cls), ms);
    }
    const wave = () => flash('waving', 1800);
    const jump = () => flash('jump', 700);
    function doSleep() {
        if (speaking || dragging || busy) return;
        sleeping = true; root.dataset.state = 'sleep'; setMood('sleepy');
    }
    function wake() {
        if (!sleeping) return;
        sleeping = false; root.dataset.state = 'idle';
        if (!speaking) setMood('surprised', 700);
    }
    const resetIdle = () => { clearTimeout(idleT); idleT = setTimeout(doSleep, 75000); };

    /* ---------- Zones & déplacements ---------- */
    function bounds() {
        const vw = document.documentElement.clientWidth, vh = innerHeight;
        let top = 10, bottom = vh - 10;
        const hd = $('.site-header');
        if (hd) { const r = hd.getBoundingClientRect(); if (r.height > 0 && r.bottom > 0) top = Math.max(top, r.bottom + 8); }
        const nav = $('.bottom-nav');
        if (nav && getComputedStyle(nav).display !== 'none') { const r = nav.getBoundingClientRect(); if (r.height > 0) bottom = Math.min(bottom, r.top - 8); }
        return { left: 8, right: vw - 8, top, bottom, vw, vh };
    }
    function clampPos(x, y) {
        const b = bounds();
        return { x: clamp(x, b.left, b.right - W), y: clamp(y, b.top, Math.max(b.top, b.bottom - H)) };
    }
    function instantPlace(p) {
        root.style.transitionDuration = '0ms, 300ms';
        root.style.transform = 'translate3d(' + p.x + 'px,' + p.y + 'px,0)';
    }
    function moveTo(x, y) {
        const c = clampPos(x, y), dx = c.x - pos.x, dy = c.y - pos.y, dist = Math.hypot(dx, dy);
        if (dist < 4) return Promise.resolve();
        if (reduce()) { pos = c; instantPlace(c); return Promise.resolve(); }
        const dur = Math.min(2400, Math.max(500, dist * 5.5));
        root.dataset.facing = dx < -6 ? 'left' : dx > 6 ? 'right' : root.dataset.facing;
        root.classList.add('walking');
        busy = true;
        root.style.transitionDuration = dur + 'ms, 300ms';
        root.style.transform = 'translate3d(' + c.x + 'px,' + c.y + 'px,0)';
        pos = c;
        return new Promise((resolve) => {
            let t;
            const done = () => { clearTimeout(t); root.removeEventListener('transitionend', onEnd); root.classList.remove('walking'); busy = false; resolve(); };
            const onEnd = (e) => { if (e.target === root && e.propertyName === 'transform') done(); };
            t = setTimeout(done, dur + 120);
            root.addEventListener('transitionend', onEnd);
        });
    }

    async function goTo(target, o) {
        const el = typeof target === 'string' ? findVisible(target) : target;
        if (!el || !visible(el)) return null;
        let b = bounds(), r = el.getBoundingClientRect();
        if (r.top < b.top || r.bottom > b.bottom) {
            progScroll = true;
            el.scrollIntoView({ block: 'center', behavior: reduce() ? 'auto' : 'smooth' });
            await sleep(reduce() ? 50 : 650);
            progScroll = false;
            b = bounds(); r = el.getBoundingClientRect();
        }
        const BH = 130, cx = r.left + r.width / 2 - W / 2, cy = r.top + r.height / 2 - H / 2;
        const cands = [
            { s: 'below', x: cx, y: r.bottom + 12, ok: b.bottom - (r.bottom + 12 + H) >= BH },
            { s: 'above', x: cx, y: r.top - H - 12, ok: (r.top - H - 12) - b.top >= BH },
            { s: null, x: r.right + 10, y: cy, ok: r.right + 10 + W <= b.right },
            { s: null, x: r.left - W - 10, y: cy, ok: r.left - 10 - W >= b.left }
        ];
        const pick = cands.find((c) => c.ok);
        side = pick ? pick.s : null;
        if (pick) await moveTo(pick.x, pick.y);
        if (!o || o.spotlight !== false) showSpot(el);
        return el;
    }
    function updateSpot() {
        if (!spotEl) return;
        const r = spotEl.getBoundingClientRect(), p = 6;
        const top = Math.max(r.top, 0), bot = Math.min(r.bottom, innerHeight);
        Object.assign(spot.style, { left: r.left - p + 'px', top: top - p + 'px', width: r.width + 2 * p + 'px', height: Math.max(bot - top, 0) + 2 * p + 'px' });
    }
    function showSpot(el) { spotEl = el; updateSpot(); spot.classList.add('on'); }
    function hideSpot() { spotEl = null; spot.classList.remove('on'); }

    /* ---------- Bulle ---------- */
    function placeBubble(forced) {
        const b = bounds(), bw = bubble.offsetWidth, bh = bubble.offsetHeight;
        root.dataset.bubble = forced || (pos.y - b.top - 8 >= bh + 14 ? 'above' : 'below');
        const ideal = pos.x + W / 2 - bw / 2;
        root.style.setProperty('--bx', clamp(ideal, 10, b.vw - bw - 10) - ideal + 'px');
    }
    function typeInto(el, html, my) {
        el.innerHTML = html;
        if (reduce()) return Promise.resolve();
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), items = [];
        let n;
        while ((n = walker.nextNode())) items.push({ node: n, text: n.nodeValue });
        items.forEach((it) => { it.node.nodeValue = ''; });
        let idx = 0, count = 0;
        skipTyping = false;
        return new Promise((resolve) => {
            const tick = () => {
                if (my !== token) return resolve();
                if (skipTyping) { items.forEach((it) => { it.node.nodeValue = it.text; }); return resolve(); }
                if (idx >= items.length) return resolve();
                const it = items[idx];
                count += 2;
                it.node.nodeValue = it.text.slice(0, count);
                if (count >= it.text.length) { idx++; count = 0; }
                typingT = setTimeout(tick, 22);
            };
            tick();
        });
    }
    function buildActions(list) {
        actionsEl.innerHTML = '';
        (list || []).forEach((a) => {
            const node = document.createElement(a.href ? 'a' : 'button');
            node.className = 'aylo-chip' + (a.ghost ? ' is-ghost' : '') + (a.primary ? ' is-primary' : '');
            node.textContent = a.label;
            if (a.href) node.href = url(a.href); else node.type = 'button';
            node.addEventListener('click', () => { if (!a.keep) hide(); if (a.run) a.run(); });
            actionsEl.append(node);
        });
    }

    /* options : mood, target, spotlight, actions[{label, run, href, ghost, primary, keep}],
                 sticky, hold(ms), once(clé), persist, auto (spontané), soft (respecte le silence) */
    async function say(html, o) {
        const opts = Object.assign({ mood: 'happy', actions: [], target: null, spotlight: true }, o || {});
        if (muted && !opts.allowWhenMuted) return false;
        if ((opts.auto || opts.soft) && muted) return false;
        if (opts.auto) {
            if (speaking || userTyping() || document.hidden) return false;
            if (Date.now() - lastAuto < 12000 || autoCount >= 3) return false;
        }
        if (opts.once && seen(opts.once, opts.persist)) return false;
        if (opts.once) mark(opts.once, opts.persist);
        if (opts.auto) { lastAuto = Date.now(); autoCount++; }

        const my = ++token;
        wake(); clearTimeout(hideT); clearTimeout(typingT); hideSpot();
        speaking = true; root.classList.add('speaking'); setMood('happy'); side = null;
        if (opts.target) await goTo(opts.target, { spotlight: opts.spotlight });
        if (my !== token) return false;

        ghostEl.innerHTML = html;
        buildActions(opts.actions);
        placeBubble(side);
        bubble.classList.add('show');
        srEl.textContent = plain(html);
        setMood('talking');
        await typeInto(typedEl, html, my);
        if (my !== token) return false;
        setMood(opts.mood);
        if (!opts.sticky) {
            const ms = opts.hold != null ? opts.hold : Math.max(4500, plain(html).length * 55) + (opts.actions.length ? 9000 : 0);
            hideT = setTimeout(hide, ms);
        }
        return true;
    }
    function hide() {
        token++;
        clearTimeout(hideT); clearTimeout(typingT);
        bubble.classList.remove('show');
        root.classList.remove('speaking');
        hideSpot();
        speaking = false; tourActive = false;
        setMood(rest());
        if (muted) doSleep();
        scheduleRoam();
    }

    /* ---------- Errance ---------- */
    function scheduleRoam() {
        clearTimeout(roamT);
        if (muted || reduce()) return;
        roamT = setTimeout(roam, rand(22000, 38000));
    }
    async function roam() {
        if (speaking || dragging || busy || document.hidden || userTyping() || sleeping || muted) return scheduleRoam();
        const b = bounds();
        const xs = [b.left + 4, b.right - W - 4], ys = [b.top + 10, (b.top + b.bottom - H) / 2, b.bottom - H - 2];
        const pts = xs.flatMap((x) => ys.map((y) => ({ x, y }))).filter((p) => Math.hypot(p.x - pos.x, p.y - pos.y) > 120);
        if (pts.length) {
            const p = pts[Math.floor(Math.random() * pts.length)];
            await moveTo(p.x, p.y);
            if (Math.random() < 0.35) wave(); else if (Math.random() < 0.3) setMood('wink', 1400);
        }
        scheduleRoam();
    }

    /* ---------- Menu, sections, silence ---------- */
    function menu(viaKeyboard) {
        const acts = [];
        if (tourSteps().length) acts.push({ label: '🧭 Visite guidée', run: tour, primary: true });
        if (readSections().length > 1) acts.push({ label: '📍 Aller à une section', run: sectionsMenu, keep: true });
        const names = new Set();
        page.actions.concat([L.contact]).forEach((a) => {
            if (acts.length >= 5 || names.has(a.label) || samePage(a.href)) return;
            names.add(a.label); acts.push(a);
        });
        acts.push(muted ? { label: '🔔 Réveille-toi', run: unmute, ghost: true } : { label: '🔇 Silence', run: mute, ghost: true });
        say('Que souhaitez-vous faire ?', { actions: acts, hold: 20000 }).then((shown) => {
            if (shown && viaKeyboard) { const c = $('.aylo-chip', actionsEl); if (c) c.focus(); }
        });
    }
    function sectionsMenu() {
        const acts = readSections().map((s) => ({ label: '📍 ' + s.label, run: () => say('Voilà ! 👇', { target: s.head, hold: 4500 }) }));
        acts.push({ label: '← Retour', run: menu, ghost: true, keep: true });
        say('Quelle section voulez-vous voir ?', { actions: acts, sticky: true });
    }
    function mute() {
        muted = true;
        store.set(KEY_MUTED, 'true');
        clearTimeout(roamT);
        clearTimeout(hideT);
        clearTimeout(typingT);
        bubble.classList.remove('show');
        root.classList.remove('speaking');
        hideSpot();
        speaking = false;
        tourActive = false;
        doSleep();
        syncSidebarSwitch();
        srEl.textContent = 'Assistant Aylo désactivé.';
    }
    function unmute() {
        muted = false;
        store.set(KEY_MUTED, 'false');
        syncSidebarSwitch();
        const b = bounds(), home = { x: b.right - W - 4, y: b.bottom - H - 2 };
        pos = clampPos(pos.x || home.x, pos.y || home.y);
        instantPlace(pos);
        wake();
        scheduleRoam();
        jump();
        say('Me revoilà ! 💪 Je vous guide quand vous voulez.', { mood: 'surprised' });
    }
    const isMuted = () => muted;

    /* ---------- Visite guidée ---------- */
    function tour() {
        const steps = tourSteps();
        if (!steps.length) { say('Il n’y a rien à visiter ici pour le moment 😅', {}); return; }
        let i = 0;
        tourActive = true;
        const end = (done) => { hide(); if (done) { jump(); say('Voilà, vous connaissez l’essentiel ! 🎉 Touchez-moi à tout moment.', { mood: 'surprised' }); } };
        const next = () => { i++; if (i < steps.length) show(); else end(true); };
        function show() {
            say('<span class="aylo-step">' + (i + 1) + '/' + steps.length + '</span>' + steps[i].text, {
                target: steps[i].el, sticky: true,
                actions: [
                    { label: i === steps.length - 1 ? 'Terminer ✓' : 'Suivant →', run: next, keep: true, primary: true },
                    { label: 'Quitter', run: () => end(false), ghost: true }
                ]
            });
        }
        show();
    }

    /* ---------- Accueil & conseils ---------- */
    function pageTip() {
        const t = page.tip;
        if (t && findVisible(t.sel)) say(t.text, { auto: true, once: 'tip-' + (document.body.dataset.page || file), target: t.sel });
    }
    function intro() {
        say(page.welcome, {
            once: 'welcome', persist: true,
            actions: [{ label: '🧭 Visite guidée', run: tour, primary: true }, { label: 'Plus tard', ghost: true }]
        }).then((shown) => {
            if (shown) return wave();
            if (!muted) setTimeout(pageTip, 6000);
        });
    }

    /* ---------- Événements ---------- */
    function bindUI() {
        let drag = null, suppress = false;
        bodyBtn.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 || muted) return;
            drag = { sx: e.clientX, sy: e.clientY, ox: e.clientX - pos.x, oy: e.clientY - pos.y, moved: false, id: e.pointerId };
        });
        addEventListener('pointermove', (e) => {
            if (!drag) return;
            if (!drag.moved) {
                if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 7) return;
                drag.moved = true; dragging = true;
                root.classList.add('dragging'); setMood('surprised'); hideSpot();
                safe(() => bodyBtn.setPointerCapture(drag.id));
            }
            pos = clampPos(e.clientX - drag.ox, e.clientY - drag.oy);
            instantPlace(pos);
            if (bubble.classList.contains('show')) placeBubble();
        });
        const endDrag = () => {
            if (!drag) return;
            if (drag.moved) { suppress = true; setTimeout(() => { suppress = false; }, 60); setMood('joy', 1300); jump(); }
            root.classList.remove('dragging'); dragging = false; drag = null;
            scheduleRoam();
        };
        addEventListener('pointerup', endDrag);
        addEventListener('pointercancel', endDrag);

        bodyBtn.addEventListener('click', (e) => {
            if (suppress || muted) return;
            wake();
            if (bubble.classList.contains('show') && !tourActive) return hide();
            menu(e.detail === 0);
        });
        bodyBtn.addEventListener('keydown', (e) => {
            if (muted) return;
            const k = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
            if (!k) return;
            e.preventDefault();
            pos = clampPos(pos.x + k[0], pos.y + k[1]); instantPlace(pos);
            if (bubble.classList.contains('show')) placeBubble();
        });
        $('.aylo-close', root).addEventListener('click', hide);
        bubble.addEventListener('click', () => { skipTyping = true; });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && bubble.classList.contains('show')) hide(); });
        ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => addEventListener(ev, () => { resetIdle(); if (sleeping && !muted) wake(); }, { passive: true }));
        addEventListener('scroll', () => { if (spotEl && !progScroll) hideSpot(); }, { passive: true });
        const reclamp = () => {
            size();
            pos = clampPos(pos.x, pos.y);
            instantPlace(pos);
            if (bubble.classList.contains('show')) placeBubble();
            updateSpot();
            bindSidebarSwitch();
            syncSidebarSwitch();
        };
        addEventListener('resize', reclamp);
        addEventListener('orientationchange', reclamp);
        setInterval(() => {
            if (sleeping || dragging || muted) return;
            root.classList.add('blink');
            setTimeout(() => root.classList.remove('blink'), 140);
        }, 4200);
    }

    /* ---------- Initialisation ---------- */
    function init() {
        if ($('.aylo')) return;
        muted = store.get(KEY_MUTED) === 'true';
        build(); size(); bindUI(); bindSidebarSwitch(); syncSidebarSwitch();
        const b = bounds(), home = { x: b.right - W - 4, y: b.bottom - H - 2 };
        if (muted) {
            pos = home;
            instantPlace(pos);
            doSleep();
            return;
        }
        pos = { x: b.vw + 20, y: home.y };            // entre par la droite de l'écran
        instantPlace(pos);
        root.classList.add('is-ready');
        setTimeout(async () => {
            if (muted) return;
            await moveTo(home.x, home.y);
            if (muted) return doSleep();
            intro();
        }, 700);
        scheduleRoam(); resetIdle();
    }

    window.Aylo = { say, goTo, hide, tour, menu, mute, unmute, isMuted };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
