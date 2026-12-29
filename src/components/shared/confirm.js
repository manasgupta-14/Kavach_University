// Asks "are you sure?" in the app's own dialog instead of the browser's grey box.
//   if (!(await confirmAction({ title, message, confirmLabel }))) return;
// ConfirmHost (in DashboardShell) draws the dialog.

let current = null;
const listeners = new Set();

const publish = (next) => {
    current = next;
    listeners.forEach((fn) => fn());
};

export const subscribe = (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
};

export const getPending = () => current;

export function confirmAction({ title, message, confirmLabel = "Continue", danger = false }) {
    current?.answer(false);
    return new Promise((resolve) => {
        publish({
            title,
            message,
            confirmLabel,
            danger,
            answer: (ok) => {
                publish(null);
                resolve(ok);
            },
        });
    });
}
