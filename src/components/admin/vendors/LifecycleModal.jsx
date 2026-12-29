import { changeLifecycle } from "../../../api/vendors.js";
import Icon from "../../shared/Icon.jsx";
import { field } from "../../shared/ui.js";
import { LIFECYCLE, isOneOf, labelOf, readiness, same } from "../../../utils/vendor.js";
import { Field, ModalForm, Select } from "./formBits.jsx";
import { useForm } from "./useForm.js";

function Need({ met, children }) {
    return (
        <li className={`flex items-center gap-2 text-sm ${met ? "text-ok-ink" : "text-bad-ink"}`}>
            <Icon name={met ? "check" : "x"} className="h-4 w-4 shrink-0" />
            <span className="text-ink-2">{children}</span>
        </li>
    );
}

export default function LifecycleModal({ vendor, onClose, onSaved }) {
    const { form, errors, bind, check } = useForm({ targetStatus: "", remarks: "" });
    const options = LIFECYCLE.filter((o) => !same(o.value, vendor.status) && !isOneOf(o.value, "Offboarding", "Offboarded"));
    const ready = readiness(vendor);

    const submit = () => {
        if (!check(form.targetStatus ? {} : { targetStatus: "Choose the new status." })) return null;
        return changeLifecycle(vendor.id, { targetStatus: form.targetStatus, remarks: form.remarks.trim() || null }).then((res) => {
            if (res.ok) onSaved(`Status changed to ${labelOf(form.targetStatus)}.`);
            return res;
        });
    };

    return (
        <ModalForm title="Change lifecycle status" sub={`${vendor.name} is ${labelOf(vendor.status)} now. To end the relationship, use the Offboarding tab.`} submitLabel="Change status" onSubmit={submit} onClose={onClose}>
            <Field label="New status" required error={errors.targetStatus}><Select options={options} placeholder="Choose a status" {...bind("targetStatus")} /></Field>
            {form.targetStatus === "Active" && (
                <div className="rounded-xl border border-line bg-soft/60 p-4">
                    <p className="text-sm font-semibold text-ink">Needed before a vendor can go Active</p>
                    <ul className="mt-2 space-y-1.5">
                        <Need met={ready.risk}>At least one approved risk assessment</Need>
                        <Need met={ready.dpa}>At least one active contract with an executed DPA</Need>
                    </ul>
                </div>
            )}
            <Field label="Remarks"><textarea rows={3} className={`${field} resize-y`} placeholder="Why is the status changing?" {...bind("remarks")} /></Field>
        </ModalForm>
    );
}
