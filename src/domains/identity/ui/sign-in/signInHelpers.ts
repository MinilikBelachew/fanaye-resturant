export type AuthMode = "pin" | "credentials";

export interface KioskPairPrompt {
    kioskToken: string;
    tenantId: string;
    branchName: string;
}

export function getStoredTenantId(
    configuredTenantId: string | null,
): string | undefined {
    if (configuredTenantId) return configuredTenantId;
    if (typeof window === "undefined") return undefined;
    return (
        localStorage.getItem("terminal_tenant_id") ||
        localStorage.getItem("tenant_slug") ||
        localStorage.getItem("selected_tenant_id") ||
        undefined
    );
}

export function persistTerminalTenant(tenant: { id: string; name: string }) {
    if (typeof window === "undefined") return;
    localStorage.setItem("terminal_tenant_id", tenant.id);
    localStorage.setItem("terminal_tenant_name", tenant.name);
}

export function clearTerminalTenant() {
    if (typeof window === "undefined") return;
    localStorage.removeItem("terminal_tenant_id");
    localStorage.removeItem("terminal_tenant_name");
}

export function persistKioskSession(kiosk: KioskPairPrompt, paired?: boolean) {
    if (typeof window === "undefined") return;
    localStorage.setItem("restorch_floor_kiosk_token", kiosk.kioskToken);
    localStorage.setItem("restorch_floor_kiosk_tenant_id", kiosk.tenantId);
    localStorage.setItem("restorch_floor_kiosk_branch_name", kiosk.branchName);
    if (paired === true) {
        localStorage.setItem("restorch_floor_kiosk_paired", "1");
    } else if (paired === false) {
        localStorage.removeItem("restorch_floor_kiosk_paired");
    }
}

export function clearFloorKioskPairing() {
    if (typeof window === "undefined") return;
    localStorage.removeItem("restorch_floor_kiosk_paired");
    localStorage.removeItem("restorch_floor_kiosk_token");
}
