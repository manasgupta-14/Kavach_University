import { useEffect, useState } from "react";
import { Link, useLocation, useOutletContext } from "react-router-dom";
import { getRoleOptions } from "../../api/roles.js";
import { getCourses } from "../../api/training.js";
import { canNow } from "../../auth/access.js";
import { Empty, Pill, Shimmer, td, th } from "../../components/admin/connector/bits.jsx";
import CourseForm from "../../components/admin/training/CourseForm.jsx";
import { audienceText, confirmPublish } from "../../components/admin/training/shared.js";
import Alert from "../../components/shared/Alert.jsx";
import StatTile from "../../components/shared/StatTile.jsx";
import { actionBtn } from "../../components/shared/peopleUi.js";
import { field, ghostBtn, pageSub, pageTitle, panel, primaryBtn } from "../../components/shared/ui.js";

const PLANNED = ["Assignments", "Progress tracking", "Quizzes", "Certificates", "Reminders", "Department compliance"];

export default function Training() {
    const { query = "" } = useOutletContext() || {};
    const base = useLocation().pathname.startsWith("/dpo") ? "/dpo/training" : "/dashboard/training";
    const canManage = canNow("Training.Manage");

    const [typed, setTyped] = useState("");
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [type, setType] = useState("");
    const [version, setVersion] = useState(0);
    const [result, setResult] = useState({ key: "", rows: [], error: "" });
    const [all, setAll] = useState(null);
    const [roles, setRoles] = useState([]);
    const [form, setForm] = useState(null);
    const [busy, setBusy] = useState("");
    const [message, setMessage] = useState(null);

    const wanted = typed.trim() || query;
    useEffect(() => {
        const timer = setTimeout(() => setSearch(wanted), wanted ? 350 : 0);
        return () => clearTimeout(timer);
    }, [wanted]);

    const key = JSON.stringify([search, status, version]);
    useEffect(() => {
        let on = true;
        getCourses({ search, status }).then((r) => on && setResult({ key, rows: r.ok ? r.data : [], error: r.ok ? "" : r.error }));
        return () => { on = false; };
    }, [key, search, status]);

    // Totals ignore the filters.
    useEffect(() => {
        let on = true;
        getCourses().then((r) => on && setAll(r.ok ? r.data : null));
        return () => { on = false; };
    }, [version]);

    useEffect(() => {
        getRoleOptions().then((r) => r.ok && setRoles(r.data));
    }, []);

    const refresh = () => setVersion((v) => v + 1);
    const loading = result.key !== key;
    const rows = result.rows.filter((c) => !type || c.isMandatory === (type === "mandatory"));
    const count = (fn) => (all ? all.filter(fn).length : "—");
    const total = all?.length ?? 0;
    const published = all?.filter((c) => c.status === "Published").length ?? 0;
    const percent = total ? Math.round((published / total) * 100) : 0;

    const publish = async (course) => {
        setMessage(null);
        setBusy(course.trainingCourseId);
        const r = await confirmPublish(course);
        setBusy("");
        if (!r) return;
        setMessage(r.ok ? { tone: "success", text: "Course published." } : { tone: "error", text: r.error });
        if (r.ok) refresh();
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className={pageTitle}>Privacy training and awareness</h1>
                    <p className={pageSub}>Create, review and publish privacy courses.</p>
                </div>
                {canManage && <button type="button" className={primaryBtn} onClick={() => setForm({})}>New training course</button>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatTile label="Total courses" value={count(() => true)} icon="book" />
                <StatTile label="Published" value={count((c) => c.status === "Published")} total={total} icon="shieldCheck" tone="ok" />
                <StatTile label="Drafts" value={count((c) => c.status === "Draft")} total={total} icon="notice" tone="warn" />
                <StatTile label="Mandatory" value={count((c) => c.isMandatory)} total={total} icon="alert" tone="violet" />
            </div>

            {total > 0 && (
                <section className={`${panel} p-5`}>
                    <h2 className="text-sm font-semibold text-ink">Training overview</h2>
                    <p className="mt-1 text-sm text-muted">{published} of {total} courses published ({percent}%). {total - published} still in draft.</p>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-subtle">
                        <div className="h-full rounded-full bg-ok" style={{ width: `${percent}%` }} />
                    </div>
                </section>
            )}

            {message && <Alert tone={message.tone}>{message.text}</Alert>}

            <section className={`${panel} p-4`}>
                <div className="grid gap-3 sm:grid-cols-[1fr_12rem_12rem]">
                    <input className={field} type="search" aria-label="Search courses" placeholder="Search title or topic" value={typed} onChange={(e) => setTyped(e.target.value)} />
                    <select className={field} aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
                        <option value="">All statuses</option>
                        <option value="Draft">Draft</option>
                        <option value="Published">Published</option>
                    </select>
                    <select className={field} aria-label="Course type" value={type} onChange={(e) => setType(e.target.value)}>
                        <option value="">Mandatory and optional</option>
                        <option value="mandatory">Mandatory</option>
                        <option value="optional">Optional</option>
                    </select>
                </div>

                {loading ? <Shimmer /> : result.error ? (
                    <div className="mt-4"><Alert action={<button type="button" className={ghostBtn} onClick={refresh}>Retry</button>}>{result.error}</Alert></div>
                ) : !rows.length ? (
                    <Empty title={search || status || type ? "No courses match these filters" : "No training courses yet"}>
                        {search || status || type ? "Change or clear the filters." : "Courses you create will appear here."}
                    </Empty>
                ) : (
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[720px]">
                            <thead>
                                <tr className="border-b border-line">
                                    {["Course", "Version", "Audience", "Type", "Status", "Actions"].map((h) => <th key={h} className={th}>{h}</th>)}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((c) => (
                                    <tr key={c.trainingCourseId} className="border-b border-line last:border-0">
                                        <td className={td}>
                                            <Link className="font-semibold text-ink hover:underline" to={`${base}/${c.trainingCourseId}`}>{c.title}</Link>
                                            <span className="block text-xs text-muted">{c.topic}</span>
                                        </td>
                                        <td className={td}>{c.version}</td>
                                        <td className={td}>{audienceText(c, roles)}</td>
                                        <td className={td}><Pill tone={c.isMandatory ? "warn" : "muted"}>{c.isMandatory ? "Mandatory" : "Optional"}</Pill></td>
                                        <td className={td}><Pill tone={c.status === "Published" ? "ok" : "muted"}>{c.status}</Pill></td>
                                        <td className={td}>
                                            <div className="flex gap-2">
                                                <Link className={actionBtn} to={`${base}/${c.trainingCourseId}`}>View</Link>
                                                {canManage && c.status === "Draft" && (
                                                    <>
                                                        <button type="button" className={actionBtn} onClick={() => setForm({ course: c })}>Edit</button>
                                                        <button type="button" className={actionBtn} disabled={!!busy} onClick={() => publish(c)}>{busy === c.trainingCourseId ? "Publishing…" : "Publish"}</button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            <section>
                <h2 className="text-sm font-semibold text-ink">Coming in the next phase</h2>
                <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {PLANNED.map((name) => (
                        <div key={name} className="rounded-[12px] border border-dashed border-line p-4 text-sm text-muted">
                            <span className="block font-semibold text-ink-2">{name}</span>
                            Not available yet
                        </div>
                    ))}
                </div>
            </section>

            {form && <CourseForm course={form.course} onClose={() => setForm(null)} onSaved={(_, text) => { setForm(null); setMessage({ tone: "success", text }); refresh(); }} />}
        </div>
    );
}
