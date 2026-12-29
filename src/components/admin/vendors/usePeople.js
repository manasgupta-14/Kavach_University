import { useCallback, useEffect, useMemo, useState } from "react";
import { getOrganizationUsers } from "../../../api/users.js";
import { getProfile } from "../../../auth/authStore.js";

/* Staff list for the owner / reviewer dropdowns. Without Users.View only the signed-in user can be picked. */
export function usePeople() {
    const [users, setUsers] = useState([]);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let on = true;
        getOrganizationUsers().then((r) => {
            if (!on) return;
            if (r.ok) setUsers(r.data.filter((u) => !u.id.startsWith("row-")));
            else setFailed(true);
        });
        return () => { on = false; };
    }, []);

    const all = useMemo(() => {
        const me = getProfile();
        const known = users.some((u) => u.id.toLowerCase() === String(me?.userId ?? "").toLowerCase());
        return me?.userId && !known ? [{ id: me.userId, name: me.name, email: me.email, active: true }, ...users] : users;
    }, [users]);

    const nameOf = useCallback((id) => all.find((u) => u.id.toLowerCase() === String(id ?? "").toLowerCase())?.name || "", [all]);

    const optionsFor = (current, exclude = "") => {
        const list = all
            .filter((u) => (u.active && u.id.toLowerCase() !== exclude.toLowerCase()) || u.id === current)
            .map((u) => ({ value: u.id, label: u.email ? `${u.name || u.email} (${u.email})` : u.name }));
        return current && !list.some((o) => o.value === current) ? [{ value: current, label: "Current person (name not available)" }, ...list] : list;
    };

    return { nameOf, optionsFor, hint: failed ? "The staff list could not be loaded (it needs the Users.View permission)." : "" };
}
