import { useEffect, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { getVendor } from "../../api/vendors.js";
import { getDataInventory } from "../../api/dataInventory.js";
import { getDataSources } from "../../api/connector.js";
import { canNow } from "../../auth/access.js";
import { Pill, Shimmer } from "../../components/admin/connector/bits.jsx";
import ContractsTab from "../../components/admin/vendors/ContractsTab.jsx";
import { ErrorState } from "../../components/admin/vendors/formBits.jsx";
import { useVendorBase } from "../../components/admin/vendors/useVendorBase.js";
import LifecycleModal from "../../components/admin/vendors/LifecycleModal.jsx";
import OffboardingTab from "../../components/admin/vendors/OffboardingTab.jsx";
import ReviewsTab from "../../components/admin/vendors/ReviewsTab.jsx";
import RiskTab from "../../components/admin/vendors/RiskTab.jsx";
import SubProcessorsTab from "../../components/admin/vendors/SubProcessorsTab.jsx";
import VendorFormModal from "../../components/admin/vendors/VendorFormModal.jsx";
import { usePeople } from "../../components/admin/vendors/usePeople.js";
import Alert from "../../components/shared/Alert.jsx";
import { SeverityBadge } from "../../components/shared/Badge.jsx";
import { ghostBtn, pageTitle, panel, primaryBtn } from "../../components/shared/ui.js";
import { PERM, countryName, formatUtcDay, isPastDay, labelOf, same, toneOf } from "../../utils/vendor.js";

const TABS = [
    ["risk", "Risk assessments", "riskAssessments", RiskTab],
    ["sub-processors", "Sub-processors", "subProcessors", SubProcessorsTab],
    ["contracts", "Contracts & DPA", "contracts", ContractsTab],
    ["reviews", "Periodic reviews", "reviews", ReviewsTab],
    ["offboarding", "Offboarding", "offboardings", OffboardingTab],
];

function Item({ label, wide, children }) {
    return (
        <div className={`min-w-0 ${wide ? "sm:col-span-2 lg:col-span-4" : ""}`}>
            <dt className="text-xs font-medium text-muted">{label}</dt>
            <dd className="mt-0.5 break-words text-sm text-ink">{children || "-"}</dd>
        </div>
    );
}

function useSystemNames(ids) {
    const [names, setNames] = useState({});
    const needed = ids.length > 0;
    useEffect(() => {
        if (!needed) return undefined;
        let on = true;
        const add = (r) => on && r.ok && setNames((n) => ({ ...n, ...Object.fromEntries(r.data.map((x) => [String(x.id).toLowerCase(), x.name])) }));
        getDataSources().then(add);
        if (canNow(["DataInventory.View"])) getDataInventory().then(add);
        return () => { on = false; };
    }, [needed]);
    return names;
}

function Inner({ id }) {
    const location = useLocation();
    const base = useVendorBase();
    const [params, setParams] = useSearchParams();
    const people = usePeople();
    const [vendor, setVendor] = useState(null);
    const [error, setError] = useState("");
    const [version, setVersion] = useState(0);
    const [flash, setFlash] = useState(location.state?.flash || "");
    const [modal, setModal] = useState("");
    const systems = useSystemNames(vendor?.systemIds ?? []);

    useEffect(() => {
        let on = true;
        getVendor(id).then((r) => {
            if (!on) return;
            if (r.ok) setVendor(r.data);
            setError(r.ok ? "" : r.error);
        });
        return () => { on = false; };
    }, [id, version]);

    const back = <Link to={base} className="text-sm font-semibold text-brand-ink hover:underline">&larr; All vendors</Link>;
    const reload = () => setVersion((v) => v + 1);
    if (!vendor) return <div className="space-y-4">{back}{error ? <ErrorState error={error} onRetry={reload} /> : <div className={panel}><Shimmer rows={6} /></div>}</div>;

    const done = (message) => {
        setModal("");
        setFlash(message);
        reload();
    };
    const closed = same(vendor.status, "Offboarded");
    const tab = TABS.find(([key]) => key === params.get("tab")) || TABS[0];
    const TabBody = tab[3];
    const owner = vendor.owner || people.nameOf(vendor.ownerId) || (vendor.ownerId ? "Assigned" : "Not assigned");

    return (
        <div className="space-y-6">
            <div>
                {back}
                <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className={pageTitle}>{vendor.name}</h1>
                            <Pill tone={toneOf(vendor.status)}>{labelOf(vendor.status)}</Pill>
                            <SeverityBadge severity={vendor.riskLevel} />
                            {vendor.leavesIndia && <Pill tone="warn">Cross-border</Pill>}
                        </div>
                        <p className="mt-1 font-mono text-sm text-muted">{vendor.code}</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        {canNow(PERM.manage) && !closed && <button type="button" className={ghostBtn} onClick={() => { setFlash(""); setModal("edit"); }}>Edit vendor</button>}
                        {canNow(PERM.approve) && <button type="button" className={primaryBtn} onClick={() => { setFlash(""); setModal("lifecycle"); }}>Change status</button>}
                    </div>
                </div>
            </div>

            <Alert tone="success">{flash}</Alert>
            {error && <ErrorState error={error} onRetry={reload} />}

            <section className={`${panel} p-5`} aria-label="Vendor profile">
                <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Item label="Legal name">{vendor.legalName}</Item>
                    <Item label="Relationship">{labelOf(vendor.relationship)}</Item>
                    <Item label="Country">{countryName(vendor.country)}</Item>
                    <Item label="Latest risk score">{vendor.riskScore === null ? "Not assessed" : `${vendor.riskScore} of 100`}</Item>
                    <Item label="Business owner">{owner}</Item>
                    <Item label="Primary contact">{[vendor.contactName, vendor.contactEmail].filter(Boolean).join(" · ")}</Item>
                    <Item label="Next review"><span className={isPastDay(vendor.nextReview) && !closed ? "font-semibold text-bad-ink" : ""}>{formatUtcDay(vendor.nextReview)}{isPastDay(vendor.nextReview) && !closed ? " (overdue)" : ""}</span></Item>
                    <Item label="Webhook">{vendor.webhookUrl ? <><span className="break-all">{vendor.webhookUrl}</span><span className="block text-xs text-muted">{vendor.webhookActive ? "On" : "Off"}{vendor.timeoutSeconds ? ` · ${vendor.timeoutSeconds}s timeout` : ""}</span></> : "Not set"}</Item>
                    {vendor.serviceDescription && <Item wide label="Service">{vendor.serviceDescription}</Item>}
                    {vendor.purposeSummary && <Item wide label="Why personal data is processed">{vendor.purposeSummary}</Item>}
                    {vendor.categories.length > 0 && <Item wide label="Shared data categories"><span className="mt-1 flex flex-wrap gap-1.5">{vendor.categories.map((c) => <Pill key={c} tone="info">{c}</Pill>)}</span></Item>}
                    {vendor.systemIds.length > 0 && <Item wide label="Connected systems"><span className="mt-1 flex flex-wrap gap-1.5">{vendor.systemIds.map((s) => <Pill key={s} title={s}>{systems[s.toLowerCase()] || `${s.slice(0, 8)}…`}</Pill>)}</span></Item>}
                </dl>
            </section>

            <div className="flex gap-1 overflow-x-auto border-b border-line" role="tablist" aria-label="Vendor sections">
                {TABS.map(([key, label, list]) => (
                    <button key={key} type="button" role="tab" aria-selected={tab[0] === key} onClick={() => { setFlash(""); setParams({ tab: key }, { replace: true }); }} className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-semibold transition ${tab[0] === key ? "border-brand text-brand-ink" : "border-transparent text-ink-3 hover:text-ink"}`}>
                        {label} <span className="font-normal text-muted">({vendor[list].length})</span>
                    </button>
                ))}
            </div>

            <TabBody vendor={vendor} people={people} closed={closed} onDone={done} />

            {modal === "edit" && <VendorFormModal vendor={vendor} people={people} onClose={() => setModal("")} onSaved={() => done("Vendor updated.")} />}
            {modal === "lifecycle" && <LifecycleModal vendor={vendor} onClose={() => setModal("")} onSaved={done} />}
        </div>
    );
}

export default function VendorDetail() {
    const { vendorId } = useParams();
    return <Inner key={vendorId} id={vendorId} />;
}
