import { useState } from "react";
import { completeOffboarding, initiateOffboarding } from "../../../api/vendors.js";
import { canNow } from "../../../auth/access.js";
import Alert from "../../shared/Alert.jsx";
import { dangerBtn, field, primaryBtn } from "../../shared/ui.js";
import { Empty, Pill } from "../connector/bits.jsx";
import { textError } from "../../../utils/validate.js";
import { DISPOSITIONS, PERM, closureBody, formatWhen, labelOf, same, validateClosure } from "../../../utils/vendor.js";
import { Check, DocLink, Field, ModalForm, Section, Select } from "./formBits.jsx";
import { useForm } from "./useForm.js";

function StartModal({ vendor, onClose, onSaved }) {
    const { form, errors, bind, check } = useForm({ reason: "", dataDispositionAction: "" });
    const submit = () => {
        const found = {};
        const reason = textError(form.reason, "reason");
        if (reason) found.reason = reason;
        if (!form.dataDispositionAction) found.dataDispositionAction = "Choose what happens to the data.";
        if (!check(found)) return null;
        return initiateOffboarding(vendor.id, { reason: form.reason.trim(), dataDispositionAction: form.dataDispositionAction }).then((res) => {
            if (res.ok) onSaved("Offboarding started. Close it once access is removed and the data is dealt with.");
            return res;
        });
    };
    return (
        <ModalForm title={`Start offboarding ${vendor.name}?`} sub="Step 1 of 2. The vendor is fully closed only after step 2." submitLabel="Start offboarding" danger onSubmit={submit} onClose={onClose}>
            <Field label="Reason" required error={errors.reason}><textarea rows={3} className={`${field} resize-y`} {...bind("reason")} /></Field>
            <Field label="What happens to the data" required error={errors.dataDispositionAction}><Select options={DISPOSITIONS} placeholder="Choose one" {...bind("dataDispositionAction")} /></Field>
        </ModalForm>
    );
}

function CloseModal({ vendor, item, onClose, onSaved }) {
    const { form, errors, put, bind, check } = useForm({ apiKeysAndWebhooksRevoked: false, systemAccessClosed: false, deletionEvidenceUrl: "", deletionCertificateSha256: "", closureNotes: "" });
    const submit = () => {
        if (!check(validateClosure(form, item.disposition))) return null;
        return completeOffboarding(vendor.id, item.id, closureBody(form)).then((res) => {
            if (res.ok) onSaved(`${vendor.name} is offboarded.`);
            return res;
        });
    };
    return (
        <ModalForm title="Verify and close offboarding" sub={`Step 2 of 2. Data: ${labelOf(item.disposition)}.`} submitLabel="Close offboarding" danger onSubmit={submit} onClose={onClose}>
            <Alert tone="warning">Closing marks the vendor Offboarded, turns its webhook off and terminates its active contracts.</Alert>
            <Check label="API keys and webhooks are revoked" checked={form.apiKeysAndWebhooksRevoked} error={errors.apiKeysAndWebhooksRevoked} onChange={(v) => put("apiKeysAndWebhooksRevoked", v)} />
            <Check label="System access is closed" checked={form.systemAccessClosed} error={errors.systemAccessClosed} onChange={(v) => put("systemAccessClosed", v)} />
            <Field label="Certificate of destruction link" required={!same(item.disposition, "NotApplicable")} error={errors.deletionEvidenceUrl}><input type="url" className={field} placeholder="https://" {...bind("deletionEvidenceUrl")} /></Field>
            <Field label="Certificate SHA-256 (optional)" error={errors.deletionCertificateSha256} hint="Leave it empty and the server works it out."><input className={`${field} font-mono`} maxLength={64} {...bind("deletionCertificateSha256")} /></Field>
            <Field label="Closure notes"><textarea rows={3} className={`${field} resize-y`} {...bind("closureNotes")} /></Field>
        </ModalForm>
    );
}

export default function OffboardingTab({ vendor, closed, onDone }) {
    const [modal, setModal] = useState(null);
    const can = canNow(PERM.offboard) && !closed;
    const hasOpen = vendor.offboardings.some((o) => !o.done && !o.cancelled);
    const finish = (message) => { setModal(null); onDone(message); };
    return (
        <Section title="Offboarding" sub="End the relationship and keep proof of what happened to the data." action={can && !hasOpen && <button type="button" className={dangerBtn} onClick={() => setModal("new")}>Start offboarding</button>}>
            {vendor.offboardings.length === 0 && <Empty title="Offboarding has not started" />}
            <ul className="divide-y divide-line">
                {vendor.offboardings.map((o) => (
                    <li key={o.id} className="space-y-3 px-5 py-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                                <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">Started {formatWhen(o.startedAt)} <Pill tone={o.done ? "ok" : o.cancelled ? "muted" : "warn"}>{o.done ? "Closed" : o.cancelled ? "Cancelled" : "In progress"}</Pill></p>
                                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-ink-2">{o.reason || "-"}</p>
                            </div>
                            {can && !o.done && !o.cancelled && <button type="button" className={primaryBtn} onClick={() => setModal(o)}>Verify and close</button>}
                        </div>
                        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                            <div><dt className="text-xs text-muted">Data</dt><dd className="text-ink-2">{labelOf(o.disposition)}</dd></div>
                            {o.done && (
                                <>
                                    <div><dt className="text-xs text-muted">Closed</dt><dd className="text-ink-2">{formatWhen(o.completedAt)}</dd></div>
                                    <div><dt className="text-xs text-muted">API keys and webhooks revoked</dt><dd className="text-ink-2">{o.keysRevoked ? "Yes" : "No"}</dd></div>
                                    <div><dt className="text-xs text-muted">System access closed</dt><dd className="text-ink-2">{o.accessClosed ? "Yes" : "No"}</dd></div>
                                    <div><dt className="text-xs text-muted">Certificate</dt><dd><DocLink url={o.evidenceUrl}>Open certificate</DocLink></dd></div>
                                    <div className="min-w-0"><dt className="text-xs text-muted">SHA-256</dt><dd className="break-all font-mono text-xs text-ink-2">{o.sha || "-"}</dd></div>
                                    {o.notes && <div className="sm:col-span-2"><dt className="text-xs text-muted">Closure notes</dt><dd className="whitespace-pre-wrap text-ink-2">{o.notes}</dd></div>}
                                </>
                            )}
                        </dl>
                    </li>
                ))}
            </ul>
            {modal === "new" && <StartModal vendor={vendor} onClose={() => setModal(null)} onSaved={finish} />}
            {modal && modal !== "new" && <CloseModal vendor={vendor} item={modal} onClose={() => setModal(null)} onSaved={finish} />}
        </Section>
    );
}
