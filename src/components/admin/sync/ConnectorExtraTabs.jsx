import { useState } from "react";
import { approval, erasure, schema } from "../../../api/sync.js";
import { confirmAction } from "../../shared/confirm.js";
import { field, ghostBtn, panel, primaryBtn } from "../../shared/ui.js";
import { Select } from "../vendors/formBits.jsx";
import { Table, useAction, useLoad, when } from "./kit.jsx";

const picker = (sources, value, onChange) => <Select placeholder="Select a data source" options={sources.rows.map((s) => ({ value: s.id, label: s.name }))} value={value} onChange={(e) => onChange(e.target.value)} />;
const noteInput = (value, onChange, label) => <input className={field} aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} />;

export function ApprovalTab({ sources }) {
    const list = useLoad(approval.pending);
    const action = useAction(list.reload);
    const [source, setSource] = useState("");
    const [note, setNote] = useState("");
    const decide = async (id, ok) => {
        if (!ok && !note.trim()) return action.run(async () => ({ ok: false, error: "Write a reason before rejecting." }));
        if (await confirmAction({ title: ok ? "Approve this mapping?" : "Reject this mapping?", message: "This decision is recorded.", confirmLabel: ok ? "Approve" : "Reject" }))
            action.run(() => (ok ? approval.approve(id) : approval.reject(id, note.trim())), ok ? "Approved." : "Rejected.");
    };
    return (
        <div className="space-y-3">
            <div className={`${panel} grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto]`}>
                {picker(sources, source, setSource)}
                {noteInput(note, setNote, "Note or rejection reason")}
                <button type="button" className={primaryBtn} disabled={!source || action.busy} onClick={() => action.run(() => approval.submit(source, note.trim() || null), "Sent for approval.")}>Submit for approval</button>
            </div>
            {action.note}
            <Table state={list} empty="Nothing is waiting for approval" head={["Data source", "Version", "Fields", "Submitted by", "Submitted", ""]} rows={list.data || []}
                render={(p) => [p.dataSourceName, p.version.versionNumber, `${p.version.mappingCount} in ${p.version.tableCount} table(s)`, p.submittedByName || "—", when(p.version.submittedAtUtc),
                    p.canApprove ? (
                        <div className="flex gap-2">
                            <button type="button" className={ghostBtn} disabled={action.busy} onClick={() => decide(p.version.id, true)}>Approve</button>
                            <button type="button" className={ghostBtn} disabled={action.busy} onClick={() => decide(p.version.id, false)}>Reject</button>
                        </div>
                    ) : "Needs another approver"]} />
        </div>
    );
}

function SourceSync({ id }) {
    const status = useLoad(() => schema.status(id), id);
    const drift = useLoad(() => schema.drift(id), id);
    const action = useAction(() => { status.reload(); drift.reload(); });
    const [note, setNote] = useState("");
    const s = status.data;
    return (
        <div className="space-y-3">
            {s && (
                <div className={`${panel} flex flex-wrap items-center justify-between gap-3 p-4 text-sm text-ink`}>
                    <p>Last sync: {when(s.settings.lastSyncAttemptAtUtc)} ({s.settings.lastSyncStatus}). Every {s.settings.intervalHours} hours. {s.openBlocking} blocking, {s.openWarnings} warnings.{s.erasureBlocked && " Erasure is blocked."}</p>
                    <div className="flex gap-2">
                        <button type="button" className={ghostBtn} disabled={action.busy} onClick={() => action.run(() => schema.settings(id, { syncEnabled: !s.settings.syncEnabled, syncIntervalHours: s.settings.usesDefaultInterval ? null : s.settings.intervalHours }), "Setting saved.")}>{s.settings.syncEnabled ? "Turn auto sync off" : "Turn auto sync on"}</button>
                        <button type="button" className={primaryBtn} disabled={action.busy} onClick={() => action.run(() => schema.run(id), "Sync finished.")}>{action.busy ? "Working…" : "Sync now"}</button>
                    </div>
                </div>
            )}
            {action.note}
            {noteInput(note, setNote, "Note for acknowledging a change")}
            <Table state={drift} empty="No schema changes found" head={["Table / column", "Change", "Severity", "Last seen", ""]} rows={drift.data?.items || []}
                render={(d) => [[d.schemaName, d.tableName, d.columnName].filter(Boolean).join("."), d.detail, String(d.severity), when(d.lastSeenAtUtc),
                    d.acknowledgedAtUtc ? "Acknowledged" : <button type="button" className={ghostBtn} disabled={action.busy} onClick={() => action.run(() => schema.acknowledge(d.id, note.trim() || null), "Acknowledged.")}>Acknowledge</button>]} />
        </div>
    );
}

export function SchemaSyncTab({ sources }) {
    const [source, setSource] = useState("");
    return (
        <div className="space-y-3">
            {picker(sources, source, setSource)}
            {source && <SourceSync key={source} id={source} />}
        </div>
    );
}

function Task({ id, onDone }) {
    const task = useLoad(() => erasure.get(id), id);
    const action = useAction(task.reload);
    const [note, setNote] = useState("");
    const [result, setResult] = useState(null);
    const check = async () => {
        const r = await action.run(() => erasure.check(id), "Check finished.");
        if (r.ok) setResult(r.data);
    };
    const done = async () => {
        let r = await action.run(() => erasure.done(id, { note: note.trim() || null, confirmWithoutCheck: false }), "Saved.");
        if (!r.ok) return;
        setResult(r.data.check);
        if (!r.data.completed && !r.data.check.checked && (await confirmAction({ title: "Mark done without a check?", message: r.data.check.message, confirmLabel: "Mark done" })))
            r = await action.run(() => erasure.done(id, { note: note.trim() || null, confirmWithoutCheck: true }), "Marked done.");
        if (r.data?.completed) onDone();
    };
    if (task.loading) return null;
    if (!task.data) return <p className="text-sm text-muted">{task.error}</p>;
    const t = task.data;
    return (
        <div className={`${panel} space-y-2 p-4 text-sm text-ink`}>
            <p className="break-all font-semibold">Keys: {t.keys.join(", ") || "—"}</p>
            {t.tables.map((x) => <p key={`${x.schema}.${x.table}`}>{x.schema}.{x.table} (by {x.keyColumn}, {x.rowsFound} rows): {x.columns.map((c) => `${c.name} → ${c.action}`).join(", ")}</p>)}
            {t.notes.map((n) => <p key={n} className="text-muted">{n}</p>)}
            {result && <p className="font-semibold">{result.message}</p>}
            {action.note}
            {!t.task.doneAtUtc && (
                <div className="flex flex-wrap gap-2">
                    {noteInput(note, setNote, "Note")}
                    <button type="button" className={ghostBtn} disabled={action.busy} onClick={check}>Check</button>
                    <button type="button" className={primaryBtn} disabled={action.busy} onClick={done}>Mark done</button>
                </div>
            )}
        </div>
    );
}

export function ErasureTasksTab() {
    const [open, setOpen] = useState(true);
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState(null);
    const list = useLoad(() => erasure.list(open, page), `${open}-${page}`);
    const pages = Math.max(1, Math.ceil((list.data?.totalCount || 0) / 25));
    return (
        <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={open} onChange={(e) => { setOpen(e.target.checked); setPage(1); setSelected(null); }} /> Open tasks only</label>
            <Table state={list} empty="No erasure tasks" head={["Person", "Data source", "Due", "Rows", "Status", ""]} rows={list.data?.items || []}
                render={(t) => [t.principalName || t.principalReference || "—", t.dataSourceName || "—", when(t.dueAtUtc), t.rowsFound, t.status, <button type="button" className={ghostBtn} onClick={() => setSelected(t.stepId)}>Open</button>]} />
            {pages > 1 && (
                <div className="flex items-center gap-2 text-sm text-ink">
                    <button type="button" className={ghostBtn} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                    Page {page} of {pages}
                    <button type="button" className={ghostBtn} disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
                </div>
            )}
            {selected && <Task key={selected} id={selected} onDone={() => { setSelected(null); list.reload(); }} />}
        </div>
    );
}
