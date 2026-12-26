import { existsSync, readFileSync } from "node:fs";
import { after } from "node:test";
import { createRequire } from "node:module";
import { Window } from "happy-dom";
import ts from "typescript";

const require = createRequire(import.meta.url);
const window = new Window();
Object.assign(globalThis, {
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
});
after(() => window.close());
const { act, createElement: h } = require("react");
const { createRoot } = require("react-dom/client");

const EN_MESSAGES = {
    ...JSON.parse(
        readFileSync(
            new URL("../src/locales/en/shared.json", import.meta.url),
            "utf8",
        ),
    ),
    ...JSON.parse(
        readFileSync(
            new URL("../src/locales/en/waiter.json", import.meta.url),
            "utf8",
        ),
    ),
    ...JSON.parse(
        readFileSync(
            new URL("../src/locales/en/ops.json", import.meta.url),
            "utf8",
        ),
    ),
};

function getByPath(obj, pathStr) {
    return pathStr
        .split(".")
        .reduce(
            (cur, part) =>
                cur && typeof cur === "object" ? cur[part] : undefined,
            obj,
        );
}

function formatIcu(template, values = {}) {
    if (typeof template !== "string") return "";
    let out = template.replace(
        /\{(\w+),\s*plural,\s*one\s*\{([^}]*)\}\s*other\s*\{([^}]*)\}\}/g,
        (_, key, one, other) => {
            const n = Number(values[key] ?? 0);
            return (n === 1 ? one : other).replaceAll("#", String(n));
        },
    );
    for (const [k, v] of Object.entries(values)) {
        out = out.replaceAll(`{${k}}`, String(v ?? ""));
    }
    return out;
}

const nextIntlMock = {
    useLocale: () => "en",
    useTranslations: ns => {
        const base = ns ? getByPath(EN_MESSAGES, ns) : EN_MESSAGES;
        return (key, values) => {
            const raw = base ? getByPath(base, key) : undefined;
            return typeof raw === "string" ? formatIcu(raw, values) : key;
        };
    },
};

// Compile only local TSX. Keep the real component, hooks and payment conversion,
// substituting the API boundary and unrelated design-system controls.
function load(name, mocks, ext = "tsx") {
    const file = new URL(
        "../src/domains/rooms/ui/" + name + "." + ext,
        import.meta.url,
    );
    const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
        fileName: file.pathname,
        compilerOptions: {
            jsx: ts.JsxEmit.ReactJSX,
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
            esModuleInterop: true,
        },
    });
    const exports = {};
    const resolve = id => {
        if (id === "next-intl") return nextIntlMock;
        if (!id.startsWith(".") && id in mocks) return mocks[id];
        if (id.startsWith(".")) {
            const dep = new URL(id, file);
            const local = "./" + dep.pathname.split("/ui/").at(-1);
            if (local in mocks) return mocks[local];
            if (existsSync(new URL(dep.href + ".tsx")))
                return load(local, mocks);
            if (existsSync(new URL(dep.href + ".ts")))
                return load(local, mocks, "ts");
        }
        if (
            id === "react" ||
            id === "react/jsx-runtime" ||
            id === "lucide-react"
        )
            return require(id);
        throw Error("Missing test dependency: " + id);
    };
    new Function("exports", "require", outputText)(exports, resolve);
    return exports;
}

const noop = () => null;
const controls = {
    "next-intl": nextIntlMock,
    "@/components/ui/input": { Input: "input" },
    "@/components/ui/label": { Label: "label" },
    "@/lib/utils": { cn: () => "" },
    "@/lib/money": { formatEtb: String },
    "@/domains/payments/ui/BankTransferCapture": noop,
};
const payments = load("RoomPaymentFields", controls);

export { load, controls, payments, act, h, createRoot, noop, window };
