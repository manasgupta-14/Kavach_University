import { useState } from "react";
import { Link } from "react-router-dom";
import { ingestion } from "../../api/sync.js";
import { Table, useAction, useLoad, when } from "../../components/admin/sync/kit.jsx";
import { Pill } from "../../components/admin/connector/bits.jsx";
import { useDataSources } from "../../components/admin/connector/helpers.js";
import { Field, Select } from "../../components/admin/vendors/formBits.jsx";
import { confirmAction } from "../../components/shared/confirm.js";
import { field, ghostBtn, pageSub, pageTitle, panel, primaryBtn } from "../../components/shared/ui.js";

const TABS = [["loads", "Loads"], ["db", "Load from a database"], ["push", "Systems that push people"]];
const num = (v) => Number(v || 0).toLocaleString("en-IN");
const STATUS = { Completed: ["ok", "Completed"], CompletedWithErrors: ["warn", "Completed with errors"], Failed: ["bad", "Failed"], Running: ["muted", "Running"] };

function Loads() {
    const jobs = useLoad(ingestion.jobs);
    const [filter, setFilter] = useState("");
    return (
        <div className="space-y-3">
            <select className={`${field} max-w-60`} aria-label="Status" value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="">Any status</option>
                {Object.entries(STATUS).map(([v, [, label]]) => <option key={v} value={v}>{label}</option>)}
            </select>
            <Table state={jobs} empty="No loads yet" head={["Source", "Started", "Received", "Added", "Updated", "Rejected", "Status"]}
                rows={(jobs.data || []).filter((j) => !filter || j.status === filter)}
                render={(j) => [
                    <Link className="font-semibold text-brand-ink hover:underline" to={`/dashboard/ingestion/${j.jobId}`}>{j.sourceSystem}</Link>,
                    when(j.createdAtUtc), num(j.totalReceived), num(j.totalInserted), num(j.totalUpdated), num(j.totalFailed),
                    <Pill tone={STATUS[j.status]?.[0] || "muted"}>{STATUS[j.status]?.[1] || j.status}</Pill>,
                ]} />
        </div>
    );
}

function FromDatabase({ sources, onStarted }) {
    const [f, setF] = useState({ dataSourceId: "", schemaName: "", tableName: "" });
    const action = useAction();
    const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
    const start = async (e) => {
        e.preventDefault();
        const r = await action.run(() => ingestion.startDb({ ...f, schemaName: f.schemaName || null, tableName: f.tableName || null }), "Load started.");
        if (r.ok) onStarted();
    };
    return (
        <form onSubmit={start} className={`${panel} grid max-w-2xl gap-4 p-5`}>
            <Field label="Data source" required><Select placeholder="Select a data source" options={sources.rows.map((s) => ({ value: s.id, label: s.name }))} value={f.dataSourceId} onChange={set("dataSourceId")} /></Field>
            <Field label="Schema"><input className={field} value={f.schemaName} onChange={set("schemaName")} /></Field>
            <Field label="Table"><input className={field} value={f.tableName} onChange={set("tableName")} /></Field>
            {action.note}
            <div><button type="submit" className={primaryBtn} disabled={action.busy || !f.dataSourceId}>{action.busy ? "Starting…" : "Start load"}</button></div>
        </form>
    );
}

function PushSystems({ sources }) {
    const list = useLoad(ingestion.systems);
    const action = useAction(list.reload);
    const [f, setF] = useState({ name: "", dataSourceId: "" });
    const [secret, setSecret] = useState(null);
    const add = async (e) => {
        e.preventDefault();
        const r = await action.run(() => ingestion.addSystem({ ...f, name: f.name.trim() }), "System added.");
        if (r.ok) { setSecret(r.data); setF({ name: "", dataSourceId: "" }); }
    };
    const remove = async (s) => {
        if (await confirmAction({ title: "Remove this system?", message: `"${s.name}" will no longer be able to send people.`, confirmLabel: "Remove" })) action.run(() => ingestion.removeSystem(s.id), "System removed.");
    };
    return (
        <div className="space-y-3">
            <form onSubmit={add} className={`${panel} grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto]`}>
                <input className={field} aria-label="System name" placeholder="System name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
                <Select placeholder="Select a data source" options={sources.rows.map((s) => ({ value: s.id, label: s.name }))} value={f.dataSourceId} onChange={(e) => setF({ ...f, dataSourceId: e.target.value })} />
                <button type="submit" className={primaryBtn} disabled={action.busy || !f.name.trim() || !f.dataSourceId}>Add system</button>
            </form>
            {action.note}
            {secret && (
                <div className={`${panel} space-y-1 p-4 text-sm text-ink`}>
                    <p className="font-semibold">Copy these now. The secret is shown only once.</p>
                    <p className="break-all">Provider key: <code>{secret.providerKey}</code></p>
                    <p className="break-all">Signing secret: <code>{secret.signingSecret}</code></p>
                    <button type="button" className={ghostBtn} onClick={() => setSecret(null)}>I have copied it</button>
                </div>
            )}
            <Table state={list} empty="No systems yet" head={["System", "Provider key", "Data source", "Last used", ""]} rows={list.data || []}
                render={(s) => [s.name, <code className="break-all">{s.providerKey}</code>, s.dataSourceName || "—", when(s.lastUsedAtUtc), s.isActive ? <button type="button" className={ghostBtn} onClick={() => remove(s)}>Remove</button> : "Inactive"]} />
        </div>
    );
}

export default function DataIngestion() {
    const [tab, setTab] = useState("loads");
    const status = useLoad(ingestion.status);
    const sources = useDataSources();
    const s = status.data;
    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className={pageTitle}>Data ingestion</h1>
                    <p className={pageSub}>Bring in students and parents from your university’s own systems. Every row is checked before it is added or updated.</p>
                </div>
                <button type="button" className={ghostBtn} onClick={() => { status.reload(); setTab("loads"); }}>Refresh</button>
            </div>
            {s && (
                <div className={`${panel} flex flex-wrap justify-between gap-3 p-4 text-sm`}>
                    <p className="font-semibold text-ink">{s.ready ? "Ready to load data" : s.reason || "Not ready to load data"}</p>
                    <p className="text-muted">Waiting in memory: {s.bufferedChunks} of {s.channelCapacity} batches, up to {num(s.chunkSize)} people each</p>
                </div>
            )}
            {status.error && <p className="text-sm text-muted">{status.error}</p>}
            {sources.error && <p className="text-sm text-muted">Data sources: {sources.error}</p>}
            <div className="flex gap-1 overflow-x-auto border-b border-line" role="tablist">
                {TABS.map(([k, label]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-semibold ${tab === k ? "border-brand text-brand-ink" : "border-transparent text-ink-3"}`}>{label}</button>)}
            </div>
            {tab === "loads" && <Loads />}
            {tab === "db" && <FromDatabase sources={sources} onStarted={() => setTab("loads")} />}
            {tab === "push" && <PushSystems sources={sources} />}
        </div>
    );
}
