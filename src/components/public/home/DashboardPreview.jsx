import { KavachMark } from "../../shared/Brand.jsx";
import Icon from "../../shared/Icon.jsx";

// A simplified picture of the admin dashboard for the home page. The figures are examples, and the caption says so.

const MENU = [
    ["grid", "Dashboard"],
    ["consent", "Consent records"],
    ["graduationCap", "Students & parents"],
    ["inbox", "Rights requests"],
    ["chat", "Grievances"],
    ["shieldAlert", "Breach management"],
];

const TILES = [
    { icon: "consent", label: "Consent active", value: 86 },
    { icon: "inbox", label: "Requests on time", value: 94 },
    { icon: "chat", label: "Grievances resolved", value: 72 },
];

const ROWS = [
    ["REQ-0142", "Correction", "Open", "warn"],
    ["REQ-0141", "Access", "In progress", "info"],
    ["REQ-0139", "Erasure", "Completed", "ok"],
];

export default function DashboardPreview() {
    return (
        <figure className="uh-preview">
            <div className="uh-frame" aria-hidden="true" translate="no">
                <div className="uh-frame-side">
                    <span className="uh-frame-logo"><KavachMark /> KAVACH</span>
                    {MENU.map(([icon, label], i) => (
                        <span key={label} className={`uh-frame-link ${i === 0 ? "is-on" : ""}`}>
                            <Icon name={icon} className="h-4 w-4" /> {label}
                        </span>
                    ))}
                </div>
                <div className="uh-frame-main">
                    <p className="uh-frame-title">Privacy overview</p>
                    <div className="uh-frame-tiles">
                        {TILES.map((t) => (
                            <div key={t.label} className="uh-frame-tile">
                                <span className="uh-frame-label"><Icon name={t.icon} className="h-4 w-4" /> {t.label}</span>
                                <b>{t.value}%</b>
                                <span className="uh-frame-bar"><i style={{ width: `${t.value}%` }} /></span>
                            </div>
                        ))}
                    </div>
                    <div className="uh-frame-table">
                        <p>Rights requests</p>
                        {ROWS.map(([ref, type, status, tone]) => (
                            <div key={ref}>
                                <span className="uh-frame-ref">{ref}</span>
                                <span>{type}</span>
                                <span className="uh-frame-pill" data-tone={tone}>{status}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            <figcaption>Simplified view of the admin dashboard, with example figures.</figcaption>
        </figure>
    );
}
