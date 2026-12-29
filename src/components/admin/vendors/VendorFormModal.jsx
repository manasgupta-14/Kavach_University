import { useEffect, useMemo, useState } from "react";
import { createVendor, updateVendor } from "../../../api/vendors.js";
import { getDataInventory } from "../../../api/dataInventory.js";
import { getDataSources } from "../../../api/connector.js";
import { canNow } from "../../../auth/access.js";
import { field } from "../../shared/ui.js";
import { only } from "../../../utils/validate.js";
import { RELATIONSHIPS, countryOptions, validateVendor, vendorBody, vendorToForm } from "../../../utils/vendor.js";
import { Check, Field, ModalForm, Select, TagInput } from "./formBits.jsx";
import { useForm } from "./useForm.js";

function SystemPicker({ groups, value, onChange }) {
    const [q, setQ] = useState("");
    const known = new Set(groups.flatMap((g) => g.items.map((i) => i.id)));
    const unknown = value.filter((id) => !known.has(id));
    const all = unknown.length ? [...groups, { label: "Already linked (name not available)", items: unknown.map((id) => ({ id, name: id })) }] : groups;
    const term = q.trim().toLowerCase();
    const shown = all.map((g) => ({ ...g, items: g.items.filter((i) => !term || i.name.toLowerCase().includes(term)) })).filter((g) => g.items.length);
    const count = all.reduce((n, g) => n + g.items.length, 0);
    const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
    return (
        <fieldset className="text-sm font-medium text-ink-2">
            <legend>Connected systems{value.length > 0 && ` (${value.length} selected)`}</legend>
            {count > 8 && <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a system" aria-label="Find a system" className={field} />}
            <div className="mt-1.5 max-h-44 space-y-3 overflow-y-auto rounded-[10px] border border-line bg-surface p-3">
                {shown.map((g) => (
                    <div key={g.label}>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted">{g.label}</p>
                        <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
                            {g.items.map((i) => (
                                <label key={i.id} className="flex min-w-0 cursor-pointer items-center gap-2 text-sm font-normal text-ink-2">
                                    <input type="checkbox" checked={value.includes(i.id)} onChange={() => toggle(i.id)} />
                                    <span className="truncate" title={i.name}>{i.name}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                ))}
                {!shown.length && <p className="text-sm font-normal text-muted">{count ? "No system matches." : "No data sources or inventory items are available to you."}</p>}
            </div>
            <span className="mt-1 block text-xs font-normal text-muted">Data sources and inventory items this vendor can reach.</span>
        </fieldset>
    );
}

export default function VendorFormModal({ vendor = null, people, onClose, onSaved }) {
    const editing = !!vendor;
    const initial = useMemo(() => vendorToForm(vendor), [vendor]);
    const { form, setForm, errors, put, bind, check } = useForm(initial);
    const [sources, setSources] = useState([]);
    const [inventory, setInventory] = useState([]);

    useEffect(() => {
        let on = true;
        getDataSources().then((r) => on && r.ok && setSources(r.data));
        if (canNow(["DataInventory.View"])) getDataInventory().then((r) => on && r.ok && setInventory(r.data));
        return () => { on = false; };
    }, []);

    const groups = [
        { label: "Data sources", items: sources.map((s) => ({ id: s.id, name: s.name })) },
        { label: "Data inventory", items: inventory.filter((i) => i.id).map((i) => ({ id: String(i.id), name: i.name })) },
    ].filter((g) => g.items.length);
    const categories = [...new Set(inventory.map((i) => i.category).filter(Boolean))];

    const relationships = RELATIONSHIPS.some((o) => o.value === initial.relationship) ? RELATIONSHIPS : [...RELATIONSHIPS, { value: initial.relationship, label: initial.relationship }];

    const submit = () => {
        if (!check(validateVendor(form, editing))) return null;
        const body = vendorBody(form, vendor);
        return (editing ? updateVendor(vendor.id, body) : createVendor(body)).then((res) => {
            if (res.ok) onSaved(res);
            return res;
        });
    };

    const setCountry = (e) => {
        const country = e.target.value;
        setForm((f) => ({ ...f, country, dataLeavesIndia: country && country !== "IN" ? true : f.dataLeavesIndia }));
    };

    return (
        <ModalForm title={editing ? "Edit vendor" : "Add vendor"} sub={editing ? `${vendor.name} (${vendor.code || "no code"})` : "A new vendor starts as Requested and moves through assessment before it can go Active."} submitLabel={editing ? "Save changes" : "Add vendor"} onSubmit={submit} onClose={onClose}>
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Vendor name" required error={errors.processorName}><input className={field} maxLength={200} placeholder="e.g. Amazon Web Services" {...bind("processorName")} /></Field>
                <Field label="Code" required={!editing} error={errors.code} hint={editing ? "The code cannot be changed." : undefined}><input className={field} maxLength={50} placeholder="e.g. AWS-IN" disabled={editing} {...bind("code")} onChange={only("anyCode", (e) => put("code", e.target.value))} /></Field>
                <Field label="Legal name"><input className={field} maxLength={200} placeholder="Registered company name" {...bind("legalName")} /></Field>
                <Field label="Relationship"><Select options={relationships} {...bind("relationship")} /></Field>
                <Field label="Country"><Select options={countryOptions(form.country)} placeholder={form.country ? undefined : "Choose a country"} value={form.country} onChange={setCountry} /></Field>
                <div className="sm:pt-8"><Check label="Data leaves India" hint="Turned on when you pick another country. Change it if needed." checked={form.dataLeavesIndia} onChange={(v) => put("dataLeavesIndia", v)} /></div>
            </div>
            <Field label="Service description"><textarea rows={2} className={`${field} resize-y`} placeholder="What does this vendor do for you?" {...bind("serviceDescription")} /></Field>
            <Field label="Why personal data is processed"><textarea rows={2} className={`${field} resize-y`} placeholder="Purpose of processing in one or two lines" {...bind("processingPurposeSummary")} /></Field>
            <TagInput label="Shared data categories" commas value={form.sharedDataCategories} onChange={(v) => put("sharedDataCategories", v)} suggestions={categories} placeholder="e.g. Contact info, Financial" hint="Press Enter or comma after each one." />
            <SystemPicker groups={groups} value={form.connectedSystemIds} onChange={(v) => put("connectedSystemIds", v)} />
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Primary contact name"><input className={field} autoComplete="off" {...bind("primaryContactName")} onChange={only("name", (e) => put("primaryContactName", e.target.value))} /></Field>
                <Field label="Primary contact email" error={errors.primaryContactEmail}><input type="email" className={field} autoComplete="off" placeholder="privacy@vendor.com" {...bind("primaryContactEmail")} onChange={only("email", (e) => put("primaryContactEmail", e.target.value))} /></Field>
                <Field label="Business owner" hint={people.hint}><Select options={people.optionsFor(form.businessOwnerUserId)} placeholder="Not assigned" {...bind("businessOwnerUserId")} /></Field>
                {editing && <Field label="Next periodic review"><input type="date" className={field} {...bind("nextReviewDay")} /></Field>}
            </div>
            <fieldset className="space-y-4 rounded-xl border border-line bg-soft/60 p-4">
                <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-muted">Webhook settings</legend>
                <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
                    <Field label="Webhook URL" error={errors.webhookUrl}><input type="url" className={field} placeholder="https://vendor.com/webhooks/privacy" {...bind("webhookUrl")} onChange={only("url", (e) => put("webhookUrl", e.target.value))} /></Field>
                    <Field label="Timeout (seconds)" error={errors.timeoutSeconds}><input type="number" min={3} max={60} className={field} {...bind("timeoutSeconds")} /></Field>
                </div>
                <Check label="Webhook is active" checked={form.isWebhookActive} onChange={(v) => put("isWebhookActive", v)} />
            </fieldset>
        </ModalForm>
    );
}
