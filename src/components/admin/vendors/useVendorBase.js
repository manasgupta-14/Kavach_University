import { useLocation } from "react-router-dom";

export function useVendorBase() {
    return useLocation().pathname.startsWith("/dpo") ? "/dpo/vendors" : "/dashboard/vendors";
}
