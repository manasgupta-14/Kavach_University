import { useCallback, useEffect, useState } from "react";
import Alert from "../../shared/Alert.jsx";
import { ghostBtn, panel } from "../../shared/ui.js";
import { Empty, Shimmer, td, th } from "../connector/bits.jsx";

export const when = (v) => (v ? new Date(/Z|[+-]\d\d:\d\d$/.test(v) ? v : `${v}Z`).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—");

export function useLoad(load, key = "") {
    const [state, setState] = useState({ key: null, data: null, error: "" });
    const [version, setVersion] = useState(0);
    const id = `${key}:${version}`;
    useEffect(() => {
        let on = true;
        load().then((r) => on && setState({ key: id, data: r.ok ? r.data : null, error: r.ok ? "" : r.error }));
        return () => { on = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);
    const reload = useCallback(() => setVersion((v) => v + 1), []);
    return { ...state, loading: state.key !== id, reload };
}

// Runs one action, shows its result, then reloads.
export function useAction(reload) {
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);
    const run = async (call, success) => {
        setBusy(true);
        setMessage(null);
        const r = await call();
        setBusy(false);
        setMessage(r.ok ? { tone: "success", text: success } : { tone: "error", text: r.error });
        if (r.ok) reload?.();
        return r;
    };
    return { busy, run, note: message && <Alert tone={message.tone}>{message.text}</Alert> };
}

export function Table({ state, head, rows, empty, render }) {
    if (state?.loading) return <Shimmer />;
    if (state?.error) return <Alert action={<button type="button" className={ghostBtn} onClick={state.reload}>Retry</button>}>{state.error}</Alert>;
    if (!rows.length) return <Empty title={empty}>Nothing to show.</Empty>;
    return (
        <div className={`${panel} overflow-x-auto`}>
            <table className="w-full min-w-[640px]">
                <thead><tr className="border-b border-line">{head.map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
                <tbody>
                    {rows.map((row, i) => (
                        <tr key={i} className="border-b border-line last:border-0">
                            {render(row).map((cell, j) => <td key={j} className={td}>{cell}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
