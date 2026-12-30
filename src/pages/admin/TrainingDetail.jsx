import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getRoleOptions } from "../../api/roles.js";
import { getCourse } from "../../api/training.js";
import { canNow } from "../../auth/access.js";
import { Pill, Shimmer } from "../../components/admin/connector/bits.jsx";
import CourseForm from "../../components/admin/training/CourseForm.jsx";
import { audienceText, confirmPublish, day } from "../../components/admin/training/shared.js";
import Alert from "../../components/shared/Alert.jsx";
import { ghostBtn, pageSub, pageTitle, panel, primaryBtn } from "../../components/shared/ui.js";
import { safeUrl } from "../../utils/vendor.js";

export default function TrainingDetail() {
    const { courseId } = useParams();
    const base = useLocation().pathname.startsWith("/dpo") ? "/dpo/training" : "/dashboard/training";
    const [state, setState] = useState({ id: "", course: null, error: "" });
    const [roles, setRoles] = useState([]);
    const [editing, setEditing] = useState(false);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        let on = true;
        getCourse(courseId).then((r) => on && setState({ id: courseId, course: r.ok ? r.data : null, error: r.ok ? "" : r.error }));
        getRoleOptions().then((r) => on && r.ok && setRoles(r.data));
        return () => { on = false; };
    }, [courseId]);

    if (state.id !== courseId) return <Shimmer />;
    const c = state.course;
    const back = <Link className="text-sm font-semibold text-brand-ink hover:underline" to={base}>Back to all courses</Link>;
    if (!c) return <div className="space-y-4">{back}<Alert>{state.error}</Alert></div>;

    const draft = c.status === "Draft" && canNow("Training.Manage");
    const link = c.contentUrl && safeUrl(c.contentUrl);

    const publish = async () => {
        setMessage(null);
        setBusy(true);
        const r = await confirmPublish(c);
        setBusy(false);
        if (!r) return;
        if (r.ok) setState((s) => ({ ...s, course: r.data }));
        setMessage(r.ok ? { tone: "success", text: "Course published." } : { tone: "error", text: r.error });
    };

    const facts = [
        ["Version", c.version],
        ["Target audience", audienceText(c, roles)],
        ["Type", c.isMandatory ? "Mandatory" : "Optional"],
        ["Due in", `${c.defaultDueDays} days`],
        ["Created", day(c.createdAtUtc)],
        ["Last updated", day(c.updatedAtUtc)],
        ["Published", day(c.publishedAtUtc)],
    ];

    return (
        <div className="space-y-5">
            {back}
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className={pageTitle}>{c.title}</h1>
                    <p className={pageSub}>{c.topic}</p>
                </div>
                <div className="flex items-center gap-2">
                    <Pill tone={c.status === "Published" ? "ok" : "muted"}>{c.status}</Pill>
                    {draft && (
                        <>
                            <button type="button" className={ghostBtn} onClick={() => setEditing(true)}>Edit</button>
                            <button type="button" className={primaryBtn} disabled={busy} onClick={publish}>{busy ? "Publishing…" : "Publish"}</button>
                        </>
                    )}
                </div>
            </div>
            {message && <Alert tone={message.tone}>{message.text}</Alert>}
            <dl className={`${panel} grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4`}>
                {facts.map(([k, v]) => (
                    <div key={k}>
                        <dt className="text-xs text-muted">{k}</dt>
                        <dd className="mt-1 text-sm font-semibold text-ink">{v}</dd>
                    </div>
                ))}
            </dl>
            <section className={`${panel} space-y-4 p-5`}>
                {c.description && <p className="text-sm text-ink-3">{c.description}</p>}
                <h2 className="text-base font-semibold text-ink">Course content</h2>
                <p className="max-w-3xl whitespace-pre-wrap break-words text-sm leading-6 text-ink-2">{c.contentBody || "No written content."}</p>
                {link && <a className={ghostBtn} href={link} target="_blank" rel="noopener noreferrer">Open course material</a>}
            </section>
            {editing && <CourseForm course={c} onClose={() => setEditing(false)} onSaved={(data, text) => { setEditing(false); setState((s) => ({ ...s, course: data })); setMessage({ tone: "success", text }); }} />}
        </div>
    );
}
