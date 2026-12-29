import { Link } from "react-router-dom";
import { useState } from "react";
import { inputClass } from "./authStyles.js";
import { Logo } from "../shared/Brand.jsx";
import CampusArt from "../shared/CampusArt.jsx";
import AppIcon from "../shared/Icon.jsx";
import ThemeToggle from "../shared/ThemeToggle.jsx";
import LanguageSwitcher from "../../i18n/LanguageSwitcher.jsx";

const ICONS = {
    shield: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3z M9 12l2 2 4-4",
    check: "M5 13l4 4L19 7",
    eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z M12 15a3 3 0 100-6 3 3 0 000 6z",
    eyeOff: "M17.9 17.9A10 10 0 0112 19c-6.5 0-10-7-10-7a17.6 17.6 0 014.1-4.9M9.9 5.2A9.7 9.7 0 0112 5c6.5 0 10 7 10 7a17.7 17.7 0 01-2.2 3.2M1 1l22 22M9.9 9.9a3 3 0 004.2 4.2",
    arrowLeft: "M19 12H5M11 18l-6-6 6-6",
};

export function Icon({ name, className = "h-5 w-5" }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d={ICONS[name]} />
        </svg>
    );
}

export function Field({ id, label, error, hint, children }) {
    return (
        <div>
            <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-2">
                {label}
            </label>
            {children}
            {error ? (
                <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-bad-ink">
                    {error}
                </p>
            ) : hint ? (
                <p className="mt-1.5 text-xs text-ink-3">{hint}</p>
            ) : null}
        </div>
    );
}

export function PasswordInput({ id, value, onChange, error, placeholder, autoComplete }) {
    const [show, setShow] = useState(false);
    return (
        <div className="relative">
            <input
                id={id}
                type={show ? "text" : "password"}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                autoComplete={autoComplete}
                aria-invalid={!!error}
                aria-describedby={error ? `${id}-error` : undefined}
                className={`${inputClass(error)} pr-11`}
            />
            <button
                type="button"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-ink-3 hover:text-brand-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
                <Icon name={show ? "eyeOff" : "eye"} className="h-[18px] w-[18px]" />
            </button>
        </div>
    );
}

export function SubmitButton({ loading, children }) {
    return (
        <button
            type="submit"
            disabled={loading}
            className="kx-btn-primary flex w-full items-center justify-center gap-2 rounded-[10px] bg-brand px-5 py-3 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(16,24,40,0.08)] hover:bg-brand-strong focus:outline-none focus-visible:ring-3 focus-visible:ring-focus/40 disabled:cursor-not-allowed disabled:opacity-70"
        >
            {loading && (
                <svg className="h-4 w-4 " viewBox="0 0 24 24" fill="none" aria-hidden>
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".3" strokeWidth="3" />
                    <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
            )}
            {children}
        </button>
    );
}

const POINTS = [
    { icon: "graduationCap", text: "Student and guardian consent, recorded for each purpose" },
    { icon: "clipboardCheck", text: "Rights requests and grievances with due dates" },
    { icon: "shieldCheck", text: "Breach handling and an audit trail you can show" },
];

export default function AuthLayout({ title, subtitle, children, footer }) {
    return (
        <div className="ap-auth un-auth">
            <aside className="un-auth-side">
                <Link to="/" className="un-auth-home" aria-label="KAVACH University home">
                    <Logo tone="light" />
                </Link>
                <div className="un-auth-copy">
                    <p className="un-auth-title">Privacy governance for your whole university</p>
                    <ul>
                        {POINTS.map((p) => (
                            <li key={p.text}>
                                <AppIcon name={p.icon} className="h-5 w-5 shrink-0" />
                                {p.text}
                            </li>
                        ))}
                    </ul>
                </div>
                <CampusArt className="un-auth-art" />
            </aside>

            <div className="un-auth-main">
                <header className="un-auth-top">
                    <Link to="/" className="un-auth-logo" aria-label="KAVACH University home">
                        <Logo />
                    </Link>
                    <Link to="/" className="un-auth-back" aria-label="Back to home">
                        <Icon name="arrowLeft" className="h-4 w-4" />
                        <span>Back to home</span>
                    </Link>
                    <span className="un-auth-tools">
                        <LanguageSwitcher />
                        <ThemeToggle />
                    </span>
                </header>
                <main className="un-auth-body">
                    <div className="un-auth-card">
                        <h1>{title}</h1>
                        <p className="un-auth-sub">{subtitle}</p>
                        {children}
                    </div>
                    <p className="un-auth-foot">{footer}</p>
                </main>
            </div>
        </div>
    );
}
