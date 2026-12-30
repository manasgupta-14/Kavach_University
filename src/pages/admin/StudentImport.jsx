import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../../api/client.js";
import { ingestion } from "../../api/sync.js";
import { Pill } from "../../components/admin/connector/bits.jsx";
import { useDataSources } from "../../components/admin/connector/helpers.js";
import { Table, useLoad, when } from "../../components/admin/sync/kit.jsx";
import { Select } from "../../components/admin/vendors/formBits.jsx";
import Alert from "../../components/shared/Alert.jsx";
import StatTile from "../../components/shared/StatTile.jsx";
import { field, ghostBtn, pageSub, pageTitle, panel, primaryBtn } from "../../components/shared/ui.js";

const num = (v) => Number(v || 0).toLocaleString("en-IN");
const STATUS = { Completed: ["ok", "Completed"], CompletedWithErrors: ["warn", "Completed with errors"], Failed: ["bad", "Failed"], Running: ["muted", "Running"] };
const COLUMNS = { externalReferenceId: "Student ID", fullName: "Full name", email: "Email", phoneNumber: "Phone", consumerNo: "Consumer no.", dateOfBirth: "Date of birth", class: "Class", preferredLocale: "Language" };

export default function StudentImport() {
    const jobs = useLoad(ingestion.jobs);
    const service = useLoad(ingestion.status);
    const sources = useDataSources();
    const [file, setFile] = useState(null);
    const [keyColumn, setKeyColumn] = useState("");
    const [sourceId, setSourceId] = useState("");
    const [preview, setPreview] = useState(null);
    const [message, setMessage] = useState(null);
    const [busy, setBusy] = useState("");
    const navigate = useNavigate();

    const pick = (next) => {
        setFile(next || null);
        setPreview(null);
        setMessage(null);
    };

    const send = async (step) => {
        const body = new FormData();
        body.append("File", file);
        if (keyColumn.trim()) body.append("KeyColumn", keyColumn.trim());
        if (sourceId) body.append("DataSourceId", sourceId);
        setBusy(step);
        setMessage(null);
        const r = await apiFetch(`/api/ingestion/csv/${step}`, { method: "POST", body, timeoutMs: 120000 });
        setBusy("");
        if (!r.ok) return setMessage({ tone: "error", text: r.error });
        if (step === "preview") return setPreview(r.data);
        setPreview(null);
        setFile(null);
        setMessage({ tone: "success", text: "Import started. Use Refresh to follow its progress." });
        jobs.reload();
    };

    const rows = jobs.data || [];
    const total = (key) => (jobs.data ? num(rows.reduce((sum, j) => sum + (j[key] || 0), 0)) : "—");
    const found = preview ? Object.entries(COLUMNS).filter(([k]) => preview.columns?.[k]) : [];

    return (
        <div className="space-y-5">
            <div>
                <h1 className={pageTitle}>Student import</h1>
                <p className={pageSub}>Upload a CSV, check it, then import. Nothing is saved while checking.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatTile label="Imports shown" value={jobs.data ? rows.length : "—"} icon="book" />
                <StatTile label="Added" value={total("totalInserted")} icon="shieldCheck" tone="ok" />
                <StatTile label="Updated" value={total("totalUpdated")} icon="notice" tone="violet" />
                <StatTile label="Rejected" value={total("totalFailed")} icon="alert" tone="warn" />
            </div>

            {service.data?.ready === false && <Alert>Import service is not ready: {service.data.reason || "no reason given"}</Alert>}

            <section className={`${panel} space-y-4 p-5`}>
                <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}
                    className="block cursor-pointer rounded-[12px] border-2 border-dashed border-line bg-subtle p-8 text-center focus-within:border-brand hover:border-brand">
                    <span className="block text-base font-semibold text-ink">{file ? file.name : "Drop your CSV file here or click to choose"}</span>
                    <span className="mt-1 block text-sm text-muted">{file ? `${num(Math.ceil(file.size / 1024))} KB` : "CSV only, up to 25 MB"}</span>
                    <input type="file" accept=".csv" className="sr-only" onChange={(e) => { pick(e.target.files[0]); e.target.value = ""; }} />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                    <input className={field} aria-label="Key column" placeholder="Key column, e.g. enrollment no. (optional)" value={keyColumn} onChange={(e) => { setKeyColumn(e.target.value); setPreview(null); }} />
                    <Select placeholder="Exported from which system? (if asked)" options={sources.rows.map((s) => ({ value: s.id, label: s.name }))} value={sourceId} onChange={(e) => { setSourceId(e.target.value); setPreview(null); }} />
                </div>
                {message && <Alert tone={message.tone}>{message.text}</Alert>}

                {preview && (
                    <div className="space-y-3">
                        <div className="flex flex-wrap gap-2">
                            <Pill tone="muted">{num(preview.totalRows)} rows</Pill>
                            <Pill tone="ok">{num(preview.validRows)} valid</Pill>
                            <Pill tone={preview.invalidRows ? "bad" : "muted"}>{num(preview.invalidRows)} invalid</Pill>
                        </div>
                        {found.length > 0 && <p className="text-sm text-ink-3">Columns matched: {found.map(([k, label]) => `${label} ← ${preview.columns[k]}`).join(", ")}</p>}
                        {preview.needsDataSource && !sourceId && <Alert>Select the system this file was exported from, then check again.</Alert>}
                        {preview.warnings?.map((w) => <p key={w} className="text-sm text-muted">{w}</p>)}
                        {preview.problems?.slice(0, 10).map((p, i) => <p key={i} className="text-sm text-ink">Row {p.rowNumber}: {p.problem}</p>)}
                    </div>
                )}

                <div className="flex flex-wrap gap-2">
                    <button type="button" className={ghostBtn} disabled={!file || !!busy} onClick={() => send("preview")}>{busy === "preview" ? "Checking…" : "Check file"}</button>
                    <button type="button" className={primaryBtn} disabled={!preview?.validRows || (preview.needsDataSource && !sourceId) || !!busy} onClick={() => send("start")}>{busy === "start" ? "Importing…" : preview?.validRows ? `Import ${num(preview.validRows)} rows` : "Import"}</button>
                </div>
            </section>

            <section className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                    <h2 className="text-base font-semibold text-ink">Import history</h2>
                    <button type="button" className={ghostBtn} onClick={jobs.reload}>Refresh</button>
                </div>
                <Table state={jobs} empty="No imports yet" head={["Source", "Started", "Received", "Added", "Updated", "Rejected", "Status", ""]} rows={rows}
                    render={(j) => [
                        <span className="font-semibold text-ink">{j.sourceSystem}<span className="block text-xs font-normal text-muted">{j.channel === "CsvUpload" ? "CSV upload" : j.channel === "DirectDb" ? "Read from database" : j.channel}</span></span>,
                        when(j.createdAtUtc), num(j.totalReceived), num(j.totalInserted), num(j.totalUpdated), num(j.totalFailed),
                        <Pill tone={STATUS[j.status]?.[0] || "muted"}>{STATUS[j.status]?.[1] || j.status}</Pill>,
                        <button type="button" className={ghostBtn} onClick={() => navigate(`/dashboard/imports/${j.jobId}`)}>View</button>,
                    ]} />
            </section>
        </div>
    );
}
