import { apiFetch } from "./client.js";

const data = async (path, options) => {
    const r = await apiFetch(`/api/${path}`, options);
    return r.ok ? { ...r, data: r.data?.data ?? r.data } : r;
};
const post = (path, body = {}) => data(path, { method: "POST", body });

export const ingestion = {
    status: () => data("ingestion/status"),
    jobs: () => data("ingestion/jobs?take=50"),
    failures: (id) => data(`ingestion/jobs/${id}/failures`),
    startDb: (body) => post("ingestion/direct-db/start", body),
    systems: () => data("ingestion/provider-credentials"),
    addSystem: (body) => post("ingestion/provider-credentials", body),
    removeSystem: (id) => data(`ingestion/provider-credentials/${id}`, { method: "DELETE" }),
};
export const approval = {
    pending: () => data("MappingVersions/pending"),
    submit: (sourceId, note) => post(`MappingVersions/datasource/${sourceId}/submit`, { note }),
    approve: (id) => post(`MappingVersions/${id}/approve`),
    reject: (id, reason) => post(`MappingVersions/${id}/reject`, { reason }),
};
export const schema = {
    status: (id) => data(`SchemaSync/datasource/${id}/status`),
    drift: (id) => data(`SchemaSync/datasource/${id}/drift`),
    run: (id) => post(`SchemaSync/datasource/${id}/run`),
    settings: (id, body) => data(`SchemaSync/datasource/${id}/settings`, { method: "PUT", body }),
    acknowledge: (id, note) => post(`SchemaSync/drift/${id}/acknowledge`, { note }),
};
export const erasure = {
    list: (open, page) => data(`ErasureTasks?open=${open}&page=${page}&pageSize=25`),
    get: (id) => data(`ErasureTasks/${id}`),
    check: (id) => post(`ErasureTasks/${id}/check`),
    done: (id, body) => post(`ErasureTasks/${id}/done`, body),
};
