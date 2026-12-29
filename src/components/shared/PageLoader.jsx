import { KavachMark } from "./Brand.jsx";

export default function PageLoader() {
    return (
        <div role="status" aria-live="polite" className="un-loader">
            <KavachMark />
            <span className="un-loader-bar" aria-hidden="true"><i /></span>
            <span>Loading…</span>
        </div>
    );
}
