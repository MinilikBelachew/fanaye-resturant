"use client";

import { API_BASE_URL } from "@/context/env";
import { setAccessToken } from "@/context/slices/identitySlice";
import { store } from "@/context/store";
import { toast } from "@/lib/toast";

type BackendPdfQueryValue = string | number | boolean | null | undefined;

function buildUrl(
    path: string,
    params?: Record<string, BackendPdfQueryValue>,
): string {
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    const base = API_BASE_URL.endsWith("/")
        ? API_BASE_URL.slice(0, -1)
        : API_BASE_URL;
    const qs = new URLSearchParams();
    if (params) {
        for (const [key, val] of Object.entries(params)) {
            if (val === undefined || val === null || val === "") continue;
            qs.set(key, String(val));
        }
    }
    const queryStr = qs.toString();
    return `${base}${cleanPath}${queryStr ? `?${queryStr}` : ""}`;
}

function parseFilename(header: string | null, fallback: string): string {
    if (!header) return fallback;
    const match = /filename="?([^";]+)"?/i.exec(header);
    return match?.[1] ? match[1] : fallback;
}

async function fetchPdfOnce(url: string, token: string | null | undefined) {
    const headers: HeadersInit = {};
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }
    return fetch(url, {
        method: "GET",
        credentials: "include",
        headers,
    });
}

async function refreshToken(): Promise<string | null> {
    try {
        const base = API_BASE_URL.endsWith("/")
            ? API_BASE_URL.slice(0, -1)
            : API_BASE_URL;
        const res = await fetch(`${base}/auth/refresh`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: "{}",
        });
        if (!res.ok) return null;
        const body = (await res.json()) as {
            token?: string;
            tokenExpires?: number;
        };
        if (body?.token) {
            store.dispatch(
                setAccessToken({
                    token: body.token,
                    tokenExpires: body.tokenExpires ?? Date.now() + 600_000,
                }),
            );
            return body.token;
        }
        return null;
    } catch {
        return null;
    }
}

export async function downloadBackendPdf(options: {
    path: string;
    params?: Record<string, BackendPdfQueryValue>;
    fallbackFilename: string;
    loadingMessage?: string;
    errorMessage?: string;
}): Promise<boolean> {
    const url = buildUrl(options.path, options.params);
    if (options.loadingMessage) {
        toast.info(options.loadingMessage);
    }

    try {
        let token = store.getState().identity?.accessToken;
        let res = await fetchPdfOnce(url, token);

        if (res.status === 401) {
            token = await refreshToken();
            if (token) {
                res = await fetchPdfOnce(url, token);
            }
        }

        if (!res.ok) {
            throw new Error(`PDF HTTP ${res.status}`);
        }

        const blob = await res.blob();
        const filename = parseFilename(
            res.headers.get("content-disposition"),
            options.fallbackFilename,
        );
        const objUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = objUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(objUrl), 2500);
        return true;
    } catch (err) {
        console.error("Backend PDF download error:", err);
        toast.error(options.errorMessage || "Could not generate PDF.");
        return false;
    }
}
