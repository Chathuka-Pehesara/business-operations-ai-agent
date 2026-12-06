const TOKEN_KEY = "bizops_token";

export interface CurrentUser {
    id: number;
    email: string;
    full_name: string;
    role: "ADMIN" | "OPS_MANAGER" | "STAFF" | "VIEWER";
    is_active: boolean;
}

export function getStoredToken(): string {
    if (typeof window === "undefined") return "";
    return window.localStorage.getItem(TOKEN_KEY) ?? "";
}

export function setStoredToken(token: string): void {
    if (typeof window === "undefined") return;
    if (token.trim()) {
        window.localStorage.setItem(TOKEN_KEY, token.trim());
    } else {
        window.localStorage.removeItem(TOKEN_KEY);
    }
}

export function clearStoredToken(): void {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(TOKEN_KEY);
}