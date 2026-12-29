import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { getVendor, getVendors } from "../../api/vendors.js";
import { canNow } from "../../auth/access.js";
import { Empty, Pill, Shimmer, td, th } from "../../components/admin/connector/bits.jsx";
import { ErrorState } from "../../components/admin/vendors/formBits.jsx";
import { useVendorBase } from "../../components/admin/vendors/useVendorBase.js";
import VendorFormModal from "../../components/admin/vendors/VendorFormModal.jsx";
import { usePeople } from "../../components/admin/vendors/usePeople.js";
import Alert from "../../components/shared/Alert.jsx";
import { SeverityBadge } from "../../components/shared/Badge.jsx";
import StatTile from "../../components/shared/StatTile.jsx";
import { actionBtn } from "../../components/shared/peopleUi.js";
import { field, ghostBtn, pageSub, pageTitle, panel, primaryBtn } from "../../components/shared/ui.js";
import { LIFECYCLE, PERM, RISK_LEVELS, countryName, formatUtcDay, isPastDay, labelOf, toneOf } from "../../utils/vendor.js";

const PAGE_SIZE = 20;
const TILES = [
    { key: "all", label: "All vendors", filter: {}, icon: "building", tone: "info", hint: "Every vendor in the registry" },
    { key: "active", label: "Active", filter: { lifecycleStatus: "Active" }, icon: "shieldCheck", tone: "ok", hint: "Approved and in use" },
    { key: "high", label: "High risk", filter: { riskLevel: "High" }, icon: "alert", tone: "warn", hint: "Latest assessment is High" },
    { key: "critical", label: "Critical risk", filter: { riskLevel: "Critical" }, icon: "shieldAlert", tone: "bad", hint: "Latest assessment is Critical" },
];

export default function Vendors() {
    const { query = "" } = useOutletContext() || {};
    const navigate = useNavigate();
    const base = useVendorBase();
    const people = usePeople();
    const canManage = canNow(PERM.manage);

    const [typed, setTyped] = useState("");
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [risk, setRisk] = useState("");
    const [page, setPage] = useState(1);
    const [version, setVersion] = useState(0);
    const [result, setResult] = useState({ key: "", rows: [], total: 0, error: "" });
    const [counts, setCounts] = useState({});
    const [form, setForm] = useState(null);
    const [opening, setOpening] = useState("");
    const [message, setMessage] = useState(null);

    const wanted = typed.trim() || query;
    useEffect(() => {
        const timer = setTimeout(() => {
            setSearch(wanted);
            setPage(1);
        }, wanted ? 350 : 0);
        return () => clearTimeout(timer);
    }, [wanted]);

    const key = JSON.stringify([search, status, risk, page, version]);
    useEffect(() => {
        let on = true;
        getVendors({ search, lifecycleStatus: status, riskLevel: risk, page, pageSize: PAGE_SIZE }).then((r) => {
            if (on) setResult(r.ok ? { key, ...r.data, error: "" } : { key, rows: [], total: 0, error: r.error });
        });
        return () => { on = false; };
    }, [key, search, status, risk, page]);

    useEffect(() => {
        let on = true;
        Promise.all(TILES.map((t) => getVendors({ ...t.filter, page: 1, pageSize: 1 }))).then((all) => {
            if (on) setCounts(Object.fromEntries(all.map((r, i) => [TILES[i].key, r.ok ? r.data.total : null])));
        });
        return () => { on = false; };
    }, [version]);

    const refresh = useCallback(() => setVersion((v) => v + 1), []);
    const loading = result.key !== key;
    const { rows, total, error } = result;
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const filtering = !!(search || status || risk);
    const change = (set) => (e) => { set(e.target.value); setPage(1); };
    const clear = () => { setTyped(""); setStatus(""); setRisk(""); setPage(1); };

    const pickTile = ({ filter }) => {
        const nextStatus = filter.lifecycleStatus || "";
        const nextRisk = filter.riskLevel || "";
        const isOn = status === nextStatus && risk === nextRisk;
        setStatus(isOn ? "" : nextStatus);
        setRisk(isOn ? "" : nextRisk);
        setPage(1);
    };

    const edit = async (id) => {
        setMessage(null);
        setOpening(id);
        const res = await getVendor(id);
        setOpening("");
        if (res.ok) setForm({ vendor: res.data });
        else setMessage({ tone: "error", text: res.error });
    };

    const saved = (res) => {
        const editing = !!form.vendor;
        setForm(null);
        if (!editing && res.id) {
            navigate(`${base}/${encodeURIComponent(res.id)}`, { state: { flash: "Vendor added with the status Requested. Next, submit a risk assessment and add the DPA." } });
            return;
        }
        setMessage({ tone: "success", text: editing ? "Vendor updated." : "Vendor added with the status Requested." });
        refresh();
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className={pageTitle}>Vendors</h1>
                    <p className={pageSub}>Companies that process personal data for you: risk, contracts, reviews and offboarding.</p>
                </div>
                {canManage && <button type="button" className={primaryBtn} onClick={() => { setMessage(null); setForm({}); }}>+ Add vendor</button>}
            </div>

            {message && <Alert tone={message.tone}>{message.text}</Alert>}

            {counts.all > 0 && (
                <section aria-label="Summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {TILES.map((t) => <StatTile key={t.key} label={t.label} value={counts[t.key]} total={counts.all} icon={t.icon} tone={t.tone} hint={t.hint} colorValue={t.key !== "all"} onClick={t.key === "all" ? undefined : () => pickTile(t)} pressed={t.key !== "all" && status === (t.filter.lifecycleStatus || "") && risk === (t.filter.riskLevel || "")} />)}
                </section>
            )}

            <div className={`${panel} overflow-hidden`}>
                <div className="flex flex-wrap items-end gap-3 border-b border-line px-5 py-4">
                    <label className="min-w-[220px] flex-1 text-xs font-medium text-ink-3 sm:max-w-xs">
                        Search
                        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Name, code or legal name" className={`${field} mt-1 py-2`} />
                    </label>
                    <label className="text-xs font-medium text-ink-3">
                        Status
                        <select value={status} onChange={change(setStatus)} className={`${field} mt-1 min-w-[170px] py-2`}>
                            <option value="">All statuses</option>
                            {LIFECYCLE.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                    </label>
                    <label className="text-xs font-medium text-ink-3">
                        Risk level
                        <select value={risk} onChange={change(setRisk)} className={`${field} mt-1 min-w-[150px] py-2`}>
                            <option value="">All levels</option>
                            {RISK_LEVELS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                    </label>
                    {(typed || status || risk) && <button type="button" onClick={clear} className="pb-2.5 text-sm font-semibold text-brand-ink hover:underline">Clear filters</button>}
                    <button type="button" onClick={refresh} disabled={loading} className={`${ghostBtn} sm:ml-auto`}>Refresh</button>
                </div>

                {!loading && rows.some((v) => !v.id) && <div className="p-4"><Alert tone="warning">The server did not send an ID for some vendors, so they cannot be opened.</Alert></div>}

                {loading ? <Shimmer /> : error ? <div className="p-4"><ErrorState error={error} onRetry={refresh} /></div> : rows.length === 0 ? (
                    <Empty title={filtering ? "No vendors match these filters" : "No vendors yet"}>{filtering ? "Try another name, status or risk level." : canManage ? "Use \"Add vendor\" to record the first one." : "Vendors will appear here once they are added."}</Empty>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1000px] text-left text-sm">
                            <thead className="bg-soft"><tr><th className={`${th} pl-5`}>Vendor</th><th className={th}>Relationship</th><th className={th}>Country</th><th className={th}>Risk</th><th className={th}>Status</th><th className={`${th} !whitespace-normal ![overflow-wrap:normal] min-w-[100px]`}>Active contracts</th><th className={`${th} !whitespace-normal ![overflow-wrap:normal] min-w-[112px]`}>Sub-processors</th><th className={`${th} !whitespace-normal ![overflow-wrap:normal] min-w-[100px]`}>Business owner</th><th className={`${th} !whitespace-normal`}>Next review</th><th className={`${th} pr-5 text-right`}>Actions</th></tr></thead>
                            <tbody className="divide-y divide-line">
                                {rows.map((v, i) => {
                                    const to = `${base}/${encodeURIComponent(v.id)}`;
                                    return (
                                        <tr key={v.id || `row-${i}`} onClick={(e) => v.id && !e.target.closest("a, button") && navigate(to)} className={`hover:bg-soft ${v.id ? "cursor-pointer" : ""}`}>
                                            <td className={`${td} min-w-[170px] pl-5`}>{v.id ? <Link to={to} className="font-semibold text-ink hover:text-brand-ink hover:underline">{v.name}</Link> : <span className="font-semibold text-ink">{v.name}</span>}<span className="block font-mono text-xs text-muted">{v.code || "-"}</span></td>
                                            <td className={td}>{labelOf(v.relationship)}</td>
                                            <td className={td}>{countryName(v.country)}{v.leavesIndia && <span className="mt-1 block"><Pill tone="warn" title="Personal data leaves India">Cross-border</Pill></span>}</td>
                                            <td className={`${td} whitespace-nowrap`}><SeverityBadge severity={v.riskLevel} />{v.riskScore !== null && <span className="ml-2 text-xs text-muted">{v.riskScore}/100</span>}</td>
                                            <td className={td}><Pill tone={toneOf(v.status)}>{labelOf(v.status)}</Pill></td>
                                            <td className={td}>{v.contractsCount ?? "-"}</td>
                                            <td className={td}>{v.subProcessorsCount ?? "-"}</td>
                                            <td className={td}>{v.owner || people.nameOf(v.ownerId) || (v.ownerId ? "Assigned" : "Not assigned")}</td>
                                            <td className={`${td} whitespace-nowrap ${isPastDay(v.nextReview) ? "font-semibold text-bad-ink" : ""}`}>{formatUtcDay(v.nextReview)}{isPastDay(v.nextReview) && <span className="block text-xs">Overdue</span>}</td>
                                            <td className={`${td} whitespace-nowrap pr-5 text-right`}>{v.id && <Link to={to} className={actionBtn}>View</Link>}{v.id && canManage && <button type="button" className={actionBtn} disabled={!!opening} onClick={() => edit(v.id)}>{opening === v.id ? "Opening..." : "Edit"}</button>}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {!loading && total > PAGE_SIZE && (
                    <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
                        <p className="text-xs text-muted">Page {page} of {pages} · {total.toLocaleString()} vendors</p>
                        <div className="flex gap-2">
                            <button type="button" onClick={() => setPage(page - 1)} disabled={page <= 1} className={`${ghostBtn} px-3 py-1.5`}>Previous</button>
                            <button type="button" onClick={() => setPage(page + 1)} disabled={page >= pages} className={`${ghostBtn} px-3 py-1.5`}>Next</button>
                        </div>
                    </div>
                )}
            </div>

            {form && <VendorFormModal vendor={form.vendor} people={people} onClose={() => setForm(null)} onSaved={saved} />}
        </div>
    );
}
