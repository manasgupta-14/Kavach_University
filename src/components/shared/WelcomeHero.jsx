import { getProfile } from "../../auth/authStore.js";
import CampusArt from "./CampusArt.jsx";
import Icon from "./Icon.jsx";

export default function WelcomeHero({ eyebrow, greeting, name, sub, meta, status, actions, style }) {
    const university = getProfile()?.organizationName;
    return (
        <header className="kv-welcome" style={style}>
            <CampusArt className="kv-welcome-art" />
            <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="kv-welcome-eyebrow">
                    <Icon name="university" className="h-4 w-4 shrink-0" />
                    {[university || "KAVACH University", eyebrow].filter(Boolean).join(" · ")}
                </p>
                {status && (
                    <span className="kv-welcome-status" data-tone={status.tone} role="status">
                        <span className="dot" aria-hidden="true" />
                        {status.label}
                    </span>
                )}
            </div>
            <div className="kv-welcome-body">
                <h1 className="kv-welcome-title">
                    {greeting}
                    {name ? (
                        <>
                            , <span className="kv-welcome-name">{name}</span>
                        </>
                    ) : null}
                </h1>
                {sub && <p className="kv-welcome-sub">{sub}</p>}
                {meta && <div className="kv-welcome-meta">{meta}</div>}
                {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
            </div>
        </header>
    );
}
