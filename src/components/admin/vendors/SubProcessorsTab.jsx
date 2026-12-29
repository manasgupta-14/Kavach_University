import { useState } from "react";
import { addSubProcessor, reviewSubProcessor } from "../../../api/vendors.js";
import { canNow } from "../../../auth/access.js";
import { field, primaryBtn } from "../../shared/ui.js";
import { actionBtn, dangerAct, okAct } from "../../shared/peopleUi.js";
import { Empty, Pill, td, th } from "../connector/bits.jsx";
import { PERM, countryName, countryOptions, labelOf, same, subProcessorBody, toneOf } from "../../../utils/vendor.js";
import { Check, Field, ModalForm, Section, Select } from "./formBits.jsx";
import { useForm } from "./useForm.js";

function AddModal({ vendor, onClose, onSaved }) {
    const { form, setForm, errors, put, bind, check } = useForm({ name: "", legalName: "", country: "IN", dataLeavesIndia: false, serviceProvided: "", dataAccessDetails: "" });
    const submit = () => {
        if (!check(form.name.trim().length < 2 ? { name: "Enter the sub-processor name." } : {})) return null;
        return addSubProcessor(vendor.id, subProcessorBody(form)).then((res) => {
            if (res.ok) onSaved(`${form.name.trim()} added. It now waits for approval.`);
            return res;
        });
    };
    const setCountry = (e) => {
        const country = e.target.value;
        setForm((f) => ({ ...f, country, dataLeavesIndia: country !== "IN" ? true : f.dataLeavesIndia }));
    };
    return (
        <ModalForm title="Add sub-processor" sub={`A company that ${vendor.name} uses to handle your data.`} submitLabel="Add sub-processor" onSubmit={submit} onClose={onClose}>
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name" required error={errors.name}><input className={field} maxLength={200} {...bind("name")} /></Field>
                <Field label="Legal name"><input className={field} maxLength={200} {...bind("legalName")} /></Field>
                <Field label="Country"><Select options={countryOptions(form.country)} value={form.country} onChange={setCountry} /></Field>
                <div className="sm:pt-8"><Check label="Data leaves India" checked={form.dataLeavesIndia} onChange={(v) => put("dataLeavesIndia", v)} /></div>
            </div>
            <Field label="Service provided"><input className={field} placeholder="e.g. Email delivery" {...bind("serviceProvided")} /></Field>
            <Field label="Data access details"><textarea rows={3} className={`${field} resize-y`} placeholder="What data can they see, and how?" {...bind("dataAccessDetails")} /></Field>
        </ModalForm>
    );
}

const VERB = { Approved: "Approve", Rejected: "Reject", Revoked: "Revoke" };

function ReviewModal({ vendor, item, decision, onClose, onSaved }) {
    const needNote = decision !== "Approved";
    const { form, errors, bind, check } = useForm({ reviewNote: "" });
    const submit = () => {
        if (!check(needNote && !form.reviewNote.trim() ? { reviewNote: "Write the reason." } : {})) return null;
        return reviewSubProcessor(vendor.id, item.id, { approvalStatus: decision, reviewNote: form.reviewNote.trim() || null }).then((res) => {
            if (res.ok) onSaved(`${item.name} is now ${decision}.`);
            return res;
        });
    };
    return (
        <ModalForm title={`${VERB[decision]} ${item.name}?`} sub={decision === "Revoked" ? "This takes back the earlier approval." : `${item.service || "Service not described"} · ${countryName(item.country)}`} submitLabel={VERB[decision]} danger={needNote} onSubmit={submit} onClose={onClose}>
            <Field label="Review note" required={needNote} error={errors.reviewNote}><textarea rows={3} className={`${field} resize-y`} {...bind("reviewNote")} /></Field>
        </ModalForm>
    );
}

export default function SubProcessorsTab({ vendor, closed, onDone }) {
    const [modal, setModal] = useState(null);
    const canReview = canNow(PERM.approve) && !closed;
    const finish = (message) => { setModal(null); onDone(message); };
    const act = (item, decision, cls) => <button type="button" className={cls} onClick={() => setModal({ item, decision })}>{VERB[decision]}</button>;

    return (
        <Section title="Sub-processors" sub="Other companies this vendor passes your data to." action={canNow(PERM.manage) && !closed && <button type="button" className={primaryBtn} onClick={() => setModal("new")}>+ Add sub-processor</button>}>
            {vendor.subProcessors.length === 0 ? <Empty title="No sub-processors recorded">Add one if this vendor shares your data with another company.</Empty> : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-sm">
                        <thead className="bg-soft"><tr><th className={`${th} pl-5`}>Name</th><th className={th}>Service</th><th className={th}>Data access</th><th className={th}>Country</th><th className={th}>Status</th>{canReview && <th className={`${th} pr-5 text-right`}>Actions</th>}</tr></thead>
                        <tbody className="divide-y divide-line">
                            {vendor.subProcessors.map((s) => (
                                <tr key={s.id} className="align-top hover:bg-soft">
                                    <td className={`${td} pl-5`}><span className="font-medium text-ink">{s.name}</span>{s.legalName && <span className="block text-xs text-muted">{s.legalName}</span>}</td>
                                    <td className={td}>{s.service || "-"}</td>
                                    <td className={`${td} max-w-[240px]`}>{s.access || "-"}</td>
                                    <td className={td}>{countryName(s.country)}{s.leavesIndia && <span className="mt-1 block"><Pill tone="warn">Cross-border</Pill></span>}</td>
                                    <td className={td}><Pill tone={toneOf(s.status)}>{labelOf(s.status)}</Pill>{s.note && <span className="mt-1 block max-w-[200px] text-xs text-muted">{s.note}</span>}</td>
                                    {canReview && (
                                        <td className={`${td} pr-5`}>
                                            <div className="flex justify-end gap-2">
                                                {same(s.status, "Approved") ? act(s, "Revoked", dangerAct) : same(s.status, "Rejected") || same(s.status, "Revoked") ? act(s, "Approved", actionBtn) : <>{act(s, "Approved", okAct)}{act(s, "Rejected", dangerAct)}</>}
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {modal === "new" && <AddModal vendor={vendor} onClose={() => setModal(null)} onSaved={finish} />}
            {modal?.item && <ReviewModal vendor={vendor} {...modal} onClose={() => setModal(null)} onSaved={finish} />}
        </Section>
    );
}
