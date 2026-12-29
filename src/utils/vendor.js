import { formatDate } from "./breach.js";
import { toDate } from "./audit.js";
import { emailError, textError, urlError } from "./validate.js";

export const PERM = {
    view: "Vendor.View",
    manage: "Vendor.Manage",
    approve: "Vendor.Approve",
    offboard: "Vendor.Offboard",
};

const opts = (...pairs) => pairs.map(([value, label]) => ({ value, label: label || value }));

export const LIFECYCLE = opts(
    ["Requested"],
    ["DataAssessment", "Data assessment"],
    ["PrivacyQuestionnaire", "Privacy questionnaire"],
    ["RiskAssessment", "Risk assessment"],
    ["LegalReview", "Legal review"],
    ["Approved"],
    ["Active"],
    ["Suspended"],
    ["Offboarding"],
    ["Offboarded"],
    ["Rejected"],
);
export const RISK_LEVELS = opts(["Unassessed"], ["Low"], ["Medium"], ["High"], ["Critical"]);
export const RELATIONSHIPS = opts(["Processor"], ["JointController", "Joint controller"], ["Vendor"]);
export const QUESTION_CATEGORIES = opts(["Security"], ["Privacy"], ["CrossBorder", "Cross-border"], ["Retention"]);
export const ITEM_SCORES = opts(["0", "Compliant (0)"], ["50", "Partial (50)"], ["100", "High risk (100)"]);
export const CERT_TYPES = opts(["ISO27001", "ISO 27001"], ["SOC2", "SOC 2"], ["Pentest", "Penetration test"], ["PrivacyPolicy", "Privacy policy"]);
export const RISK_DECISIONS = opts(["Approved", "Approve"], ["RemediationRequired", "Ask for remediation"], ["Rejected", "Reject"]);
export const CONTRACT_TYPES = opts(["DPA", "DPA (data processing agreement)"], ["MSA"], ["NDA"], ["SLA_Addendum", "SLA addendum"], ["SCC", "SCC (standard contractual clauses)"]);
export const REVIEW_TYPES = opts(["Annual"], ["SemiAnnual", "Semi-annual"], ["Quarterly"], ["AdHoc_Incident", "Ad hoc (incident)"]);
export const REVIEW_OUTCOMES = opts(["Pass"], ["PassWithObservations", "Pass with observations"], ["ActionRequired", "Action required"], ["Fail"]);
export const DISPOSITIONS = opts(["Deleted"], ["Returned"], ["Both", "Deleted and returned"], ["NotApplicable", "Not applicable"]);

const ALL = [LIFECYCLE, RISK_LEVELS, RELATIONSHIPS, QUESTION_CATEGORIES, CERT_TYPES, CONTRACT_TYPES, REVIEW_TYPES, REVIEW_OUTCOMES, DISPOSITIONS];
export const same = (a, b) => String(a ?? "").toLowerCase() === String(b ?? "").toLowerCase();
export const isOneOf = (v, ...list) => list.some((x) => same(v, x));

export function labelOf(value) {
    if (!value) return "-";
    for (const list of ALL) {
        const hit = list.find((o) => same(o.value, value));
        if (hit) return hit.label;
    }
    const words = String(value).replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
    return words.charAt(0).toUpperCase() + words.slice(1);
}

const TONE = {
    active: "ok", approved: "ok", pass: "ok", completed: "ok", closed: "ok",
    suspended: "bad", rejected: "bad", revoked: "bad", expired: "bad", fail: "bad",
    legalreview: "warn", riskassessment: "warn", privacyquestionnaire: "warn", dataassessment: "warn", offboarding: "warn",
    remediationrequired: "warn", expiringsoon: "warn", passwithobservations: "warn", actionrequired: "warn", overdue: "bad",
    requested: "info", submitted: "info", pending: "info", pendingreview: "info", underreview: "info", scheduled: "info", initiated: "info", inprogress: "info",
};
export const toneOf = (status) => TONE[String(status ?? "").toLowerCase()] || "muted";

// Dates picked in a form are calendar days, sent as midnight UTC and shown in UTC so the day never shifts.
export const dayToUtc = (day) => (day ? `${day}T00:00:00Z` : null);
export const toDayInput = (value) => toDate(value)?.toISOString().slice(0, 10) ?? "";
export const formatUtcDay = (value) => toDate(value)?.toLocaleDateString(undefined, { dateStyle: "medium", timeZone: "UTC" }) ?? "-";
export const formatWhen = formatDate;
export const today = () => {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
export const isPastDay = (value) => !!value && toDayInput(value) !== "" && toDayInput(value) < today();

export const safeUrl = (value) => (/^https?:\/\//i.test(String(value ?? "").trim()) ? String(value).trim() : "");

const pick = (o, ...keys) => {
    for (const k of keys) {
        const v = o?.[k] ?? o?.[k.charAt(0).toUpperCase() + k.slice(1)];
        if (v !== undefined && v !== null && v !== "") return v;
    }
    return null;
};
const text = (o, ...keys) => {
    const v = pick(o, ...keys);
    return v === null || typeof v === "object" ? "" : String(v);
};
const num = (o, ...keys) => {
    const v = pick(o, ...keys);
    return v === null || !Number.isFinite(Number(v)) ? null : Number(v);
};
const flag = (o, ...keys) => pick(o, ...keys) === true;

// Lists can arrive as an array, a { $values } wrapper or a JSON string.
function list(o, ...keys) {
    let v = pick(o, ...keys);
    if (typeof v === "string") {
        try {
            v = JSON.parse(v);
        } catch {
            return v.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
        }
    }
    if (Array.isArray(v)) return v;
    return Array.isArray(v?.$values) ? v.$values : [];
}
const strings = (...args) => list(...args).filter((x) => x !== null && x !== undefined && typeof x !== "object").map(String);

// Reads a record's own ID. The known names come first; after that any other "...Id" key is used,
// except keys that point to a user, the organisation or (for child records) the vendor itself.
const FOREIGN_ID = /user|organi[sz]ation|tenant|orgunit|unitid|branch|parent|trace|correlation/i;
const PARENT_ID = /^(vendorId|dataProcessorId|processorId)$/i;
function idOf(o, child, ...known) {
    const direct = text(o, ...known, "id");
    if (direct || !o || typeof o !== "object") return direct;
    const key = Object.keys(o).find((k) => /id$/i.test(k) && !FOREIGN_ID.test(k) && !(child && PARENT_ID.test(k)) && ["string", "number"].includes(typeof o[k]) && o[k] !== "");
    return key ? String(o[key]) : "";
}

const words = (code) => String(code ?? "").replace(/[_-]+/g, " ").trim().replace(/\b[a-z]/g, (c) => c.toUpperCase());

const normQuestion = (q) => ({
    code: text(q, "questionCode", "code"),
    text: text(q, "questionText", "question", "text"),
    category: text(q, "category"),
    answer: text(q, "answer"),
    weight: num(q, "weight"),
    score: num(q, "itemRiskScore", "riskScore"),
    notes: text(q, "notes"),
});

const normEvidence = (e) => ({ title: text(e, "title") || "Document", url: text(e, "documentUrl", "url"), type: text(e, "certificateType", "type") });

const normAssessment = (a) => ({
    id: idOf(a, true, "assessmentId", "riskAssessmentId", "vendorRiskAssessmentId"),
    title: text(a, "assessmentTitle", "title") || "Risk assessment",
    status: text(a, "status", "approvalStatus", "reviewStatus", "decision") || "Submitted",
    riskScore: num(a, "riskScore", "score"),
    riskLevel: text(a, "riskLevel"),
    submittedById: text(a, "submittedByUserId"),
    submittedBy: text(a, "submittedByName", "submittedByUserName"),
    submittedAt: pick(a, "submittedAtUtc", "submittedAt", "createdAtUtc", "createdAt"),
    reviewerId: text(a, "assignedReviewerUserId", "reviewedByUserId", "reviewerUserId"),
    reviewer: text(a, "reviewedByName", "assignedReviewerName", "reviewerName"),
    reviewedAt: pick(a, "reviewedAtUtc", "reviewedAt"),
    comments: text(a, "reviewerComments", "reviewComments"),
    questions: list(a, "questionnaire", "questionnaireItems", "questionnaireResponses", "questions", "questionnaireJson").map(normQuestion),
    evidence: list(a, "supportingEvidence", "evidence", "supportingEvidenceJson").map(normEvidence),
});

const normSubProcessor = (s) => ({
    id: idOf(s, true, "subProcessorId", "vendorSubProcessorId"),
    name: text(s, "name", "subProcessorName") || "Unnamed",
    legalName: text(s, "legalName"),
    country: text(s, "country"),
    leavesIndia: flag(s, "dataLeavesIndia"),
    service: text(s, "serviceProvided"),
    access: text(s, "dataAccessDetails"),
    status: text(s, "approvalStatus", "status") || "Pending",
    note: text(s, "reviewNote"),
    reviewedAt: pick(s, "reviewedAtUtc", "reviewedAt", "approvedAtUtc"),
});

const normContract = (c) => ({
    id: idOf(c, true, "contractId", "vendorContractId"),
    number: text(c, "contractNumber"),
    title: text(c, "title"),
    type: text(c, "contractType", "type"),
    dpa: flag(c, "hasDpaExecuted"),
    status: text(c, "status", "contractStatus"),
    effective: pick(c, "effectiveDateUtc", "effectiveDate"),
    expiry: pick(c, "expiryDateUtc", "expiryDate"),
    days: num(c, "daysUntilExpiry"),
    autoRenew: flag(c, "autoRenew"),
    noticeDays: num(c, "renewalNoticeDays"),
    obligations: strings(c, "obligations", "obligationsJson"),
    url: text(c, "documentReferenceUrl"),
});

const normReview = (r) => {
    const outcome = text(r, "outcome");
    const completedAt = pick(r, "completedAtUtc", "completedDateUtc", "completedAt");
    const status = text(r, "status", "reviewStatus");
    return {
        id: idOf(r, true, "reviewId", "vendorReviewId", "periodicReviewId"),
        type: text(r, "reviewType", "type"),
        scheduled: pick(r, "scheduledDateUtc", "scheduledDate"),
        reviewerId: text(r, "reviewerUserId"),
        reviewer: text(r, "reviewerName", "reviewerUserName"),
        done: !!completedAt || same(status, "Completed"),
        cancelled: isOneOf(status, "Cancelled", "Canceled"),
        status,
        outcome,
        issues: strings(r, "trackedIssues", "trackedIssuesJson"),
        notes: text(r, "summaryNotes"),
        completedAt,
        next: pick(r, "nextScheduledReviewDateUtc"),
    };
};

const normOffboarding = (o) => {
    const status = text(o, "status", "offboardingStatus");
    const completedAt = pick(o, "completedAtUtc", "closedAtUtc", "completedAt", "closedAt");
    return {
        id: idOf(o, true, "offboardingId", "vendorOffboardingId"),
        reason: text(o, "reason"),
        disposition: text(o, "dataDispositionAction"),
        status,
        done: !!completedAt || isOneOf(status, "Completed", "Closed", "Offboarded", "Verified"),
        cancelled: isOneOf(status, "Cancelled", "Canceled"),
        startedAt: pick(o, "initiatedAtUtc", "initiatedAt", "createdAtUtc", "createdAt"),
        completedAt,
        keysRevoked: flag(o, "apiKeysAndWebhooksRevoked"),
        accessClosed: flag(o, "systemAccessClosed"),
        evidenceUrl: text(o, "deletionEvidenceUrl"),
        sha: text(o, "deletionCertificateSha256"),
        notes: text(o, "closureNotes"),
    };
};

export function normalizeVendor(raw) {
    const inner = raw?.vendor ?? raw?.Vendor;
    const v = inner && typeof inner === "object" ? { ...raw, ...inner } : raw;
    return {
        id: idOf(v, false, "vendorId", "dataProcessorId", "processorId"),
        // Processors added earlier from Purposes only have a legal name and a code.
        name: text(v, "processorName", "vendorName", "displayName", "name", "legalName") || words(text(v, "code", "processorCode")) || "Unnamed vendor",
        code: text(v, "code", "processorCode"),
        legalName: text(v, "legalName"),
        relationship: text(v, "relationship"),
        country: text(v, "country"),
        leavesIndia: flag(v, "dataLeavesIndia"),
        riskLevel: text(v, "currentRiskLevel", "riskLevel") || "Unassessed",
        riskScore: num(v, "latestRiskScore", "riskScore"),
        status: text(v, "lifecycleStatus", "status") || "Requested",
        contractsCount: num(v, "activeContractsCount", "activeContractCount", "activeContracts", "contractsCount"),
        subProcessorsCount: num(v, "subProcessorsCount", "subProcessorCount"),
        ownerId: text(v, "businessOwnerUserId"),
        owner: text(v, "businessOwnerName", "businessOwnerFullName", "businessOwnerUserName", "businessOwner"),
        nextReview: pick(v, "nextPeriodicReviewDateUtc", "nextReviewDateUtc", "nextReviewDate"),
        serviceDescription: text(v, "serviceDescription"),
        purposeSummary: text(v, "processingPurposeSummary"),
        categories: strings(v, "sharedDataCategories", "sharedDataCategoriesJson"),
        systemIds: strings(v, "connectedSystemIds", "connectedSystemIdsJson"),
        contactName: text(v, "primaryContactName"),
        contactEmail: text(v, "primaryContactEmail"),
        webhookUrl: text(v, "webhookUrl"),
        webhookActive: flag(v, "isWebhookActive"),
        timeoutSeconds: num(v, "timeoutSeconds"),
        createdAt: pick(v, "createdAtUtc", "createdAt"),
        riskAssessments: list(v, "riskAssessments").map(normAssessment),
        subProcessors: list(v, "subProcessors").map(normSubProcessor),
        contracts: list(v, "contracts").map(normContract),
        reviews: list(v, "reviews").map(normReview),
        offboardings: list(v, "offboardings").map(normOffboarding),
    };
}

export const isAssessmentOpen = (a) => !isOneOf(a.status, "Approved", "Rejected", "RemediationRequired", "Superseded", "Expired");

export function contractState(c) {
    if (same(c.status, "Terminated")) return { key: "terminated", label: "Terminated", tone: "muted" };
    if (same(c.status, "Expired") || (c.days !== null && c.days < 0)) return { key: "expired", label: "Expired", tone: "bad" };
    const left = c.days === null ? "" : c.days === 0 ? "Expires today" : `${c.days} day${c.days === 1 ? "" : "s"} left`;
    if (same(c.status, "ExpiringSoon") || (c.days !== null && c.days <= (c.noticeDays ?? 30))) return { key: "soon", label: left || "Expiring soon", tone: "warn" };
    if (left) return { key: "active", label: left, tone: "ok" };
    return { key: String(c.status || "active").toLowerCase(), label: labelOf(c.status || "Active"), tone: toneOf(c.status || "Active") };
}

export const readiness = (v) => ({
    risk: v.riskAssessments.some((a) => same(a.status, "Approved")),
    dpa: v.contracts.some((c) => c.dpa && ["active", "soon"].includes(contractState(c).key)),
});

const COUNTRY_CODES = "IN AE AR AT AU BD BE BG BH BR BT CA CH CL CN CO CY CZ DE DK EE EG ES FI FR GB GR HK HR HU ID IE IL IS IT JO JP KE KR KW LK LT LU LV MA MT MU MV MX MY NG NL NO NP NZ OM PE PH PK PL PT QA RO RS RU SA SE SG SI SK TH TN TR TW UA US UY VN ZA".split(" ");
let names = null;
export function countryName(code) {
    if (!/^[A-Za-z]{2}$/.test(code || "")) return code || "-";
    try {
        names ??= new Intl.DisplayNames(["en"], { type: "region" });
        return names.of(code.toUpperCase()) || code;
    } catch {
        return code;
    }
}
export function countryOptions(current) {
    const [first, ...rest] = COUNTRY_CODES.map((c) => ({ value: c, label: `${countryName(c)} (${c})` }));
    const all = [first, ...rest.sort((a, b) => a.label.localeCompare(b.label))];
    return current && !all.some((o) => o.value === current) ? [...all, { value: current, label: countryName(current) }] : all;
}

const trimmed = (v) => String(v ?? "").trim();
const orNull = (v) => trimmed(v) || null;

export const vendorToForm = (v) => ({
    processorName: v?.name ?? "",
    code: v?.code ?? "",
    legalName: v?.legalName ?? "",
    relationship: v?.relationship || "Processor",
    country: v ? v.country : "IN",
    dataLeavesIndia: v?.leavesIndia ?? false,
    serviceDescription: v?.serviceDescription ?? "",
    processingPurposeSummary: v?.purposeSummary ?? "",
    sharedDataCategories: v?.categories ?? [],
    connectedSystemIds: v?.systemIds ?? [],
    primaryContactName: v?.contactName ?? "",
    primaryContactEmail: v?.contactEmail ?? "",
    businessOwnerUserId: v?.ownerId ?? "",
    webhookUrl: v?.webhookUrl ?? "",
    isWebhookActive: v?.webhookActive ?? false,
    timeoutSeconds: String(v?.timeoutSeconds ?? 10),
    nextReviewDay: toDayInput(v?.nextReview),
});

export function validateVendor(f, editing) {
    const e = {};
    if (trimmed(f.processorName).length < 2) e.processorName = "Enter the vendor name.";
    if (!editing && !trimmed(f.code)) e.code = "Enter a short code, for example AWS-IN.";
    const mail = emailError(f.primaryContactEmail, { required: false });
    if (mail) e.primaryContactEmail = mail;
    const hook = urlError(f.webhookUrl);
    if (hook) e.webhookUrl = hook;
    if (f.isWebhookActive && !trimmed(f.webhookUrl)) e.webhookUrl = "Enter the webhook URL, or turn the webhook off.";
    const t = Number(f.timeoutSeconds);
    if (!Number.isInteger(t) || t < 3 || t > 60) e.timeoutSeconds = "Use a whole number from 3 to 60.";
    return e;
}

export function vendorBody(f, original) {
    const body = {
        processorName: trimmed(f.processorName),
        legalName: orNull(f.legalName),
        relationship: f.relationship,
        country: orNull(f.country),
        dataLeavesIndia: f.dataLeavesIndia,
        serviceDescription: orNull(f.serviceDescription),
        processingPurposeSummary: orNull(f.processingPurposeSummary),
        sharedDataCategories: f.sharedDataCategories,
        connectedSystemIds: f.connectedSystemIds,
        primaryContactName: orNull(f.primaryContactName),
        primaryContactEmail: orNull(f.primaryContactEmail),
        businessOwnerUserId: f.businessOwnerUserId || null,
        webhookUrl: orNull(f.webhookUrl),
        isWebhookActive: f.isWebhookActive,
        timeoutSeconds: Number(f.timeoutSeconds),
    };
    if (!original) return { code: trimmed(f.code), ...body };
    if (f.nextReviewDay !== toDayInput(original.nextReview)) body.nextPeriodicReviewDateUtc = dayToUtc(f.nextReviewDay);
    else if (original.nextReview) body.nextPeriodicReviewDateUtc = original.nextReview;
    return body;
}

export const newQuestion = (n) => ({ questionCode: `Q${n}`, questionText: "", category: "Security", answer: "", weight: "10", itemRiskScore: "0", notes: "" });
export const newEvidence = () => ({ title: "", documentUrl: "", certificateType: "ISO27001" });

export function validateAssessment(f) {
    const e = {};
    const title = textError(f.assessmentTitle, "assessment title");
    if (title) e.assessmentTitle = title;
    if (!f.questions.length) e.questions = "Add at least one question.";
    const codes = f.questions.map((q) => trimmed(q.questionCode).toLowerCase());
    f.questions.forEach((q, i) => {
        if (!codes[i]) e[`q${i}.questionCode`] = "Enter a code.";
        else if (codes.indexOf(codes[i]) !== i) e[`q${i}.questionCode`] = "This code is already used.";
        if (!trimmed(q.questionText)) e[`q${i}.questionText`] = "Enter the question.";
        if (!trimmed(q.answer)) e[`q${i}.answer`] = "Enter the vendor's answer.";
        const w = Number(q.weight);
        if (!Number.isInteger(w) || w < 1 || w > 100) e[`q${i}.weight`] = "Use 1 to 100.";
    });
    f.evidence.forEach((d, i) => {
        if (!trimmed(d.title)) e[`d${i}.title`] = "Enter a title.";
        const url = trimmed(d.documentUrl) ? urlError(d.documentUrl) : "Enter the document link.";
        if (url) e[`d${i}.documentUrl`] = url;
    });
    return e;
}

const questionRows = (f) =>
    f.questions.map((q) => ({
        questionCode: trimmed(q.questionCode),
        questionText: trimmed(q.questionText),
        category: q.category,
        answer: trimmed(q.answer),
        weight: Number(q.weight),
        itemRiskScore: Number(q.itemRiskScore),
        notes: orNull(q.notes),
    }));

export const assessmentBody = (f) => ({
    assessmentTitle: trimmed(f.assessmentTitle),
    // The integration guide does not name the key for the questions, so the likely names are all sent.
    // The API ignores the ones it does not know. Keep only the right one once Swagger confirms it.
    questionnaire: questionRows(f),
    questionnaireItems: questionRows(f),
    questions: questionRows(f),
    supportingEvidence: f.evidence.map((d) => ({ title: trimmed(d.title), documentUrl: trimmed(d.documentUrl), certificateType: d.certificateType })),
    assignedReviewerUserId: f.assignedReviewerUserId || null,
});

export const subProcessorBody = (f) => ({
    name: trimmed(f.name),
    legalName: orNull(f.legalName),
    country: orNull(f.country),
    dataLeavesIndia: f.dataLeavesIndia,
    serviceProvided: orNull(f.serviceProvided),
    dataAccessDetails: orNull(f.dataAccessDetails),
});

export function validateContract(f) {
    const e = {};
    if (!trimmed(f.contractNumber)) e.contractNumber = "Enter the contract number.";
    if (!trimmed(f.title)) e.title = "Enter the contract title.";
    if (!f.effectiveDay) e.effectiveDay = "Choose the effective date.";
    if (!f.expiryDay) e.expiryDay = "Choose the expiry date.";
    else if (f.effectiveDay && f.expiryDay <= f.effectiveDay) e.expiryDay = "Expiry must be after the effective date.";
    const n = Number(f.renewalNoticeDays);
    if (trimmed(f.renewalNoticeDays) === "" || !Number.isInteger(n) || n < 0 || n > 365) e.renewalNoticeDays = "Use a whole number from 0 to 365.";
    const url = urlError(f.documentReferenceUrl);
    if (url) e.documentReferenceUrl = url;
    return e;
}

export const contractBody = (f) => ({
    contractNumber: trimmed(f.contractNumber),
    title: trimmed(f.title),
    contractType: f.contractType,
    hasDpaExecuted: f.hasDpaExecuted,
    effectiveDateUtc: dayToUtc(f.effectiveDay),
    expiryDateUtc: dayToUtc(f.expiryDay),
    autoRenew: f.autoRenew,
    renewalNoticeDays: Number(f.renewalNoticeDays),
    obligations: f.obligations,
    documentReferenceUrl: orNull(f.documentReferenceUrl),
});

export function validateClosure(f, disposition) {
    const e = {};
    if (!f.apiKeysAndWebhooksRevoked) e.apiKeysAndWebhooksRevoked = "Confirm this before closing.";
    if (!f.systemAccessClosed) e.systemAccessClosed = "Confirm this before closing.";
    const url = urlError(f.deletionEvidenceUrl);
    if (url) e.deletionEvidenceUrl = url;
    else if (!trimmed(f.deletionEvidenceUrl) && !same(disposition, "NotApplicable")) e.deletionEvidenceUrl = "Add the link to the certificate of destruction or return.";
    if (trimmed(f.deletionCertificateSha256) && !/^[0-9a-f]{64}$/i.test(trimmed(f.deletionCertificateSha256))) e.deletionCertificateSha256 = "A SHA-256 value has 64 characters (0-9, a-f).";
    return e;
}

export const closureBody = (f) => ({
    apiKeysAndWebhooksRevoked: f.apiKeysAndWebhooksRevoked,
    systemAccessClosed: f.systemAccessClosed,
    deletionEvidenceUrl: orNull(f.deletionEvidenceUrl),
    deletionCertificateSha256: orNull(f.deletionCertificateSha256),
    closureNotes: orNull(f.closureNotes),
});
