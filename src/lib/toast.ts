import { toast as sonnerToast } from "sonner";
import {
    extractErrorMessageText,
    localizeApiError,
    localizeApiErrorCode,
    localizeDefaultErrorFallback,
} from "@/lib/localizeApiError";

export const toast = {
    success(message: string, description?: string) {
        sonnerToast.success(message, description ? { description } : undefined);
    },
    error(message: string, description?: string) {
        sonnerToast.error(message, description ? { description } : undefined);
    },
    info(message: string, description?: string) {
        sonnerToast.message(message, description ? { description } : undefined);
    },
    fromUnknown(err: unknown, fallback?: string) {
        const resolvedFallback = localizeDefaultErrorFallback(fallback);
        if (err && typeof err === "object") {
            const data = (
                err as {
                    data?: {
                        message?: unknown;
                        code?: string;
                    };
                    message?: string;
                }
            ).data;
            const rawMsg = extractErrorMessageText(data?.message);
            if (rawMsg) {
                sonnerToast.error(
                    localizeApiError({
                        code: data?.code,
                        message: rawMsg,
                        fallback: resolvedFallback,
                    }),
                );
                return;
            }
            if (data?.code) {
                const codeDesc = localizeApiErrorCode(data.code);
                if (fallback) {
                    sonnerToast.error(resolvedFallback, {
                        description: codeDesc ?? data.code,
                    });
                } else {
                    sonnerToast.error(codeDesc ?? resolvedFallback, {
                        description: codeDesc ? undefined : data.code,
                    });
                }
                return;
            }
            const topMsg = extractErrorMessageText(
                (err as { message?: unknown }).message,
            );
            if (topMsg) {
                sonnerToast.error(
                    localizeApiError({
                        message: topMsg,
                        fallback: resolvedFallback,
                    }),
                );
                return;
            }
        }
        sonnerToast.error(resolvedFallback);
    },
};
