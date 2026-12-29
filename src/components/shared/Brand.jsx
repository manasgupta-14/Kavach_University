// KAVACH University identity: an open book held inside a shield.
// The same artwork is saved as standalone files in public/brand/.

export function KavachMark({ className = "" }) {
    return (
        <svg className={`kv-logo-mark ${className}`} viewBox="0 0 40 44" fill="none" aria-hidden="true">
            <path className="kv-mark-shield" d="M20 1.5 37 7.6v13.6c0 10.2-6.9 17.8-17 21.3C9.9 39 3 31.4 3 21.2V7.6L20 1.5Z" />
            <path className="kv-mark-edge" d="M20 5 33.8 10v11.2c0 8.3-5.5 14.6-13.8 17.8C11.7 35.800 6.200 29.500 6.200 21.200V10L20 5Z" />
            <path className="kv-mark-page" d="M19.100 16.300c-2.600-1.900-5.900-2.600-9.600-2.300v12.700c3.700-.3 7 .4 9.600 2.300V16.300Z" />
            <path className="kv-mark-page" d="M20.900 16.300c2.600-1.900 5.900-2.600 9.600-2.300v12.700c-3.700-.3-7 .4-9.600 2.300V16.300Z" />
        </svg>
    );
}

export function Logo({ tone = "default", className = "" }) {
    return (
        <span className={`kv-logo ${tone === "light" ? "is-light" : ""} ${className}`} translate="no">
            <KavachMark />
            <span className="kv-logo-text">
                <span className="kv-logo-word">KAVACH</span>
                <span className="kv-logo-sub">UNIVERSITY</span>
            </span>
        </span>
    );
}
