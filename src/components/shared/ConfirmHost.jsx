import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { getPending, subscribe } from "./confirm.js";
import { dangerBtn, ghostBtn, primaryBtn } from "./ui.js";

export default function ConfirmHost() {
    const ask = useSyncExternalStore(subscribe, getPending);
    const cancelRef = useRef(null);
    const boxRef = useRef(null);

    useEffect(() => {
        if (!ask) return undefined;
        const before = document.activeElement;
        cancelRef.current?.focus();
        const onKey = (e) => {
            if (e.key === "Escape") ask.answer(false);
            if (e.key !== "Tab") return;
            // Two buttons only, so Tab just moves between them.
            const buttons = [...boxRef.current.querySelectorAll("button")];
            e.preventDefault();
            buttons[(buttons.indexOf(document.activeElement) + 1) % buttons.length].focus();
        };
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("keydown", onKey);
            before?.focus?.();
        };
    }, [ask]);

    if (!ask) return null;
    return createPortal(
        <div className="pg-modal-backdrop fixed inset-0 z-[60] grid place-items-center p-4" onMouseDown={(e) => e.target === e.currentTarget && ask.answer(false)}>
            <div ref={boxRef} role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-text" className="un-confirm">
                <h2 id="confirm-title">{ask.title}</h2>
                <p id="confirm-text">{ask.message}</p>
                <div className="un-confirm-actions">
                    <button ref={cancelRef} type="button" onClick={() => ask.answer(false)} className={ghostBtn}>Cancel</button>
                    <button type="button" onClick={() => ask.answer(true)} className={ask.danger ? dangerBtn : primaryBtn}>{ask.confirmLabel}</button>
                </div>
            </div>
        </div>,
        document.body,
    );
}
