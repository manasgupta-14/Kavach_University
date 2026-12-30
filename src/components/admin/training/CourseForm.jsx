import { useEffect, useState } from "react";
import { getOrgHierarchy } from "../../../api/orgUnit.js";
import { getRoleOptions } from "../../../api/roles.js";
import { createCourse, updateCourse } from "../../../api/training.js";
import { flatten } from "../../../utils/orgUnit.js";
import Alert from "../../shared/Alert.jsx";
import Modal from "../../shared/Modal.jsx";
import { field, ghostBtn, panel, primaryBtn } from "../../shared/ui.js";
import { Check, Field, Select } from "../vendors/formBits.jsx";

const BLANK = { title: "", topic: "", description: "", contentBody: "", contentUrl: "", version: "1.0", targetAudience: "AllEmployees", targetRoleId: "", targetDepartment: "", isMandatory: true, defaultDueDays: 30 };
const AUDIENCES = [{ value: "AllEmployees", label: "All Employees" }, { value: "Role", label: "Specific Role" }, { value: "Department", label: "Specific Department" }];

function validate(f) {
    const e = {};
    if (f.title.trim().length < 3) e.title = "Enter at least 3 characters.";
    if (f.topic.trim().length < 2) e.topic = "Enter at least 2 characters.";
    if (!f.version.trim()) e.version = "Version is required.";
    if (f.contentUrl.trim() && !/^https?:\/\/\S+$/i.test(f.contentUrl.trim())) e.contentUrl = "Start the link with http:// or https://";
    if (f.targetAudience === "Role" && !f.targetRoleId) e.targetRoleId = "Select a role.";
    if (f.targetAudience === "Department" && !f.targetDepartment.trim()) e.targetDepartment = "Select a department.";
    const days = Number(f.defaultDueDays);
    if (!Number.isInteger(days) || days < 1 || days > 365) e.defaultDueDays = "Use a whole number from 1 to 365.";
    return e;
}

export default function CourseForm({ course, onClose, onSaved }) {
    const [f, setF] = useState(() => Object.fromEntries(Object.entries(BLANK).map(([k, v]) => [k, course?.[k] ?? v])));
    const [errors, setErrors] = useState({});
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [roles, setRoles] = useState({ list: [], error: "" });
    const [depts, setDepts] = useState(null);

    useEffect(() => {
        getRoleOptions().then((r) => setRoles(r.ok ? { list: r.data, error: "" } : { list: [], error: r.error }));
        getOrgHierarchy().then((r) => setDepts(r.ok ? [...new Set(flatten(r.data).filter((u) => u.kind === "Division" && u.active).map((u) => u.name))] : []));
    }, []);

    const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
    const input = (k, label, props = {}, extra = {}) => (
        <Field label={label} error={errors[k]} {...extra}>
            <input className={field} value={f[k]} onChange={set(k)} {...props} />
        </Field>
    );
    const area = (k, label, rows, max) => (
        <Field label={label} className="sm:col-span-2">
            <textarea className={field} rows={rows} maxLength={max} value={f[k]} onChange={set(k)} />
        </Field>
    );
    const deptOptions = [...new Set([...(depts || []), ...(f.targetDepartment && depts?.length ? [f.targetDepartment] : [])])].map((d) => ({ value: d, label: d }));

    const save = async (e) => {
        e.preventDefault();
        const found = validate(f);
        setErrors(found);
        if (Object.keys(found).length) return;
        setBusy(true);
        setError("");
        const body = {
            ...f,
            title: f.title.trim(),
            topic: f.topic.trim(),
            version: f.version.trim(),
            contentUrl: f.contentUrl.trim() || null,
            targetRoleId: f.targetAudience === "Role" ? f.targetRoleId : null,
            targetDepartment: f.targetAudience === "Department" ? f.targetDepartment.trim() : null,
            defaultDueDays: Number(f.defaultDueDays),
        };
        const r = course ? await updateCourse(course.trainingCourseId, body) : await createCourse(body);
        setBusy(false);
        if (r.ok) onSaved(r.data, course ? "Course updated." : "Course saved as draft.");
        else setError(r.error);
    };

    return (
        <Modal title={course ? "Edit course" : "New training course"} onClose={onClose}>
            <form onSubmit={save} noValidate className={`${panel} grid gap-4 p-6 sm:grid-cols-2`}>
                <h2 className="pr-8 text-lg font-bold text-ink sm:col-span-2">{course ? "Edit course" : "New training course"}</h2>
                {input("title", "Course title", { maxLength: 200 }, { required: true, className: "sm:col-span-2" })}
                {input("topic", "Topic", { maxLength: 100 }, { required: true })}
                {input("version", "Version", { maxLength: 30 }, { required: true })}
                {area("description", "Description", 2, 1000)}
                {area("contentBody", "Training content", 6)}
                {input("contentUrl", "Content URL", { maxLength: 500, type: "url" }, { className: "sm:col-span-2", hint: "Publishing needs training content or a URL." })}
                <Field label="Target audience" required>
                    <Select options={AUDIENCES} value={f.targetAudience} onChange={set("targetAudience")} />
                </Field>
                {input("defaultDueDays", "Default due days", { type: "number", min: 1, max: 365 }, { required: true })}
                {f.targetAudience === "Role" && (
                    <Field label="Target role" required error={errors.targetRoleId || roles.error} className="sm:col-span-2">
                        <Select placeholder="Select a role" options={roles.list.map((r) => ({ value: r.id, label: r.name }))} value={f.targetRoleId || ""} onChange={set("targetRoleId")} />
                    </Field>
                )}
                {f.targetAudience === "Department" &&
                    (depts && !depts.length ? (
                        input("targetDepartment", "Target department", { maxLength: 100 }, { required: true, className: "sm:col-span-2", hint: "Department list is not available. Type the name." })
                    ) : (
                        <Field label="Target department" required error={errors.targetDepartment} className="sm:col-span-2">
                            <Select placeholder={depts ? "Select a department" : "Loading…"} options={deptOptions} value={f.targetDepartment || ""} onChange={set("targetDepartment")} />
                        </Field>
                    ))}
                <div className="sm:col-span-2">
                    <Check label="Mandatory course" hint="Turn off to make it optional." checked={f.isMandatory} onChange={(v) => setF((s) => ({ ...s, isMandatory: v }))} />
                </div>
                <div className="sm:col-span-2"><Alert>{error}</Alert></div>
                <div className="flex justify-end gap-2 sm:col-span-2">
                    <button type="button" className={ghostBtn} onClick={onClose}>Cancel</button>
                    <button type="submit" className={primaryBtn} disabled={busy}>{busy ? "Saving…" : course ? "Save changes" : "Save draft"}</button>
                </div>
            </form>
        </Modal>
    );
}
