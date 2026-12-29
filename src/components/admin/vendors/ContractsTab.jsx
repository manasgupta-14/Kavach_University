import { useState } from "react";
import { addContract } from "../../../api/vendors.js";
import { canNow } from "../../../auth/access.js";
import { field, primaryBtn } from "../../shared/ui.js";
import { Empty, Pill, td, th } from "../connector/bits.jsx";
import { CONTRACT_TYPES, PERM, contractBody, contractState, formatUtcDay, validateContract } from "../../../utils/vendor.js";
import { Check, DocLink, Field, ModalForm, Section, Select, TagInput } from "./formBits.jsx";
import { useForm } from "./useForm.js";

const EMPTY = { contractNumber: "", title: "", contractType: "DPA", hasDpaExecuted: false, effectiveDay: "", expiryDay: "", autoRenew: false, renewalNoticeDays: "30", obligations: [], documentReferenceUrl: "" };

function AddModal({ vendor, onClose, onSaved }) {
    const { form, errors, put, bind, check } = useForm(EMPTY);
    const submit = () => {
        if (!check(validateContract(form))) return null;
        return addContract(vendor.id, contractBody(form)).then((res) => {
            if (res.ok) onSaved(`Contract ${form.contractNumber.trim()} added.`);
            return res;
        });
    };
    return (
        <ModalForm title="Add contract" sub="An active contract with an executed DPA is needed before the vendor can go Active." submitLabel="Add contract" onSubmit={submit} onClose={onClose}>
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Contract number" required error={errors.contractNumber}><input className={field} maxLength={100} {...bind("contractNumber")} /></Field>
                <Field label="Type"><Select options={CONTRACT_TYPES} {...bind("contractType")} /></Field>
            </div>
            <Field label="Title" required error={errors.title}><input className={field} maxLength={200} {...bind("title")} /></Field>
            <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Effective date" required error={errors.effectiveDay}><input type="date" className={field} {...bind("effectiveDay")} /></Field>
                <Field label="Expiry date" required error={errors.expiryDay}><input type="date" className={field} min={form.effectiveDay || undefined} {...bind("expiryDay")} /></Field>
                <Field label="Renewal notice (days)" error={errors.renewalNoticeDays}><input type="number" min={0} max={365} className={field} {...bind("renewalNoticeDays")} /></Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <Check label="DPA is executed (signed)" checked={form.hasDpaExecuted} onChange={(v) => put("hasDpaExecuted", v)} />
                <Check label="Renews automatically" checked={form.autoRenew} onChange={(v) => put("autoRenew", v)} />
            </div>
            <TagInput label="Obligations" value={form.obligations} onChange={(v) => put("obligations", v)} placeholder="e.g. Report a breach within 24 hours" hint="Press Enter after each obligation." />
            <Field label="Document link" error={errors.documentReferenceUrl}><input type="url" className={field} placeholder="https://" {...bind("documentReferenceUrl")} /></Field>
        </ModalForm>
    );
}

export default function ContractsTab({ vendor, closed, onDone }) {
    const [adding, setAdding] = useState(false);
    return (
        <Section title="Contracts and DPA" sub="Agreements with this vendor and when they run out." action={canNow(PERM.manage) && !closed && <button type="button" className={primaryBtn} onClick={() => setAdding(true)}>+ Add contract</button>}>
            {vendor.contracts.length === 0 ? <Empty title="No contracts yet">Add the signed data processing agreement (DPA) first.</Empty> : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[980px] text-left text-sm">
                        <thead className="bg-soft"><tr><th className={`${th} pl-5`}>Contract</th><th className={th}>Type</th><th className={th}>DPA</th><th className={th}>Effective</th><th className={th}>Expiry</th><th className={th}>Auto-renew</th><th className={th}>Obligations</th><th className={`${th} pr-5`}>Document</th></tr></thead>
                        <tbody className="divide-y divide-line">
                            {vendor.contracts.map((c) => {
                                const state = contractState(c);
                                return (
                                    <tr key={c.id} className="align-top hover:bg-soft">
                                        <td className={`${td} pl-5`}><span className="font-medium text-ink">{c.title || "-"}</span><span className="block font-mono text-xs text-muted">{c.number}</span></td>
                                        <td className={`${td} whitespace-nowrap`}>{c.type.replace(/_/g, " ") || "-"}</td>
                                        <td className={td}><Pill tone={c.dpa ? "ok" : "muted"}>{c.dpa ? "Executed" : "Not executed"}</Pill></td>
                                        <td className={`${td} whitespace-nowrap`}>{formatUtcDay(c.effective)}</td>
                                        <td className={`${td} whitespace-nowrap`}>{formatUtcDay(c.expiry)}<span className="mt-1 block"><Pill tone={state.tone}>{state.label}</Pill></span></td>
                                        <td className={td}>{c.autoRenew ? "Yes" : "No"}{c.noticeDays !== null && <span className="block whitespace-nowrap text-xs text-muted">{c.noticeDays} days&rsquo; notice</span>}</td>
                                        <td className={`${td} max-w-[260px]`}>{c.obligations.length ? <ul className="list-disc space-y-0.5 pl-4">{c.obligations.map((o, i) => <li key={i}>{o}</li>)}</ul> : "-"}</td>
                                        <td className={`${td} whitespace-nowrap pr-5`}><DocLink url={c.url}>Open</DocLink></td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
            {adding && <AddModal vendor={vendor} onClose={() => setAdding(false)} onSaved={(m) => { setAdding(false); onDone(m); }} />}
        </Section>
    );
}
