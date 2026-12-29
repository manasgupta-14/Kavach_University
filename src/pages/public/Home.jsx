import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ADMIN_REGISTER_ENABLED, getSession, homePath } from "../../auth/authStore.js";
import { Logo } from "../../components/shared/Brand.jsx";
import CampusArt from "../../components/shared/CampusArt.jsx";
import Icon from "../../components/shared/Icon.jsx";
import DashboardPreview from "../../components/public/home/DashboardPreview.jsx";
import { ECOSYSTEM, FAQ, FEATURE_GROUPS, SECTION_LINKS, START } from "../../components/public/home/data.js";
import "../../styles/home.css";

function Hero({ dashboard }) {
    return (
        <section className="uh-hero" aria-labelledby="uh-title">
            <div className="uh-wrap uh-hero-grid">
                <div>
                    <h1 id="uh-title">Building a <span className="whitespace-nowrap">Privacy-First</span> University Ecosystem</h1>
                    <p className="uh-lede">
                        Empowering universities to manage student, faculty and institutional data responsibly through intelligent privacy governance, consent management and regulatory compliance.
                    </p>
                    <div className="uh-actions">
                        <Link to="/#features" className="uh-btn is-light">
                            Explore KAVACH
                        </Link>
                        <Link to={dashboard} className="uh-btn is-outline">
                            Access Dashboard
                        </Link>
                    </div>
                </div>
                <CampusArt className="uh-art" />
            </div>
        </section>
    );
}

function Features() {
    return (
        <section id="features" className="uh-section" aria-labelledby="uh-features">
            <div className="uh-wrap">
                <h2 id="uh-features">What you can do with KAVACH University</h2>
                {FEATURE_GROUPS.map((g) => (
                    <div key={g.title} className="uh-group">
                        <div className="uh-group-head">
                            <h3>{g.title}</h3>
                            <p>{g.text}</p>
                        </div>
                        <ul className="uh-cards">
                            {g.items.map((f) => (
                                <li key={f.title} className="uh-card">
                                    <span className="uh-ico"><Icon name={f.icon} className="h-[22px] w-[22px]" /></span>
                                    <h4>{f.title}</h4>
                                    <p>{f.text}</p>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </section>
    );
}

function Ecosystem() {
    return (
        <section id="ecosystem" className="uh-section uh-tint" aria-labelledby="uh-eco">
            <div className="uh-wrap">
                <h2 id="uh-eco">Personal data lives in every part of a university</h2>
                <p className="uh-sub">Each group below collects or uses it for different reasons. KAVACH gives the administration one place to govern all of it.</p>
                <div className="uh-tree">
                    <div className="uh-root">
                        <span className="uh-ico"><Icon name="university" className="h-6 w-6" /></span>
                        <span>
                            <b>University Administration</b>
                            <small>Sets policy and stays accountable</small>
                        </span>
                    </div>
                    <ul className="uh-branches">
                        {ECOSYSTEM.map((n) => (
                            <li key={n.title}>
                                <div className="uh-node">
                                    <span className="uh-ico"><Icon name={n.icon} className="h-[22px] w-[22px]" /></span>
                                    <span>
                                        <b>{n.title}</b>
                                        <small>{n.text}</small>
                                    </span>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
                <p className="uh-note">This is a typical university structure, not a list of live connections. Your administrator adds the departments and people you want to manage.</p>
            </div>
        </section>
    );
}

function Start() {
    return (
        <section id="start" className="uh-section" aria-labelledby="uh-start">
            <div className="uh-wrap">
                <h2 id="uh-start">Four steps to get started</h2>
                <ol className="uh-steps">
                    {START.map((s, i) => (
                        <li key={s.title}>
                            <span className="uh-step-n" aria-hidden="true">{i + 1}</span>
                            <h3>{s.title}</h3>
                            <p>{s.text}</p>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}

function Faq() {
    return (
        <section id="faq" className="uh-section uh-tint" aria-labelledby="uh-faq">
            <div className="uh-wrap uh-faq-grid">
                <h2 id="uh-faq">Questions universities ask</h2>
                <div>
                    {FAQ.map((f) => (
                        <details key={f.q} className="uh-faq">
                            <summary>
                                {f.q}
                                <Icon name="chevron" className="h-5 w-5 shrink-0" />
                            </summary>
                            <p>{f.a}</p>
                        </details>
                    ))}
                </div>
            </div>
        </section>
    );
}

function Footer({ dashboard, signedIn }) {
    return (
        <footer className="uh-footer">
            <div className="uh-wrap">
                <div className="uh-closing">
                    <h2>Bring your university's privacy work into one place</h2>
                    <div className="uh-actions">
                        <Link to={dashboard} className="uh-btn is-light">
                            Access Dashboard
                        </Link>
                        {!signedIn && ADMIN_REGISTER_ENABLED && (
                            <Link to="/admin/register" className="uh-btn is-outline">
                                Register your university
                            </Link>
                        )}
                    </div>
                </div>
                <div className="uh-foot">
                    <div>
                        <Logo tone="light" />
                        <p>Privacy Governance & Data Protection Platform for Higher Education Institutions.</p>
                    </div>
                    <nav aria-label="Footer">
                        {SECTION_LINKS.map((l) => (
                            <Link key={l.href} to={l.href}>{l.label}</Link>
                        ))}
                    </nav>
                </div>
                <p className="uh-legal">© {new Date().getFullYear()} KAVACH University. Built around the DPDP Act, 2023. This site does not give legal advice.</p>
            </div>
        </footer>
    );
}

export default function Home() {
    const { hash, key } = useLocation();
    const session = getSession();
    const dashboard = session ? homePath(session) : "/login";

    // The key changes on every click, so choosing the same link twice scrolls there again.
    useEffect(() => {
        if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
    }, [hash, key]);

    return (
        <div className="uh">
            <main>
                <Hero dashboard={dashboard} />
                <div className="uh-wrap">
                    <DashboardPreview />
                </div>
                <Features />
                <Ecosystem />
                <Start />
                <Faq />
            </main>
            <Footer dashboard={dashboard} signedIn={!!session} />
        </div>
    );
}
