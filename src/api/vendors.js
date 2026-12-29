import { apiFetch } from "./client.js";
import { asArray } from "../utils/breach.js";
import { normalizeVendor } from "../utils/vendor.js";

const seg = (id) => encodeURIComponent(id);
const ROOT = "/api/vendors";
const one = (vendorId) => `${ROOT}/${seg(vendorId)}`;

const post = (path, body) => apiFetch(path, { method: "POST", body });

export async function getVendors({ search = "", lifecycleStatus = "", riskLevel = "", page = 1, pageSize = 20 } = {}) {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (lifecycleStatus) params.set("lifecycleStatus", lifecycleStatus);
    if (riskLevel) params.set("riskLevel", riskLevel);
    params.set("page", String(page));
    params.set("pageSize", String(pageSize));
    const res = await apiFetch(`${ROOT}?${params}`);
    if (!res.ok) return res;
    const rows = asArray(res.data).map(normalizeVendor);
    const total = Number(res.data?.totalCount ?? res.data?.TotalCount ?? res.data?.total ?? rows.length);
    return { ...res, data: { rows, total: Number.isFinite(total) ? total : rows.length } };
}

export async function getVendor(vendorId) {
    const res = await apiFetch(one(vendorId));
    if (res.ok) return { ...res, data: normalizeVendor(res.data?.data ?? res.data) };
    if (res.status === 404) return { ...res, error: "This vendor was not found, or you do not have access to it." };
    return res;
}

export async function createVendor(body) {
    const res = await post(ROOT, body);
    if (!res.ok) return res;
    const d = res.data?.data ?? res.data;
    return { ...res, id: typeof d === "string" ? d : d && typeof d === "object" ? normalizeVendor(d).id : "" };
}

export const updateVendor = (vendorId, body) => apiFetch(one(vendorId), { method: "PUT", body });

export const changeLifecycle = (vendorId, body) => post(`${one(vendorId)}/lifecycle`, body);

export const submitRiskAssessment = (vendorId, body) => post(`${one(vendorId)}/risk-assessments`, body);
export const reviewRiskAssessment = (vendorId, assessmentId, body) => post(`${one(vendorId)}/risk-assessments/${seg(assessmentId)}/review`, body);

export const addSubProcessor = (vendorId, body) => post(`${one(vendorId)}/sub-processors`, body);
export const reviewSubProcessor = (vendorId, subProcessorId, body) => post(`${one(vendorId)}/sub-processors/${seg(subProcessorId)}/review`, body);

export const addContract = (vendorId, body) => post(`${one(vendorId)}/contracts`, body);

export const scheduleReview = (vendorId, body) => post(`${one(vendorId)}/reviews`, body);
export const completeReview = (vendorId, reviewId, body) => post(`${one(vendorId)}/reviews/${seg(reviewId)}/complete`, body);

export const initiateOffboarding = (vendorId, body) => post(`${one(vendorId)}/offboarding`, body);
export const completeOffboarding = (vendorId, offboardingId, body) => post(`${one(vendorId)}/offboarding/${seg(offboardingId)}/complete`, body);
