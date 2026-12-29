import { useState } from "react";

export function useForm(initial) {
    const [form, setForm] = useState(initial);
    const [errors, setErrors] = useState({});
    const put = (key, value) => {
        setForm((f) => ({ ...f, [key]: value }));
        setErrors((e) => ({ ...e, [key]: undefined }));
    };
    const bind = (key) => ({ value: form[key], onChange: (e) => put(key, e.target.value), "aria-invalid": !!errors[key] });
    const check = (found) => {
        setErrors(found);
        return Object.keys(found).length === 0;
    };
    return { form, setForm, errors, setErrors, put, bind, check };
}
