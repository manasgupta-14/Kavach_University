import { useState } from "react";
import { reviewRiskAssessment, submitRiskAssessment } from "../../../api/vendors.js";
import { canNow, currentUserId } from "../../../auth/access.js";
import { SeverityBadge } from "../../shared/Badge.jsx";
import { field, ghostBtn, primaryBtn } from "../../shared/ui.js";
import { Empty, Pill } from "../connector/bits.jsx";
import { CERT_TYPES, ITEM_SCORES, PERM, QUESTION_CATEGORIES, RISK_DECISIONS, assessmentBody, formatWhen, isAssessmentOpen, labelOf, newEvidence, newQuestion, toneOf, validateAssessment } from "../../../utils/vendor.js";
import { DocLink, Field, ModalForm, Section, Select } from "./formBits.jsx";
import { useForm } from "./useForm.js";

const removeBtn = "text-xs font-semibold text-bad-ink hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-focus";

function SubmitModal({ vendor, people, onClose, onSaved }) {
    const { form, setForm, errors, setErrors, bind, check } = useForm({ assessmentTitle: "", questions: [{ ...newQuestion(1), key: 1 }], evidence: [], assignedReviewerUserId: "" });
    const [seq, setSeq] = useState(2);

    const row = (listName, prefix, i) => (key) => ({
        value: form[listName][i][key],
        "aria-invalid": !!errors[`${prefix}${i}.${key}`],
        onChange: (e) => {
            const value = e.target.value;
            setForm((f) => ({ ...f, [listName]: f[listName].map((x, n) => (n === i ? { ...x, [key]: value } : x)) }));
            setErrors((er) => ({ ...er, [`${prefix}${i}.${key}`]: undefined }));
        },
    });
    const add = (listName, item) => {
        setForm((f) => ({ ...f, [listName]: [...f[listName], { ...item, key: seq }] }));
        setErrors((er) => ({ ...er, [listName]: undefined }));
        setSeq(seq + 1);
    };
    const remove = (listName, i) => {
        setForm((f) => ({ ...f, [listName]: f[listName].filter((_, n) => n !== i) }));
        setErrors({});
    };

    const submit = () => {
        if (!check(validateAssessment(form))) return null;
        return submitRiskAssessment(vendor.id, assessmentBody(form)).then((res) => {
            if (res.ok) onSaved("Risk assessment submitted. Someone else with approval rights must review it.");
            return res;
        });
    };

    return (
        <ModalForm title="Submit risk assessment" sub="The risk score (0 to 100) and level are worked out by the server from your answers." submitLabel="Submit assessment" busyLabel="Submitting..." onSubmit={submit} onClose={onClose}>
            <Field label="Assessment title" required error={errors.assessmentTitle}><input className={field} maxLength={200} placeholder="e.g. Annual security review 2026" {...bind("assessmentTitle")} /></Field>

            <div className="space-y-3">
                <h3 className="text-sm font-semibold text-ink">Questionnaire ({form.questions.length})</h3>
                {form.questions.map((q, i) => {
                    const b = row("questions", "q", i);
                    const err = (k) => errors[`q${i}.${k}`];
                    return (
                        <fieldset key={q.key} className="space-y-3 rounded-xl border border-line bg-soft/60 p-4">
                            <legend className="sr-only">Question {i + 1}</legend>
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold uppercase tracking-wider text-muted">Question {i + 1}</span>
                                {form.questions.length > 1 && <button type="button" className={removeBtn} onClick={() => remove("questions", i)}>Remove</button>}
                            </div>
                            <div className="grid gap-3 sm:grid-cols-[110px_1fr]">
                                <Field label="Code" required error={err("questionCode")}><input className={field} maxLength={50} {...b("questionCode")} /></Field>
                                <Field label="Question" required error={err("questionText")}><input className={field} placeholder="e.g. Is data encrypted at rest?" {...b("questionText")} /></Field>
                            </div>
                            <Field label="Answer" required error={err("answer")}><textarea rows={2} className={`${field} resize-y`} {...b("answer")} /></Field>
                            <div className="grid gap-3 sm:grid-cols-3">
                                <Field label="Category"><Select options={QUESTION_CATEGORIES} {...b("category")} /></Field>
                                <Field label="Weight (1-100)" required error={err("weight")}><input type="number" min={1} max={100} className={field} {...b("weight")} /></Field>
                                <Field label="Risk"><Select options={ITEM_SCORES} {...b("itemRiskScore")} /></Field>
                            </div>
                            <Field label="Notes"><input className={field} {...b("notes")} /></Field>
                        </fieldset>
                    );
                })}
                {errors.questions && <p className="text-xs text-bad-ink">{errors.questions}</p>}
                <button type="button" className={ghostBtn} onClick={() => add("questions", newQuestion(seq))}>+ Add question</button>
            </div>

            <div className="space-y-3">
                <h3 className="text-sm font-semibold text-ink">Supporting evidence ({form.evidence.length})</h3>
                {form.evidence.map((d, i) => {
                    const b = row("evidence", "d", i);
                    const err = (k) => errors[`d${i}.${k}`];
                    return (
                        <fieldset key={d.key} className="space-y-3 rounded-xl border border-line bg-soft/60 p-4">
                            <legend className="sr-only">Evidence {i + 1}</legend>
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold uppercase tracking-wider text-muted">Evidence {i + 1}</span>
                                <button type="button" className={removeBtn} onClick={() => remove("evidence", i)}>Remove</button>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <Field label="Title" required error={err("title")}><input className={field} {...b("title")} /></Field>
                                <Field label="Type"><Select options={CERT_TYPES} {...b("certificateType")} /></Field>
                            </div>
                            <Field label="Document link" required error={err("documentUrl")}><input type="url" className={field} placeholder="https://" {...b("documentUrl")} /></Field>
                        </fieldset>
                    );
                })}
                <button type="button" className={ghostBtn} onClick={() => add("evidence", newEvidence())}>+ Add evidence</button>
            </div>

            <Field label="Reviewer (optional)" hint={people.hint || "You cannot review your own assessment, so you are not in this list."}><Select options={people.optionsFor("", currentUserId())} placeholder="Not assigned" {...bind("assignedReviewerUserId")} /></Field>
        </ModalForm>
    );
}

function ReviewModal({ vendor, item, onClose, onSaved }) {
    const { form, errors, bind, check } = useForm({ decision: "", reviewerComments: "" });
    const submit = () => {
        const found = {};
        if (!form.decision) found.decision = "Choose a decision.";
        else if (form.decision !== "Approved" && !form.reviewerComments.trim()) found.reviewerComments = "Say what is wrong or needs to change.";
        if (!check(found)) return null;
        return reviewRiskAssessment(vendor.id, item.id, { decision: form.decision, reviewerComments: form.reviewerComments.trim() || null }).then((res) => {
            if (res.ok) onSaved(`Risk assessment marked ${labelOf(form.decision)}.`);
            return res;
        });
    };
    return (
        <ModalForm title="Review risk assessment" sub={`${item.title}${item.riskScore === null ? "" : ` · Score ${item.riskScore} of 100`}`} submitLabel="Save decision" onSubmit={submit} onClose={onClose}>
            <Field label="Decision" required error={errors.decision}><Select options={RISK_DECISIONS} placeholder="Choose a decision" {...bind("decision")} /></Field>
            <Field label="Comments" required={!!form.decision && form.decision !== "Approved"} error={errors.reviewerComments}><textarea rows={4} className={`${field} resize-y`} {...bind("reviewerComments")} /></Field>
        </ModalForm>
    );
}

export default function RiskTab({ vendor, people, closed, onDone }) {
    const [modal, setModal] = useState(null);
    const [open, setOpen] = useState("");
    const me = currentUserId();
    const canReview = canNow(PERM.approve);
    const finish = (message) => { setModal(null); onDone(message); };

    return (
        <Section title="Risk assessments" sub="Questionnaire, evidence and the reviewer's decision." action={canNow(PERM.manage) && !closed && <button type="button" className={primaryBtn} onClick={() => setModal("new")}>+ Submit assessment</button>}>
            {vendor.riskAssessments.length === 0 && <Empty title="No risk assessment yet">One approved assessment is needed before this vendor can go Active.</Empty>}
            <ul className="divide-y divide-line">
                {vendor.riskAssessments.map((a) => {
                    const mine = !!me && a.submittedById.toLowerCase() === me;
                    const shown = open === a.id;
                    const reviewer = a.reviewer || people.nameOf(a.reviewerId);
                    return (
                        <li key={a.id} className="space-y-3 px-5 py-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">{a.title} <Pill tone={toneOf(a.status)}>{labelOf(a.status)}</Pill></p>
                                    <p className="mt-1 text-xs text-muted">Submitted {formatWhen(a.submittedAt)}{a.submittedBy || people.nameOf(a.submittedById) ? ` by ${a.submittedBy || people.nameOf(a.submittedById)}` : ""}{reviewer ? ` · Reviewer: ${reviewer}` : ""}{a.reviewedAt ? ` · Reviewed ${formatWhen(a.reviewedAt)}` : ""}</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2.5">
                                    {a.riskScore !== null && <span className="text-sm font-semibold text-ink">{a.riskScore}<span className="font-normal text-muted">/100</span></span>}
                                    {a.riskLevel && <SeverityBadge severity={a.riskLevel} />}
                                    <button type="button" className={`${ghostBtn} px-3 py-1.5`} aria-expanded={shown} onClick={() => setOpen(shown ? "" : a.id)}>{shown ? "Hide answers" : "View answers"}</button>
                                    {canReview && !closed && isAssessmentOpen(a) && <button type="button" className={`${primaryBtn} px-3 py-1.5`} disabled={mine} onClick={() => setModal(a)}>Review</button>}
                                </div>
                            </div>
                            {canReview && mine && isAssessmentOpen(a) && <p className="text-xs text-warn-ink">You submitted this assessment, so someone else must review it.</p>}
                            {a.comments && <p className="whitespace-pre-wrap break-words rounded-xl bg-soft p-3 text-sm text-ink-2 ring-1 ring-line"><span className="font-semibold">Reviewer: </span>{a.comments}</p>}
                            {shown && (
                                <div className="space-y-3">
                                    {a.questions.length > 0 ? (
                                        <div className="overflow-x-auto rounded-xl border border-line">
                                            <table className="w-full min-w-[680px] text-left text-sm">
                                                <thead className="bg-soft text-xs uppercase tracking-wider text-muted"><tr><th className="px-4 py-2.5">Question</th><th className="px-3 py-2.5">Answer</th><th className="px-3 py-2.5">Category</th><th className="px-3 py-2.5">Weight</th><th className="px-3 py-2.5">Risk</th></tr></thead>
                                                <tbody className="divide-y divide-line">
                                                    {a.questions.map((q, i) => (
                                                        <tr key={`${q.code}-${i}`} className="align-top">
                                                            <td className="max-w-[260px] px-4 py-2.5 text-ink"><span className="mr-1.5 font-mono text-xs text-muted">{q.code}</span>{q.text}</td>
                                                            <td className="max-w-[260px] px-3 py-2.5 text-ink-2">{q.answer || "-"}{q.notes && <span className="block text-xs text-muted">{q.notes}</span>}</td>
                                                            <td className="px-3 py-2.5 text-ink-2">{labelOf(q.category)}</td>
                                                            <td className="px-3 py-2.5 text-ink-2">{q.weight ?? "-"}</td>
                                                            <td className="px-3 py-2.5">{q.score === null ? "-" : <Pill tone={q.score >= 100 ? "bad" : q.score > 0 ? "warn" : "ok"}>{q.score >= 100 ? "High risk" : q.score > 0 ? "Partial" : "Compliant"}</Pill>}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : <p className="text-sm text-ink-3">The server did not send the questionnaire answers for this assessment.</p>}
                                    {a.evidence.length > 0 && <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">{a.evidence.map((d, i) => <li key={i}><DocLink url={d.url}>{d.title}</DocLink> <span className="text-xs text-muted">{labelOf(d.type)}</span></li>)}</ul>}
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
            {modal === "new" && <SubmitModal vendor={vendor} people={people} onClose={() => setModal(null)} onSaved={finish} />}
            {modal && modal !== "new" && <ReviewModal vendor={vendor} item={modal} onClose={() => setModal(null)} onSaved={finish} />}
        </Section>
    );
}
