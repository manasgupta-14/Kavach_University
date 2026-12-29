import { useState } from "react";
import { completeReview, scheduleReview } from "../../../api/vendors.js";
import { canNow } from "../../../auth/access.js";
import Alert from "../../shared/Alert.jsx";
import { field, ghostBtn, primaryBtn } from "../../shared/ui.js";
import { Empty, Pill, td, th } from "../connector/bits.jsx";
import { PERM, REVIEW_OUTCOMES, REVIEW_TYPES, dayToUtc, formatUtcDay, formatWhen, isPastDay, labelOf, today, toneOf } from "../../../utils/vendor.js";
import { Field, ModalForm, Section, Select, TagInput } from "./formBits.jsx";
import { useForm } from "./useForm.js";

function ScheduleModal({ vendor, people, onClose, onSaved }) {
    const { form, errors, bind, check } = useForm({ reviewType: "Annual", scheduledDay: "", reviewerUserId: "" });
    const submit = () => {
        const bad = !form.scheduledDay ? "Choose the review date." : form.scheduledDay < today() ? "Choose today or a later date." : "";
        if (!check(bad ? { scheduledDay: bad } : {})) return null;
        return scheduleReview(vendor.id, { reviewType: form.reviewType, scheduledDateUtc: dayToUtc(form.scheduledDay), reviewerUserId: form.reviewerUserId || null }).then((res) => {
            if (res.ok) onSaved("Review scheduled.");
            return res;
        });
    };
    return (
        <ModalForm title="Schedule review" submitLabel="Schedule" onSubmit={submit} onClose={onClose}>
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Review type"><Select options={REVIEW_TYPES} {...bind("reviewType")} /></Field>
                <Field label="Date" required error={errors.scheduledDay}><input type="date" min={today()} className={field} {...bind("scheduledDay")} /></Field>
            </div>
            <Field label="Reviewer" hint={people.hint}><Select options={people.optionsFor("")} placeholder="Not assigned" {...bind("reviewerUserId")} /></Field>
        </ModalForm>
    );
}

function CompleteModal({ vendor, item, onClose, onSaved }) {
    const { form, errors, put, bind, check } = useForm({ outcome: "", trackedIssues: [], summaryNotes: "", nextDay: "" });
    const submit = () => {
        const found = {};
        if (!form.outcome) found.outcome = "Choose the outcome.";
        if (form.nextDay && form.nextDay < today()) found.nextDay = "Choose today or a later date.";
        if (!check(found)) return null;
        return completeReview(vendor.id, item.id, { outcome: form.outcome, trackedIssues: form.trackedIssues, summaryNotes: form.summaryNotes.trim() || null, nextScheduledReviewDateUtc: dayToUtc(form.nextDay) }).then((res) => {
            if (res.ok) onSaved(form.outcome === "Fail" ? "Review completed as Fail. The vendor is suspended automatically." : "Review completed.");
            return res;
        });
    };
    return (
        <ModalForm title="Complete review" sub={`${labelOf(item.type)} review, scheduled for ${formatUtcDay(item.scheduled)}`} submitLabel="Complete review" danger={form.outcome === "Fail"} onSubmit={submit} onClose={onClose}>
            <Field label="Outcome" required error={errors.outcome}><Select options={REVIEW_OUTCOMES} placeholder="Choose the outcome" {...bind("outcome")} /></Field>
            {form.outcome === "Fail" && <Alert tone="warning">Fail moves this vendor to Suspended automatically.</Alert>}
            <TagInput label="Issues to track" value={form.trackedIssues} onChange={(v) => put("trackedIssues", v)} placeholder="e.g. Access logs kept for 30 days only" hint="Press Enter after each issue." />
            <Field label="Summary notes"><textarea rows={3} className={`${field} resize-y`} {...bind("summaryNotes")} /></Field>
            <Field label="Next review date" error={errors.nextDay}><input type="date" min={today()} className={field} {...bind("nextDay")} /></Field>
        </ModalForm>
    );
}

export default function ReviewsTab({ vendor, people, closed, onDone }) {
    const [modal, setModal] = useState(null);
    const canComplete = canNow(PERM.approve) && !closed;
    const finish = (message) => { setModal(null); onDone(message); };
    const badge = (r) => {
        if (r.done) return <Pill tone={toneOf(r.outcome || "Completed")}>{labelOf(r.outcome || "Completed")}</Pill>;
        if (r.cancelled) return <Pill>Cancelled</Pill>;
        return isPastDay(r.scheduled) ? <Pill tone="bad">Overdue</Pill> : <Pill tone="info">Scheduled</Pill>;
    };
    return (
        <Section title="Periodic reviews" sub="Regular checks after the vendor is onboarded." action={canNow(PERM.manage) && !closed && <button type="button" className={primaryBtn} onClick={() => setModal("new")}>+ Schedule review</button>}>
            {vendor.reviews.length === 0 ? <Empty title="No reviews scheduled">Schedule the first one so this vendor is checked on time.</Empty> : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-sm">
                        <thead className="bg-soft"><tr><th className={`${th} pl-5`}>Type</th><th className={th}>Scheduled</th><th className={th}>Reviewer</th><th className={th}>Result</th><th className={th}>Issues and notes</th><th className={`${th} pr-5 text-right`}>Actions</th></tr></thead>
                        <tbody className="divide-y divide-line">
                            {vendor.reviews.map((r) => (
                                <tr key={r.id} className="align-top hover:bg-soft">
                                    <td className={`${td} pl-5 font-medium`}>{labelOf(r.type)}</td>
                                    <td className={`${td} whitespace-nowrap`}>{formatUtcDay(r.scheduled)}</td>
                                    <td className={td}>{r.reviewer || people.nameOf(r.reviewerId) || (r.reviewerId ? "Assigned" : "Not assigned")}</td>
                                    <td className={td}>{badge(r)}{r.completedAt && <span className="mt-1 block text-xs text-muted">{formatWhen(r.completedAt)}</span>}</td>
                                    <td className={`${td} max-w-[300px]`}>{r.issues.length > 0 && <ul className="list-disc space-y-0.5 pl-4">{r.issues.map((x, i) => <li key={i}>{x}</li>)}</ul>}{r.notes && <p className="mt-1 whitespace-pre-wrap text-xs text-muted">{r.notes}</p>}{!r.issues.length && !r.notes && "-"}</td>
                                    <td className={`${td} pr-5 text-right`}>{canComplete && !r.done && !r.cancelled ? <button type="button" className={`${ghostBtn} px-3 py-1.5`} onClick={() => setModal(r)}>Complete</button> : <span className="text-faint">-</span>}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {modal === "new" && <ScheduleModal vendor={vendor} people={people} onClose={() => setModal(null)} onSaved={finish} />}
            {modal && modal !== "new" && <CompleteModal vendor={vendor} item={modal} onClose={() => setModal(null)} onSaved={finish} />}
        </Section>
    );
}
