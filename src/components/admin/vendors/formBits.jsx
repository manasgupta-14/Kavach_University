import { useId, useRef, useState } from "react";
import Alert from "../../shared/Alert.jsx";
import Modal from "../../shared/Modal.jsx";
import { errText, lbl } from "../connector/bits.jsx";
import { field, ghostBtn, panel, primaryBtn } from "../../shared/ui.js";
import { safeUrl } from "../../../utils/vendor.js";

export function Field({ label, error, hint, required, className = "", children }) {
    return (
        <label className={`${lbl} ${className}`}>
            {label}
            {required && <span className="text-bad-ink"> *</span>}
            {children}
            {error && <span role="alert" className={errText}>{error}</span>}
            {hint && <span className="mt-1 block text-xs font-normal text-muted">{hint}</span>}
        </label>
    );
}

export function Select({ options, placeholder, ...props }) {
    return (
        <select className={field} {...props}>
            {placeholder !== undefined && <option value="">{placeholder}</option>}
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
    );
}

export function Check({ label, hint, error, checked, onChange }) {
    return (
        <div>
            <label className="flex cursor-pointer items-start gap-2.5 text-sm font-medium text-ink-2">
                <input type="checkbox" className="mt-0.5" checked={checked} onChange={(e) => onChange(e.target.checked)} />
                <span>
                    {label}
                    {hint && <span className="block text-xs font-normal text-muted">{hint}</span>}
                </span>
            </label>
            {error && <span role="alert" className={errText}>{error}</span>}
        </div>
    );
}

export function TagInput({ label, value, onChange, placeholder, hint, suggestions = [], commas = false }) {
    const [draft, setDraft] = useState("");
    const inputRef = useRef(null);
    const id = useId();
    const add = (raw) => {
        const next = [...value];
        for (const part of commas ? raw.split(",") : [raw]) {
            const t = part.trim();
            if (t && !next.some((x) => x.toLowerCase() === t.toLowerCase())) next.push(t);
        }
        onChange(next);
        setDraft("");
    };
    const onKeyDown = (e) => {
        if (e.key === "Enter" || (commas && e.key === ",")) {
            e.preventDefault();
            if (draft.trim()) add(draft);
        } else if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
        }
    };
    const left = suggestions.filter((s) => !value.some((x) => x.toLowerCase() === s.toLowerCase())).slice(0, 8);
    return (
        <div className="text-sm font-medium text-ink-2">
            <label htmlFor={id}>{label}</label>
            <div className={`${field} kv-tag-box flex min-h-[46px] cursor-text flex-wrap items-center gap-1.5 py-2`} onClick={() => inputRef.current?.focus()}>
                {value.map((t) => (
                    <span key={t} className="inline-flex max-w-full items-center gap-1 rounded-lg bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-ink ring-1 ring-brand/20">
                        <span className="min-w-0 break-words">{t}</span>
                        <button type="button" onClick={(e) => { e.stopPropagation(); onChange(value.filter((x) => x !== t)); }} className="grid h-4 w-4 shrink-0 place-items-center rounded hover:bg-brand/15" aria-label={`Remove ${t}`}>&times;</button>
                    </span>
                ))}
                <input ref={inputRef} id={id} value={draft} onChange={(e) => (commas && e.target.value.includes(",") ? add(e.target.value) : setDraft(e.target.value))} onKeyDown={onKeyDown} onBlur={() => draft.trim() && add(draft)} placeholder={value.length ? "Add another" : placeholder} className="kv-tag-input min-w-[8rem] flex-1 text-sm" />
            </div>
            <span className="mt-1 block text-xs font-normal text-muted">{hint}</span>
            {left.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {left.map((s) => (
                        <button key={s} type="button" onClick={() => add(s)} className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-ink-3 ring-1 ring-line transition hover:text-brand-ink hover:ring-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-focus">+ {s}</button>
                    ))}
                </div>
            )}
        </div>
    );
}

/* onSubmit returns null to stop (form errors) or an API result. On success the parent closes the modal. */
export function ModalForm({ title, sub, submitLabel, busyLabel = "Saving...", danger, onSubmit, onClose, children }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const submit = async (e) => {
        e.preventDefault();
        setError("");
        const pending = onSubmit();
        if (!pending) return;
        setBusy(true);
        const res = await pending;
        setBusy(false);
        if (!res.ok) setError(res.error);
    };
    return (
        <Modal title={title} onClose={() => !busy && onClose()}>
            <form onSubmit={submit} noValidate className={`${panel} max-h-[88vh] space-y-4 overflow-y-auto p-5 sm:p-6`}>
                <div>
                    <h2 className="pr-8 text-lg font-semibold">{title}</h2>
                    {sub && <p className="mt-1 text-sm text-ink-3">{sub}</p>}
                </div>
                {children}
                <Alert>{error}</Alert>
                <div className="flex flex-wrap justify-end gap-3">
                    <button type="button" className={ghostBtn} disabled={busy} onClick={onClose}>Cancel</button>
                    <button type="submit" disabled={busy} className={danger ? "inline-flex items-center justify-center rounded-[10px] bg-bad px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-60" : primaryBtn}>{busy ? busyLabel : submitLabel}</button>
                </div>
            </form>
        </Modal>
    );
}

export function Section({ title, sub, action, children }) {
    return (
        <div className={`${panel} overflow-hidden`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div>
                    <h2 className="text-lg font-semibold">{title}</h2>
                    <p className="mt-0.5 text-sm text-ink-3">{sub}</p>
                </div>
                {action}
            </div>
            {children}
        </div>
    );
}

export function ErrorState({ error, onRetry }) {
    return <Alert action={<button type="button" onClick={onRetry} className="shrink-0 font-semibold underline">Retry</button>}>{error}</Alert>;
}

export function DocLink({ url, children = "Open document" }) {
    if (!url) return <span className="text-faint">-</span>;
    const safe = safeUrl(url);
    if (!safe) return <span className="break-all text-xs">{url}</span>;
    return <a href={safe} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-ink hover:underline">{children}</a>;
}
