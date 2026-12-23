import assert from "node:assert/strict";

import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";

import ts from "typescript";

const require = createRequire(import.meta.url);
const source = new URL("../src/", import.meta.url);
const code = new Map();
function load(file, mocks, cache = new Map()) {
    const path = [".ts", ".tsx", "/index.ts"]
        .map(ext => new URL(file.href + ext))
        .find(existsSync);
    assert.ok(path, "Missing module " + file);
    if (cache.has(path.href)) return cache.get(path.href);
    if (!code.has(path.href))
        code.set(
            path.href,
            ts.transpileModule(readFileSync(path, "utf8"), {
                fileName: path.pathname,
                compilerOptions: {
                    jsx: ts.JsxEmit.ReactJSX,
                    module: ts.ModuleKind.CommonJS,
                    target: ts.ScriptTarget.ES2022,
                    esModuleInterop: true,
                },
            }).outputText,
        );
    const exports = {};
    cache.set(path.href, exports);
    function resolve(id) {
        if (id in mocks) return mocks[id];
        if (id.startsWith(".") || id.startsWith("@/"))
            return load(
                id.startsWith("@/")
                    ? new URL(id.slice(2), source)
                    : new URL(id, path),
                mocks,
                cache,
            );
        return require(id);
    }
    new Function("exports", "require", code.get(path.href))(exports, resolve);
    return exports;
}
export { load, source };
