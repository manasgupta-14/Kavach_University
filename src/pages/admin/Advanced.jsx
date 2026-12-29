import { useState } from "react";
import { apiFetch } from "../../api/client.js";
import Alert from "../../components/shared/Alert.jsx";
import { field, ghostBtn, pageSub, pageTitle, panel, primaryBtn } from "../../components/shared/ui.js";
import { Table, download, rows } from "./Operations.jsx";

const DECISION = ["Pending", "In scope", "Out of scope"];
const SUGGESTION = ["Open", "Accepted", "Rejected"];
const VERSION = ["Pending approval", "Approved", "Rejected", "Superseded", "Withdrawn"];
const btn = (text, onClick, primary) => <button type="button" className={primary ? primaryBtn : ghostBtn} onClick={onClick}>{text}</button>;
const input = (ph, value, set) => <input aria-label={ph} className={field} placeholder={ph} value={value} onChange={(e) => set(e.target.value)} />;

/* Shows any API response: lists become tables, objects become rows. */
function Show({ data }) {
    if (data == null) return null;
    if (Array.isArray(data)) return typeof data[0] === "object" ? <Table list={data} empty="No records." /> : <p className="p-3 text-sm text-ink">{data.join(", ") || "No records."}</p>;
    if (typeof data !== "object") return <p className="p-3 text-sm text-ink">{String(data)}</p>;
    return Object.entries(data).map(([k, v]) => (
        <div key={k} className="border-t border-line p-2 text-sm text-ink"><b>{k}: </b>{v && typeof v === "object" ? <Show data={v} /> : String(v ?? "-")}</div>
    ));
}

/* One place for every call: result, error and busy state. */
function useRun() {
    const [out, setOut] = useState(null);
    const [msg, setMsg] = useState("");
    const run = async (path, options, after) => {
        const r = await apiFetch(path, { timeoutMs: 120000, ...options });
        setMsg(r.ok ? r.message || "" : r.error);
        if (r.ok) { setOut(r.data ?? { result: "Done" }); after?.(r.data); }
        return r;
    };
    return { out, setOut, msg, setMsg, run };
}

const Shell = ({ title, sub, msg, children }) => (
    <div className="space-y-4">
        <div><h1 className={pageTitle}>{title}</h1><p className={pageSub}>{sub}</p></div>
        {msg && <Alert>{msg}</Alert>}
        {children}
    </div>
);
const Card = ({ title, children }) => <section className={`${panel} space-y-3 p-4`}><h2 className="font-semibold text-ink">{title}</h2>{children}</section>;

export function DataGovernance() {
    const { out, setOut, msg, setMsg, run } = useRun();
    const [sources, setSources] = useState(null);
    const [ds, setDs] = useState("");
    const [view, setView] = useState("");
    const [note, setNote] = useState("");
    const [hours, setHours] = useState("24");
    const loadSources = async () => { if (!sources) { const r = await apiFetch("/api/datasources"); if (r.ok) setSources(rows(r.data)); else setMsg(r.error); } };
    const show = (name, path) => { setView(name); setOut(null); run(path); };
    const sync = `/api/schemasync/datasource/${ds}`;
    const tablesPath = `/api/tableinventory?dataSourceId=${ds}`;
    const columnsPath = `/api/columnsuggestions?dataSourceId=${ds}`;
    const versionsPath = `/api/mappingversions/datasource/${ds}`;
    const post = (path, body, refresh, method = "POST") => run(path, { method, body }, () => refresh && run(refresh));
    const list = rows(out);
    const importCsv = (file) => { const body = new FormData(); body.append("file", file); post(`/api/columnsuggestions/import/${ds}`, body, columnsPath); };

    return (
        <Shell title="Data governance" sub="Schema, tables, columns and mapping approvals for a data source" msg={msg}>
            <select aria-label="Data source" className={field} value={ds} onFocus={loadSources} onChange={(e) => { setDs(e.target.value); setOut(null); setView(""); }}>
                <option value="">Select a data source</option>
                {sources?.map((s) => <option key={s.id} value={s.id}>{s.name || s.displayName || s.id}</option>)}
            </select>
            <div className="flex flex-wrap gap-2">
                {btn("Pending approvals", () => show("versions", "/api/mappingversions/pending"))}
                {ds && <>
                    {btn("Mapping versions", () => show("versions", versionsPath))}
                    {btn("Mapping status", () => show("", `${versionsPath}/status`))}
                    {btn("Schema status", () => show("", `${sync}/status`))}
                    {btn("Sync runs", () => show("", `${sync}/runs`))}
                    {btn("Schema drift", () => show("drift", `${sync}/drift`))}
                    {btn("Erasure readiness", () => show("", `${sync}/erasure-readiness`))}
                    {btn("Tables", () => show("tables", tablesPath))}
                    {btn("Columns", () => show("columns", columnsPath))}
                </>}
            </div>
            {ds && (
                <Card title="Actions">
                    {input("Note or reason", note, setNote)}
                    <div className="flex flex-wrap gap-2">
                        {btn("Run schema sync", () => post(`${sync}/run`), true)}
                        {btn("Scan tables", () => post(`/api/tableinventory/scan/${ds}`, undefined, tablesPath))}
                        {btn("Accept table suggestions", () => post(`/api/tableinventory/accept-suggestions/${ds}`, undefined, tablesPath))}
                        {btn("Suggest columns", () => post(`/api/columnsuggestions/generate/${ds}`, undefined, columnsPath))}
                        {btn("Accept high confidence", () => post(`/api/columnsuggestions/accept-high-confidence/${ds}`, undefined, columnsPath))}
                        {btn("Submit mappings for approval", () => post(`${versionsPath}/submit`, { note: note || null }, versionsPath))}
                        {btn("Export columns", async () => setMsg(await download(`/api/columnsuggestions/export/${ds}`, "columns.csv")))}
                    </div>
                    <label className="block text-sm text-muted">Import reviewed columns <input type="file" accept=".csv" onChange={(e) => e.target.files[0] && importCsv(e.target.files[0])} /></label>
                    {input("Sync interval in hours", hours, setHours)}
                    <div className="flex gap-2">
                        {btn("Turn sync on", () => post(`${sync}/settings`, { syncEnabled: true, syncIntervalHours: Number(hours) || null }, `${sync}/status`, "PUT"))}
                        {btn("Turn sync off", () => post(`${sync}/settings`, { syncEnabled: false, syncIntervalHours: null }, `${sync}/status`, "PUT"))}
                    </div>
                </Card>
            )}
            <div className={panel}>
                {view === "versions" && <Table list={list.map((v) => ({ ...v, state: VERSION[v.status] ?? v.status }))} cols={["versionNumber", "state", "mappingCount", "tableCount"]} empty="No mapping versions." actions={(v) => <>
                    {btn("View", () => show("", `/api/mappingversions/${v.id}`))}
                    {v.status === 0 && <>
                        {btn("Approve", () => post(`/api/mappingversions/${v.id}/approve`, { note: note || null }, "/api/mappingversions/pending"), true)}
                        {btn("Reject", () => post(`/api/mappingversions/${v.id}/reject`, { reason: note || null }, "/api/mappingversions/pending"))}
                        {btn("Withdraw", () => post(`/api/mappingversions/${v.id}/withdraw`, undefined, "/api/mappingversions/pending"))}
                    </>}
                </>} />}
                {view === "tables" && <Table list={list.map((t) => ({ ...t, scope: DECISION[t.decision] ?? t.decision }))} cols={["schemaName", "tableName", "scope"]} empty="No tables yet. Run Scan tables." actions={(t) => <>
                    {btn("In scope", () => post(`/api/tableinventory/${t.id}/decision`, { decision: 1 }, tablesPath, "PUT"))}
                    {btn("Exclude", () => post(`/api/tableinventory/${t.id}/decision`, { decision: 2, exclusionReason: note || null }, tablesPath, "PUT"))}
                    {btn("Use note as key column", () => post(`/api/columnsuggestions/tables/${t.id}/lookup-key`, { columnName: note }, tablesPath, "PUT"))}
                </>} />}
                {view === "columns" && <Table list={list.map((c) => ({ ...c, state: SUGGESTION[c.status] ?? c.status }))} cols={["tableName", "columnName", "state"]} empty="No suggestions yet." actions={(c) => c.status === 0
                    ? <>{btn("Accept", () => post(`/api/columnsuggestions/${c.id}/accept`, {}, columnsPath))}{btn("Reject", () => post(`/api/columnsuggestions/${c.id}/reject`, { reason: note || null }, columnsPath))}</>
                    : btn("Reopen", () => post(`/api/columnsuggestions/${c.id}/reopen`, undefined, columnsPath))} />}
                {view === "drift" && <Table list={list} empty="No open drift." actions={(f) => btn("Acknowledge", () => post(`/api/schemasync/drift/${f.id}/acknowledge`, { note: note || null }, `${sync}/drift`))} />}
                {view === "" && <Show data={out} />}
            </div>
            {ds && <SourceImport key={ds} ds={ds} />}
        </Shell>
    );
}

function SourceImport({ ds }) {
    const { out, msg, run } = useRun();
    const [schema, setSchema] = useState("");
    const [table, setTable] = useState("");
    const [name, setName] = useState("");
    const creds = "/api/ingestion/provider-credentials";
    return (
        <Card title="Direct database import and provider credentials">
            {msg && <Alert>{msg}</Alert>}
            {input("Schema name (optional)", schema, setSchema)}
            {input("Table name (optional)", table, setTable)}
            {btn("Start database import", () => run("/api/ingestion/direct-db/start", { method: "POST", body: { dataSourceId: ds, schemaName: schema || null, tableName: table || null } }), true)}
            {input("Credential name", name, setName)}
            <div className="flex flex-wrap gap-2">
                {btn("Create credential", () => name.trim() && run(creds, { method: "POST", body: { dataSourceId: ds, name: name.trim() } }))}
                {btn("List credentials", () => run(creds))}
                {btn("Rotate API bridge secret", () => window.confirm("The old secret will stop working. Continue?") && run(`/api/datasources/${ds}/api-bridge/secret`, { method: "POST" }))}
            </div>
            {Array.isArray(out)
                ? <Table list={out} cols={["name", "dataSourceName", "isActive", "expiresAtUtc"]} empty="No credentials." actions={(c) => c.isActive && btn("Revoke", () => run(`${creds}/${c.id}`, { method: "DELETE" }, () => run(creds)))} />
                : <Show data={out} />}
        </Card>
    );
}

export function PrivacyTools() {
    const { out, msg, run } = useRun();
    const [a, setA] = useState("");
    const [b, setB] = useState("");
    const [operation, setOperation] = useState("");
    const candidates = Array.isArray(out) ? out : Object.values(out || {}).find(Array.isArray) || [];
    const linkable = candidates.filter((c) => c?.candidateToken);
    return (
        <Shell title="Privacy tools" sub="Identity linking, policy checks, consent withdrawal and statistics" msg={msg}>
            <Card title="Lookups">
                {input("Data principal ID or consent record ID", a, setA)}
                {input("Consent purpose ID (policy check)", b, setB)}
                {input("Operation (policy) or reason (withdrawal)", operation, setOperation)}
                <div className="flex flex-wrap gap-2">
                    {btn("Find identities", () => run(`/api/identitylinking/principal/${a}/discover`, { method: "POST" }))}
                    {btn("Check policy", () => run("/api/policy/evaluate", { method: "POST", body: { dataPrincipalId: a, consentPurposeId: b, operation, recordAuditEvidence: true } }))}
                    {btn("Check consent policy", () => run("/api/consent/policy/evaluate", { method: "POST", body: { dataPrincipalId: a, consentPurposeId: b, operation, recordAuditEvidence: true } }))}
                    {btn("Withdraw consent", () => window.confirm("Withdraw this consent and notify processors?") && run(`/api/webhooks/consent/${a}/withdraw`, { method: "POST", body: { reason: operation || null } }))}
                    {btn("Withdrawal evidence", () => run(`/api/webhooks/consent/${a}/evidence`))}
                </div>
                <div className="flex flex-wrap gap-2">
                    {btn("Policy history", () => run("/api/policy/evaluations"))}
                    {btn("Webhook dispatches", () => run("/api/webhooks/dispatches"))}
                    {btn("Consent stats", () => run("/api/consent/stats"))}
                    {btn("Server alerts", () => run("/api/alerts/admin"))}
                    {btn("Audit summary", () => run("/api/audit/logs/summary"))}
                </div>
            </Card>
            {linkable.length > 0 && <Card title="Possible matches">{linkable.map((c) => <div key={c.candidateToken} className="flex justify-between gap-3 text-sm text-ink"><span>{Object.entries(c).filter(([k]) => k !== "candidateToken").map(([, v]) => String(v)).join(" | ")}</span>{btn("Link", () => run("/api/identitylinking/confirm", { method: "POST", body: { candidateToken: c.candidateToken } }))}</div>)}</Card>}
            <div className={panel}><Show data={out?.items || out} /></div>
        </Shell>
    );
}
