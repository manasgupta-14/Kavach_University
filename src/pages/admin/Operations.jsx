import { useCallback, useEffect, useState } from "react";
import { apiFetch, BASE_URL } from "../../api/client.js";
import Alert from "../../components/shared/Alert.jsx";
import { field, ghostBtn, pageSub, pageTitle, panel, primaryBtn } from "../../components/shared/ui.js";

const JOB_STATUS = ["Pending dry run", "Awaiting approval", "Queued", "Running", "Partially completed", "Completed", "Failed", "Blocked", "Cancelled", "Awaiting action"];
const JOB_TYPE = ["Erasure", "Correction", "DSAR export", "Retention sweep"];
export const rows = (d) => (Array.isArray(d) ? d : d?.items || []);
const when = (v) => (v ? new Date(v).toLocaleString() : "-");
const label = (k) => k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());

function useApi(path) {
    const [s, set] = useState({ data: null, error: "", loading: true });
    const load = useCallback(async () => {
        const r = await apiFetch(path);
        set({ data: r.data, error: r.ok ? "" : r.error, loading: false });
    }, [path]);
    useEffect(() => { load(); }, [load]);
    return { ...s, load };
}

export async function download(path, name) {
    const r = await fetch(`${BASE_URL}${path}`, { credentials: "include" });
    if (!r.ok) return (await r.json().catch(() => ({}))).message || "Download is not available for this job.";
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(await r.blob()), download: name });
    a.click();
    URL.revokeObjectURL(a.href);
    return "";
}

export function Table({ list, cols, actions, empty }) {
    if (!list.length) return <p className="p-6 text-sm text-muted">{empty}</p>;
    const keys = cols || Object.keys(list[0]).filter((k) => !/id$/i.test(k) && typeof list[0][k] !== "object");
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead><tr>{keys.map((k) => <th key={k} className="p-3 font-semibold text-muted">{label(k)}</th>)}{actions && <th />}</tr></thead>
                <tbody>
                    {list.map((x, i) => (
                        <tr key={x.id || x.stepId || x.jobId || i} className="border-t border-line">
                            {keys.map((k) => <td key={k} className="p-3 text-ink">{/At(Utc)?$/.test(k) ? when(x[k]) : String(x[k] ?? "-")}</td>)}
                            {actions && <td className="p-3"><div className="flex justify-end gap-2">{actions(x)}</div></td>}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function Page({ title, sub, api, msg, children }) {
    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div><h1 className={pageTitle}>{title}</h1><p className={pageSub}>{sub}</p></div>
                <button className={ghostBtn} onClick={api.load}>Refresh</button>
            </div>
            {(api.error || msg) && <Alert>{api.error || msg}</Alert>}
            <div className={panel}>{api.loading ? <p className="p-6 text-sm text-muted">Loading…</p> : children}</div>
        </div>
    );
}

export function Notifications() {
    const api = useApi("/api/notifications?take=100");
    const [unread, setUnread] = useState(null);
    useEffect(() => { apiFetch("/api/notifications/unread-count").then((r) => r.ok && setUnread(r.data.count)); }, [api.data]);
    const post = async (p) => { await apiFetch(p, { method: "POST" }); api.load(); };
    return (
        <Page title="Notifications" sub={unread == null ? "Alerts sent to your account" : `${unread} unread`} api={api}>
            <div className="p-3"><button className={ghostBtn} onClick={() => post("/api/notifications/read-all")}>Mark all read</button></div>
            <Table list={rows(api.data)} cols={["title", "message", "createdAtUtc", "isRead"]} empty="No notifications yet."
                actions={(n) => !n.isRead && <button className={ghostBtn} onClick={() => post(`/api/notifications/${n.id}/read`)}>Mark read</button>} />
        </Page>
    );
}

export function ErasureTasks() {
    const api = useApi("/api/erasuretasks?open=true");
    const [task, setTask] = useState(null);
    const [note, setNote] = useState("");
    const [force, setForce] = useState(false);
    const [msg, setMsg] = useState("");
    const open = async (id) => {
        const r = await apiFetch(`/api/erasuretasks/${id}`);
        setMsg(r.ok ? "" : r.error); setTask(r.ok ? r.data : null); setNote(""); setForce(false);
    };
    const act = async (step, body) => {
        const r = await apiFetch(`/api/erasuretasks/${task.task.stepId}/${step}`, { method: "POST", body, timeoutMs: 60000 });
        const check = r.data?.check || r.data;
        setMsg(r.ok ? check?.message || "Saved." : r.error);
        if (r.ok && r.data?.completed) { setTask(null); api.load(); }
    };
    return (
        <Page title="Erasure tasks" sub="Remove the data in the source system, then confirm here" api={api} msg={msg}>
            <Table list={rows(api.data)} cols={["principalName", "dataSourceName", "rowsFound", "status", "dueAtUtc"]} empty="No open erasure tasks."
                actions={(t) => <button className={ghostBtn} onClick={() => open(t.stepId)}>Open</button>} />
            {task && (
                <div className="space-y-3 border-t border-line p-4 text-sm text-ink">
                    <p><b>Record keys:</b> {task.keys?.join(", ") || "-"}</p>
                    {task.tables?.map((t, i) => (
                        <div key={i}><b>{t.schema}.{t.table}</b>: {t.columns?.map((c) => `${c.name} (${c.action})`).join(", ")}</div>
                    ))}
                    {task.notes?.map((n) => <p key={n} className="text-muted">{n}</p>)}
                    <input className={field} placeholder="Note" value={note} onChange={(e) => setNote(e.target.value)} />
                    <label className="flex gap-2"><input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} />Confirm without automatic check (add a note)</label>
                    <div className="flex gap-2">
                        <button className={ghostBtn} onClick={() => act("check")}>Check data</button>
                        <button className={primaryBtn} disabled={force && !note.trim()} onClick={() => act("done", { note: note.trim() || null, confirmWithoutCheck: force })}>Mark done</button>
                    </div>
                </div>
            )}
        </Page>
    );
}

export function ComplianceJobs() {
    const api = useApi("/api/compliancejobs");
    const [msg, setMsg] = useState("");
    const post = async (id, action) => {
        const r = await apiFetch(`/api/compliancejobs/${id}/${action}`, { method: "POST" });
        setMsg(r.ok ? "" : r.error); api.load();
    };
    const get = async (id, kind, ext) => setMsg(await download(`/api/compliancejobs/${id}/${kind}`, `${kind}-${id}.${ext}`));
    const list = rows(api.data).map((j) => ({ ...j, type: JOB_TYPE[j.jobType] ?? j.jobType, state: JOB_STATUS[j.status] ?? j.status }));
    return (
        <Page title="Compliance jobs" sub="Erasure, correction and data export runs" api={api} msg={msg}>
            <Table list={list} cols={["type", "state", "createdAtUtc", "completedAtUtc"]} empty="No compliance jobs yet."
                actions={(j) => (
                    <>
                        {j.status === 1 && <button className={primaryBtn} onClick={() => post(j.id, "approve")}>Approve</button>}
                        {[4, 6, 7].includes(j.status) && <button className={ghostBtn} onClick={() => post(j.id, "retry")}>Retry</button>}
                        {[0, 1, 2].includes(j.status) && <button className={ghostBtn} onClick={() => post(j.id, "cancel")}>Cancel</button>}
                        {j.status === 5 && j.jobType === 0 && <button className={ghostBtn} onClick={() => get(j.id, "certificate", "pdf")}>Certificate</button>}
                        {j.status === 5 && j.jobType === 2 && <button className={ghostBtn} onClick={() => get(j.id, "dsar-export", "zip")}>Export</button>}
                    </>
                )} />
        </Page>
    );
}

export function CsvImport() {
    const api = useApi("/api/ingestion/jobs?take=50");
    const [file, setFile] = useState(null);
    const [keyColumn, setKey] = useState("");
    const [preview, setPreview] = useState(null);
    const [msg, setMsg] = useState("");
    const [busy, setBusy] = useState(false);
    const [failures, setFailures] = useState(null);
    const [job, setJob] = useState(null);
    const service = useApi("/api/ingestion/status");
    const showJob = async (id) => {
        const r = await apiFetch(`/api/ingestion/jobs/${id}`);
        setMsg(r.ok ? "" : r.error);
        setJob(r.ok ? r.data : null);
    };
    const showFailures = async (id) => {
        const r = await apiFetch(`/api/ingestion/jobs/${id}/failures?pageSize=50`);
        setMsg(r.ok ? "" : r.error);
        setFailures(r.ok ? r.data.rows : null);
    };
    const send = async (step) => {
        const body = new FormData();
        body.append("File", file);
        if (keyColumn.trim()) body.append("KeyColumn", keyColumn.trim());
        setBusy(true);
        const r = await apiFetch(`/api/ingestion/csv/${step}`, { method: "POST", body, timeoutMs: 120000 });
        setBusy(false);
        setMsg(r.ok ? "" : r.error);
        if (!r.ok) return;
        if (step === "preview") setPreview(r.data);
        else { setPreview(null); setMsg("Import started."); api.load(); }
    };
    return (
        <Page title="Student import" sub="Check a CSV file, then import it" api={api} msg={msg}>
            {service.data?.ready === false && <p role="alert" className="p-4 text-sm text-ink">Import service is not ready: {service.data.reason || "no reason given"}</p>}
            <div className="space-y-3 border-b border-line p-4 text-sm text-ink">
                <input type="file" accept=".csv" onChange={(e) => { setFile(e.target.files[0] || null); setPreview(null); }} />
                <input className={field} placeholder="Key column (optional)" value={keyColumn} onChange={(e) => { setKey(e.target.value); setPreview(null); }} />
                <div className="flex gap-2">
                    <button className={ghostBtn} disabled={!file || busy} onClick={() => send("preview")}>Check file</button>
                    <button className={primaryBtn} disabled={!preview?.validRows || preview.needsDataSource || busy} onClick={() => send("start")}>Import {preview?.validRows || ""} rows</button>
                </div>
                {preview && <p>{preview.totalRows} rows, {preview.validRows} valid, {preview.invalidRows} invalid.{preview.needsDataSource && " This file needs a data source before import."}</p>}
                {preview?.warnings?.map((w) => <p key={w} className="text-muted">{w}</p>)}
                {preview?.problems?.slice(0, 10).map((p, i) => <p key={i}>Row {p.rowNumber}: {p.problem}</p>)}
            </div>
            <Table list={rows(api.data)} empty="No imports yet." actions={(j) => <><button className={ghostBtn} onClick={() => showJob(j.jobId || j.id)}>Details</button><button className={ghostBtn} onClick={() => showFailures(j.jobId || j.id)}>Failures</button></>} />
            {job && <dl className="border-t border-line p-4 text-sm text-ink">{Object.entries(job).map(([k, v]) => <div key={k}><b>{label(k)}: </b>{v && typeof v === "object" ? JSON.stringify(v) : String(v ?? "-")}</div>)}</dl>}
            {failures && <div className="border-t border-line"><Table list={failures} empty="This import has no failed rows." /></div>}
        </Page>
    );
}
