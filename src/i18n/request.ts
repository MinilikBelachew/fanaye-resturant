import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";
import { loadAllMessages } from "./loadMessages";

/**
 * Messages are split into bundles on disk (shared / waiter / ops / …) for
 * maintainability and faster parallel loads, then merged here.
 *
 * We intentionally load the FULL catalog: root layout keeps one
 * NextIntlClientProvider across client navigations, so route-picking would
 * drop keys when moving e.g. landing → waiter without a remount.
 */
export default getRequestConfig(async ({ requestLocale }) => {
    const requested = await requestLocale;
    const locale = hasLocale(routing.locales, requested)
        ? requested
        : routing.defaultLocale;

    return {
        locale,
        messages: await loadAllMessages(locale),
    };
});
