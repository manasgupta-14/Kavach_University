import { apiFetch } from "./client.js";

const url = (action, id) => `/api/Training/${action}${id ? `/${encodeURIComponent(id)}` : ""}`;
const one = (r) => (r.ok ? { ...r, data: r.data?.data ?? r.data } : r);

export async function getCourses({ search = "", status = "" } = {}) {
    const q = new URLSearchParams();
    if (search.trim()) q.set("search", search.trim());
    if (status) q.set("status", status);
    const r = one(await apiFetch(`${url("getall")}${q.size ? `?${q}` : ""}`));
    return r.ok ? { ...r, data: Array.isArray(r.data) ? r.data : [] } : r;
}
export const getCourse = async (id) => one(await apiFetch(url("getbyid", id)));
export const createCourse = async (body) => one(await apiFetch(url("create"), { method: "POST", body }));
export const updateCourse = async (id, body) => one(await apiFetch(url("update", id), { method: "PUT", body }));
export const publishCourse = async (id) => one(await apiFetch(url("publish", id), { method: "POST" }));
