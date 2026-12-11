import {
    MESSAGE_BUNDLES,
    type MessageBundle,
    bundlesForPathname,
} from "./messageBundles";

type Messages = Record<string, unknown>;

async function importBundle(
    locale: string,
    bundle: MessageBundle,
): Promise<Messages> {
    try {
        const mod = await import(`../locales/${locale}/${bundle}.json`);
        return (mod.default ?? mod) as Messages;
    } catch {
        // Bundle optional (e.g. no "extra.json") — skip.
        return {};
    }
}

export async function loadMessageBundles(
    locale: string,
    bundles: MessageBundle[],
): Promise<Messages> {
    const unique = [...new Set(bundles)];
    const parts = await Promise.all(
        unique.map(bundle => importBundle(locale, bundle)),
    );
    return Object.assign({}, ...parts) as Messages;
}

/** Full catalog — identical to the old single-file locales/{locale}.json. */
export async function loadAllMessages(locale: string): Promise<Messages> {
    return loadMessageBundles(locale, [...MESSAGE_BUNDLES]);
}

/**
 * Route-scoped messages. Falls back to the full catalog when the path is
 * unknown so no screen loses keys.
 */
export async function loadMessagesForPathname(
    locale: string,
    pathname: string | null | undefined,
): Promise<Messages> {
    const { bundles, mode } = bundlesForPathname(pathname);
    if (mode === "all") {
        return loadAllMessages(locale);
    }
    return loadMessageBundles(locale, bundles);
}
