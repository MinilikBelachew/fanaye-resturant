"use client";

import { useEffect } from "react";
import { useLocale, useMessages } from "next-intl";
import { setI18nRuntime } from "@/lib/i18nRuntime";

/** Sync active NextIntl locale + messages into non-hook utilities (toast, apiError, sockets). */
export default function I18nRuntimeBridge() {
    const locale = useLocale();
    const messages = useMessages() as Record<string, unknown>;

    setI18nRuntime(locale, messages);

    useEffect(() => {
        setI18nRuntime(locale, messages);
    }, [locale, messages]);

    return null;
}
