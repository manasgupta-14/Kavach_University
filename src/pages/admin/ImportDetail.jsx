import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { apiFetch } from "../../api/client.js";
import { Pill } from "../../components/admin/connector/bits.jsx";
import { Table, useLoad, when } from "../../components/admin/sync/kit.jsx";
import Alert from "../../components/shared/Alert.jsx";
import StatTile from "../../components/shared/StatTile.jsx";
import { ghostBtn, pageSub, pageTitle } from "../../components/shared/ui.js";

const SIZE = 50;
const num = (v) => Number(v || 0).toLocaleString("en-IN");
const STATUS = { Completed: ["ok", "Completed"], CompletedWithErrors: ["warn", "Completed with errors"], Failed: ["bad", "Failed"], Running: ["muted", "Running"] };

export default function ImportDetail() {
    const { jobId } = useParams();
    const fromIngestion = useLocation().pathname.startsWith("/dashboard/ingestion/");
    const [page, setPage] = useState(1);
    const job = useLoad(() => apiFetch(`/api/ingestion/jobs/${jobId}`), jobId);
    const failures = useLoad(() => apiFetch(`/api/ingestion/jobs/${jobId}/failures?page=${page}&pageSize=${SIZE}`), `${jobId}-${page}`);
    useEffect(() => { window.scrollTo(0, 0); }, [jobId, page]);

    const j = job.data;
    const total = failures.data?.totalFailed || 0;
    const pages = Math.max(1, Math.ceil(total / SIZE));
    const back = <Link className="text-sm font-semibold text-brand-ink hover:underline" to={fromIngestion ? "/dashboard/ingestion" : "/dashboard/imports"}>{fromIngestion ? "Back to data ingestion" : "Back to student import"}</Link>;

    return (
        <div className="space-y-5">
            {back}
            {job.error && <Alert action={<button type="button" className={ghostBtn} onClick={job.reload}>Retry</button>}>{job.error}</Alert>}
            {j && (
                <>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h1 className={pageTitle}>{j.sourceSystem}</h1>
                            <p className={pageSub}>Started {when(j.createdAtUtc)}. Finished {when(j.completedAtUtc)}.</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <Pill tone={STATUS[j.status]?.[0] || "muted"}>{STATUS[j.status]?.[1] || j.status}</Pill>
                            <button type="button" className={ghostBtn} onClick={() => { job.reload(); failures.reload(); }}>Refresh</button>
                        </div>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <StatTile label="Received" value={num(j.totalReceived)} icon="book" />
                        <StatTile label="Added" value={num(j.totalInserted)} icon="shieldCheck" tone="ok" />
                        <StatTile label="Updated" value={num(j.totalUpdated)} icon="notice" tone="violet" />
                        <StatTile label="Rejected" value={num(j.totalFailed)} icon="alert" tone="warn" />
                    </div>
                    {j.errorMessage && <Alert>{j.errorMessage}</Alert>}
                </>
            )}
            <h2 className="text-base font-semibold text-ink">Rejected rows</h2>
            <Table state={failures} empty="No rejected rows" head={["#", "Reference", "Email", "Reason"]} rows={(failures.data?.rows || []).map((r, i) => ({ ...r, n: (page - 1) * SIZE + i + 1 }))}
                render={(r) => [r.n, r.externalReferenceId || "—", r.maskedEmail || "—", r.errorMessage]} />
            {pages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink">
                    <span>{num(total)} rejected rows. Page {page} of {pages}</span>
                    <div className="flex gap-2">
                        <button type="button" className={ghostBtn} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                        <button type="button" className={ghostBtn} disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
                    </div>
                </div>
            )}
        </div>
    );
}
