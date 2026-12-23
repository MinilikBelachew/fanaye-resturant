import { existsSync } from "node:fs";
import { after } from "node:test";
import { readFileSync } from "node:fs";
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
    "@/components/ui/input": { Input: "input" },
    "@/components/ui/label": { Label: "label" },
    "@/lib/utils": { cn: () => "" },
    "@/lib/money": { formatEtb: String },
    "@/domains/payments/ui/BankTransferCapture": noop,
};
const payments = load("RoomPaymentFields", controls);

export { load, controls, payments, act, h, createRoot, noop, window };
