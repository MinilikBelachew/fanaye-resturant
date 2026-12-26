type RuntimeMessages = Record<string, unknown>;

let runtimeLocale = "en";
let runtimeMessages: RuntimeMessages = {};

export function setI18nRuntime(
    locale: string,
    messages: RuntimeMessages,
): void {
    runtimeLocale = locale || "en";
    runtimeMessages = messages && typeof messages === "object" ? messages : {};
}

export function getRuntimeLocale(): string {
    return runtimeLocale;
}

export function getRuntimeNamespace(
    namespace: string,
): Record<string, unknown> | undefined {
    const ns = runtimeMessages[namespace];
    return ns && typeof ns === "object" && !Array.isArray(ns)
        ? (ns as Record<string, unknown>)
        : undefined;
}

function getByPath(root: unknown, path: string): unknown {
    let cur = root;
    for (const part of path.split(".")) {
        if (!cur || typeof cur !== "object") return undefined;
        cur = (cur as Record<string, unknown>)[part];
    }
    return cur;
}

function resolvePlural(
    raw: string,
    values: Record<string, string | number>,
): string {
    return raw.replace(
        /\{(\w+),\s*plural,\s*([^}]+(?:\{[^}]*\}[^}]*)*)\}/g,
        (full, key: string, body: string) => {
            const count = Number(values[key] ?? 0);
            const exactMatch = body.match(
                new RegExp(`=${count}\\s*\\{([^}]*)\\}`),
            );
            const oneMatch =
                count === 1 ? body.match(/\bone\s*\{([^}]*)\}/) : null;
            const otherMatch = body.match(/\bother\s*\{([^}]*)\}/);
            const chosen = exactMatch?.[1] ?? oneMatch?.[1] ?? otherMatch?.[1];
            if (chosen == null) return full;
            return chosen.replaceAll("#", String(count));
        },
    );
}

export function formatRuntimeIcu(
    template: string,
    values?: Record<string, string | number>,
): string {
    if (!values) return template;
    const withPlural = resolvePlural(template, values);
    return withPlural.replace(/\{(\w+)\}/g, (match, key: string) =>
        key in values ? String(values[key]) : match,
    );
}

export function tRuntime(
    namespace: string,
    key: string,
    values?: Record<string, string | number>,
): string | null {
    const nsObj = getRuntimeNamespace(namespace);
    if (!nsObj) return null;
    const raw = getByPath(nsObj, key);
    if (typeof raw !== "string") return null;
    return formatRuntimeIcu(raw, values);
}
