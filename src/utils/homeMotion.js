// Motion for the university home page: scroll reveal, count-up numbers, scroll progress,
// cursor spotlight, card tilt and magnetic buttons.
//
// Everything is progressive: when the visitor prefers reduced motion (or the browser has no
// IntersectionObserver) the page is left exactly as plain, fully visible HTML.
// Returns a cleanup function, so it is safe under React StrictMode.

const REVEAL = [
    [".uh-head .uh-eyebrow", "head", 0],
    [".uh-head h2", "head", 1],
    [".uh-head .uh-head-text", "head", 2],
    [".uh-units > li", "up", 4],
    [".uh-grid3 > *, .uh-grid4 > *", "up", 4],
    [".uh-life > li", "up", 5],
    [".uh-cmp-row:not(.uh-cmp-top)", "left", 1],
    [".uh-faq details", "up", 1],
    [".uh-cta", "zoom", 1],
    [".uh-strip-in", "up", 1],
];
// Containers that only need an "is-in" flag so their children can animate (lines drawing, ticks, fills).
const FLAGS = ".uh-life, .uh-cmp, .uh-steps, .uh-units, .uh-cta";

function easeOutExpo(t) {
    return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function countUp(el, delay = 0) {
    if (el.dataset.counted) return;
    el.dataset.counted = "1";
    const end = Number(el.dataset.count);
    if (!Number.isFinite(end)) return;
    const dur = 1300;
    let start = 0;
    const tick = (now) => {
        if (!start) start = now;
        const t = Math.min((now - start) / dur, 1);
        el.textContent = String(Math.round(end * easeOutExpo(t)));
        if (t < 1) requestAnimationFrame(tick);
    };
    el.textContent = "0";
    window.setTimeout(() => requestAnimationFrame(tick), delay);
}

export function installHomeMotion(root) {
    if (!root || typeof window === "undefined") return () => {};

    const nav = document.querySelector(".uh-nav");
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
    const cleanups = [];

    // ---- scroll: progress ribbon, compact nav, soft parallax on the colour orbs ----
    let ticking = false;
    const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            ticking = false;
            const y = window.scrollY;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            nav?.style.setProperty("--uh-p", max > 0 ? (y / max).toFixed(4) : "0");
            nav?.classList.toggle("is-scrolled", y > 8);
            if (!reduced) root.style.setProperty("--uh-sy", String(Math.min(y, 1400)));
        });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    cleanups.push(() => {
        window.removeEventListener("scroll", onScroll);
        nav?.classList.remove("is-scrolled");
    });

    if (reduced || !("IntersectionObserver" in window)) return () => cleanups.forEach((f) => f());

    // ---- reveal on scroll ----
    root.classList.add("uh-motion");
    const io = new IntersectionObserver(
        (entries) => {
            for (const e of entries) {
                if (!e.isIntersecting) continue;
                const el = e.target;
                el.classList.add("is-in");
                io.unobserve(el);
                el.querySelectorAll?.("[data-count]").forEach((c) => countUp(c));
            }
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );

    for (const [selector, kind, cols] of REVEAL) {
        root.querySelectorAll(selector).forEach((el, i) => {
            if (!el.dataset.rv) {
                el.dataset.rv = kind;
                const step = kind === "head" ? 110 : 80;
                const slot = cols > 1 ? i % cols : cols === 1 ? Math.min(i, 6) : i;
                el.style.setProperty("--d", `${slot * step}ms`);
            }
            // Always (re)observe anything not yet shown: React StrictMode runs this effect twice in
            // development, and the second run must not skip elements marked by the first.
            if (!el.classList.contains("is-in")) io.observe(el);
        });
    }
    root.querySelectorAll(FLAGS).forEach((el) => {
        if (!el.classList.contains("is-in")) io.observe(el);
    });

    // Safety net: if anything is still hidden a few seconds after load while it is on screen
    // (slow device, odd browser), show it rather than leave a blank gap.
    const rescue = window.setTimeout(() => {
        root.querySelectorAll("[data-rv]:not(.is-in)").forEach((el) => {
            const r = el.getBoundingClientRect();
            if (r.top < window.innerHeight && r.bottom > 0) el.classList.add("is-in");
        });
    }, 3500);
    cleanups.push(() => window.clearTimeout(rescue));

    // numbers count up once they are on screen (the hero ones wait for the panel to slide in)
    const cio = new IntersectionObserver(
        (entries) => {
            for (const e of entries) {
                if (!e.isIntersecting) continue;
                cio.unobserve(e.target);
                countUp(e.target, e.target.closest(".uh-hero") ? 650 : 120);
            }
        },
        { threshold: 0.6 }
    );
    root.querySelectorAll("[data-count]").forEach((el) => {
        if (!el.dataset.counted) cio.observe(el);
    });
    cleanups.push(() => {
        io.disconnect();
        cio.disconnect();
        root.classList.remove("uh-motion");
    });

    // ---- pointer effects (mouse and trackpad only) ----
    if (fine) {
        let ev = null;
        let queued = false;
        let activeCard = null;
        let activeBtn = null;
        const CARD = ".uh-card, .uh-unit, .uh-panel";
        const BTN = ".uh-btn-primary, .uh-btn-light";

        const resetCard = (el) => {
            el?.style.removeProperty("--rx");
            el?.style.removeProperty("--ry");
        };
        const resetBtn = (el) => {
            el?.style.removeProperty("--bx");
            el?.style.removeProperty("--by");
        };

        const apply = () => {
            queued = false;
            if (!ev) return;
            const t = ev.target;
            if (!(t instanceof Element)) return;

            const hero = t.closest(".uh-hero");
            if (hero) {
                const r = hero.getBoundingClientRect();
                hero.style.setProperty("--hx", `${ev.clientX - r.left}px`);
                hero.style.setProperty("--hy", `${ev.clientY - r.top}px`);
            }

            const card = t.closest(CARD);
            if (activeCard && activeCard !== card) resetCard(activeCard);
            activeCard = card;
            if (card) {
                const r = card.getBoundingClientRect();
                const px = (ev.clientX - r.left) / r.width;
                const py = (ev.clientY - r.top) / r.height;
                card.style.setProperty("--mx", `${ev.clientX - r.left}px`);
                card.style.setProperty("--my", `${ev.clientY - r.top}px`);
                if (!card.classList.contains("uh-panel")) {
                    card.style.setProperty("--ry", `${((px - 0.5) * 6).toFixed(2)}deg`);
                    card.style.setProperty("--rx", `${((0.5 - py) * 6).toFixed(2)}deg`);
                }
            }

            const btn = t.closest(BTN);
            if (activeBtn && activeBtn !== btn) resetBtn(activeBtn);
            activeBtn = btn;
            if (btn) {
                const r = btn.getBoundingClientRect();
                btn.style.setProperty("--bx", `${(((ev.clientX - r.left) / r.width - 0.5) * 10).toFixed(1)}px`);
                btn.style.setProperty("--by", `${(((ev.clientY - r.top) / r.height - 0.5) * 8).toFixed(1)}px`);
            }
        };
        const onMove = (e) => {
            ev = e;
            if (!queued) {
                queued = true;
                requestAnimationFrame(apply);
            }
        };
        const onLeave = () => {
            resetCard(activeCard);
            resetBtn(activeBtn);
            activeCard = null;
            activeBtn = null;
        };
        root.addEventListener("pointermove", onMove, { passive: true });
        root.addEventListener("pointerleave", onLeave);
        cleanups.push(() => {
            root.removeEventListener("pointermove", onMove);
            root.removeEventListener("pointerleave", onLeave);
        });
    }

    return () => cleanups.forEach((f) => f());
}
