import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getSession, homePath, logout, roleInfo } from "../../auth/authStore.js";
import { Logo } from "../shared/Brand.jsx";
import Icon from "../shared/Icon.jsx";
import ThemeToggle from "../shared/ThemeToggle.jsx";
import LanguageSwitcher from "../../i18n/LanguageSwitcher.jsx";
import { SECTION_LINKS } from "./home/data.js";

const MIN_GAP = 48;

// The links show only when they really fit beside the logo and the buttons. Their width changes with the
// language and with who is signed in, so it is measured instead of guessed from a screen size.
function useFits(rowRef, logoRef, linksRef, actionsRef) {
    const [fits, setFits] = useState(false);
    useLayoutEffect(() => {
        const row = rowRef.current;
        const parts = [logoRef.current, linksRef.current, actionsRef.current];
        if (!row || parts.some((p) => !p)) return undefined;
        const measure = () => {
            const style = getComputedStyle(row);
            const free = row.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
            const needed = parts.reduce((sum, p) => sum + p.offsetWidth, 0) + MIN_GAP;
            // The menu button takes space only while the links are hidden, so leave it out of the sum.
            const toggle = row.querySelector(".un-toggle");
            setFits(window.innerWidth >= 960 && needed - (toggle?.offsetWidth || 0) <= free);
        };
        measure();
        const ro = new ResizeObserver(measure);
        [row, ...parts].forEach((el) => ro.observe(el));
        return () => ro.disconnect();
    }, [rowRef, logoRef, linksRef, actionsRef]);
    return fits;
}

export default function Navbar() {
    const location = useLocation();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const headerRef = useRef(null);
    const rowRef = useRef(null);
    const logoRef = useRef(null);
    const linksRef = useRef(null);
    const actionsRef = useRef(null);
    const fits = useFits(rowRef, logoRef, linksRef, actionsRef);
    const session = getSession();
    const info = session ? roleInfo(session) : null;
    const menuOpen = open && !fits;

    useEffect(() => {
        if (!menuOpen) return undefined;
        const onKey = (e) => e.key === "Escape" && setOpen(false);
        const onDown = (e) => !headerRef.current?.contains(e.target) && setOpen(false);
        document.addEventListener("keydown", onKey);
        document.addEventListener("mousedown", onDown);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.removeEventListener("mousedown", onDown);
        };
    }, [menuOpen]);

    const close = () => setOpen(false);

    const onLogout = async () => {
        close();
        await logout();
        navigate("/login", { replace: true });
    };

    const isOn = (href) => location.hash === href.slice(href.indexOf("#"));

    return (
        <header ref={headerRef} className="un-bar">
            <div ref={rowRef} className="un-row" data-fits={fits}>
                <Link ref={logoRef} to="/" onClick={close} className="un-logo" aria-label="KAVACH University home">
                    <Logo />
                </Link>

                <nav ref={linksRef} aria-label="Primary" className="un-links">
                    {SECTION_LINKS.map((l) => (
                        <Link key={l.href} to={l.href} aria-current={isOn(l.href) ? "location" : undefined} className="un-link">
                            {l.label}
                        </Link>
                    ))}
                </nav>

                <div ref={actionsRef} className="un-actions">
                    <LanguageSwitcher />
                    <ThemeToggle />
                    {session ? (
                        <>
                            <Link to={homePath(session)} className="un-cta" aria-label={`Open ${info.label} dashboard`}>
                                <Icon name="grid" className="h-4 w-4" />
                                Dashboard
                            </Link>
                            <button type="button" onClick={onLogout} className="un-icon un-wide" aria-label="Log out" title="Log out">
                                <Icon name="logout" className="h-[18px] w-[18px]" />
                            </button>
                        </>
                    ) : (
                        <Link to="/login" className="un-cta">
                            Sign in
                        </Link>
                    )}
                    <button type="button" onClick={() => setOpen((v) => !v)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="site-menu" className="un-icon un-toggle">
                        <Icon name={menuOpen ? "x" : "menu"} className="h-5 w-5" />
                    </button>
                </div>
            </div>

            <div id="site-menu" className="un-menu" data-open={menuOpen}>
                <div className="un-menu-clip">
                    <nav aria-label="Mobile" className="un-menu-body">
                        {SECTION_LINKS.map((l) => (
                            <Link key={l.href} to={l.href} onClick={close} className="un-menu-link">
                                {l.label}
                            </Link>
                        ))}
                        {session ? (
                            <>
                                <Link to={homePath(session)} onClick={close} className="uh-btn is-main">
                                    Open {info.label} dashboard
                                </Link>
                                <button type="button" onClick={onLogout} className="uh-btn is-soft">
                                    Log out
                                </button>
                            </>
                        ) : (
                            <Link to="/login" onClick={close} className="uh-btn is-main">
                                Sign in
                            </Link>
                        )}
                    </nav>
                </div>
            </div>
        </header>
    );
}
