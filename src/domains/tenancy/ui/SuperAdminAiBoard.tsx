"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
    AlertTriangle,
    ArrowUp,
    Bot,
    Building2,
    Check,
    ChevronDown,
    ChevronUp,
    Copy,
    Database,
    FileText,
    RotateCcw,
    ShieldCheck,
    Sparkles,
    Terminal,
    Wallet,
} from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import {
    type SuperAdminAiMessage,
    useAskSuperAdminAiMutation,
    useGetSuperAdminTenantOptionsQuery,
} from "@/context/services/superAdminApi";
import { cn } from "@/lib/utils";

interface ChatEntry extends SuperAdminAiMessage {
    id: string;
    toolsUsed?: string[];
    toolRounds?: number;
    scopedTenantName?: string;
    createdAt: Date;
    isError?: boolean;
}

function renderInline(text: string): React.ReactNode[] {
    const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
    return tokens.map((part, idx) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
            return (
                <strong key={idx} className="font-semibold text-foreground">
                    {part.slice(2, -2)}
                </strong>
            );
        }
        if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
            return (
                <code
                    key={idx}
                    className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[11.5px] text-foreground"
                >
                    {part.slice(1, -1)}
                </code>
            );
        }
        return <Fragment key={idx}>{part}</Fragment>;
    });
}

function parseTableRow(line: string): string[] {
    const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
    return trimmed.split("|").map(cell => cell.trim());
}

function isSeparatorRow(line: string): boolean {
    const cells = parseTableRow(line);
    return (
        cells.length > 0 &&
        cells.every(cell => /^:?-{2,}:?$/.test(cell.replace(/\s+/g, "")))
    );
}

/** Lightweight safe Markdown block renderer supporting tables, lists, headings, and code blocks. */
function MarkdownMessage({ content }: { content: string }) {
    const lines = content.split(/\r?\n/);
    const nodes: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
        const line = lines[i];

        // Code block
        if (line.trim().startsWith("```")) {
            const codeLines: string[] = [];
            i += 1;
            while (i < lines.length && !lines[i].trim().startsWith("```")) {
                codeLines.push(lines[i]);
                i += 1;
            }
            i += 1;
            nodes.push(
                <pre
                    key={`code-${i}`}
                    className="my-2 overflow-x-auto rounded-xl border border-hairline bg-secondary/70 p-3 font-mono text-[11.5px] text-foreground"
                >
                    {codeLines.join("\n")}
                </pre>,
            );
            continue;
        }

        // Markdown table
        if (
            line.includes("|") &&
            i + 1 < lines.length &&
            lines[i + 1].includes("|") &&
            isSeparatorRow(lines[i + 1])
        ) {
            const headers = parseTableRow(line);
            i += 2;
            const rows: string[][] = [];
            while (
                i < lines.length &&
                lines[i].includes("|") &&
                lines[i].trim()
            ) {
                rows.push(parseTableRow(lines[i]));
                i += 1;
            }
            nodes.push(
                <div
                    key={`tbl-${i}`}
                    className="my-2.5 overflow-x-auto rounded-xl border border-hairline bg-background"
                >
                    <table className="w-full text-left text-[12px]">
                        <thead className="border-b border-hairline bg-secondary/60 text-[11px] font-semibold uppercase tracking-wide text-slate-gray">
                            <tr>
                                {headers.map((h, idx) => (
                                    <th
                                        key={idx}
                                        className="px-3 py-2 whitespace-nowrap"
                                    >
                                        {renderInline(h)}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-hairline">
                            {rows.map((r, rIdx) => (
                                <tr
                                    key={rIdx}
                                    className="hover:bg-secondary/30"
                                >
                                    {headers.map((_, cIdx) => (
                                        <td
                                            key={cIdx}
                                            className="px-3 py-2 align-top text-foreground"
                                        >
                                            {renderInline(r[cIdx] ?? "")}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>,
            );
            continue;
        }

        // Heading
        const hMatch = line.match(/^(#{1,3})\s+(.+)$/);
        if (hMatch) {
            const level = hMatch[1].length;
            nodes.push(
                <p
                    key={`h-${i}`}
                    className={cn(
                        "mt-3 mb-1 font-semibold text-foreground first:mt-0",
                        level === 1
                            ? "text-[15px]"
                            : level === 2
                              ? "text-[14px]"
                              : "text-[13px]",
                    )}
                >
                    {renderInline(hMatch[2])}
                </p>,
            );
            i += 1;
            continue;
        }

        // Bullet or numbered list block
        if (/^\s*([-*•]|\d+\.)\s+/.test(line)) {
            const ordered = /^\s*\d+\./.test(line);
            const items: string[] = [];
            while (i < lines.length && /^\s*([-*•]|\d+\.)\s+/.test(lines[i])) {
                items.push(lines[i].replace(/^\s*([-*•]|\d+\.)\s+/, ""));
                i += 1;
            }
            const ListTag = ordered ? "ol" : "ul";
            nodes.push(
                <ListTag
                    key={`list-${i}`}
                    className={cn(
                        "my-1.5 space-y-1 pl-5 text-[13px] leading-relaxed text-foreground/90",
                        ordered ? "list-decimal" : "list-disc",
                    )}
                >
                    {items.map((item, idx) => (
                        <li key={idx}>{renderInline(item)}</li>
                    ))}
                </ListTag>,
            );
            continue;
        }

        if (!line.trim()) {
            i += 1;
            continue;
        }

        nodes.push(
            <p
                key={`p-${i}`}
                className="my-1.5 text-[13px] leading-relaxed text-foreground/90 first:mt-0 last:mb-0"
            >
                {renderInline(line)}
            </p>,
        );
        i += 1;
    }

    return <div className="min-w-0">{nodes}</div>;
}

export default function SuperAdminAiBoard() {
    const t = useTranslations("superAdmin.ai");
    const [selectedTenantId, setSelectedTenantId] = useState<string>("");
    const [input, setInput] = useState("");
    const [entries, setEntries] = useState<ChatEntry[]>([]);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>(
        {},
    );

    const bottomRef = useRef<HTMLDivElement | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);

    const { data: tenantsRes } = useGetSuperAdminTenantOptionsQuery();
    const [askAi, { isLoading }] = useAskSuperAdminAiMutation();

    const tenants = useMemo(() => tenantsRes?.data ?? [], [tenantsRes?.data]);
    const selectedTenant = useMemo(
        () => tenants.find(item => item.id === selectedTenantId),
        [tenants, selectedTenantId],
    );

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [entries, isLoading]);

    const starterPrompts = useMemo(() => {
        const target = selectedTenant?.name || "Abebe";
        return [
            {
                icon: Sparkles,
                title: t("promptDailySalesTitle"),
                prompt: t("promptDailySales", { name: target }),
            },
            {
                icon: Wallet,
                title: t("promptMismatchTitle"),
                prompt: t("promptMismatch", { name: target }),
            },
            {
                icon: FileText,
                title: t("promptLogsTitle"),
                prompt: t("promptLogs"),
            },
            {
                icon: Database,
                title: t("promptPlatformSummaryTitle"),
                prompt: t("promptPlatformSummary"),
            },
            {
                icon: AlertTriangle,
                title: t("promptErrorsTitle"),
                prompt: t("promptErrors"),
            },
            {
                icon: Building2,
                title: t("promptInventoryTitle"),
                prompt: t("promptInventory", { name: target }),
            },
        ];
    }, [selectedTenant?.name, t]);

    async function sendMessage(rawText?: string) {
        const text = (rawText ?? input).trim();
        if (!text || isLoading) return;

        const history: SuperAdminAiMessage[] = entries
            .filter(e => !e.isError)
            .slice(-10)
            .map(e => ({ role: e.role, content: e.content }));

        const userMsg: ChatEntry = {
            id: `u-${Date.now()}`,
            role: "user",
            content: text,
            scopedTenantName: selectedTenant?.name,
            createdAt: new Date(),
        };

        setEntries(prev => [...prev, userMsg]);
        if (!rawText) setInput("");

        try {
            const res = await askAi({
                message: text,
                history,
                ...(selectedTenantId ? { tenantId: selectedTenantId } : {}),
            }).unwrap();

            setEntries(prev => [
                ...prev,
                {
                    id: `a-${Date.now()}`,
                    role: "assistant",
                    content: res.reply,
                    toolsUsed: res.toolsUsed,
                    toolRounds: res.toolRounds,
                    createdAt: new Date(),
                },
            ]);
        } catch (err: unknown) {
            const errObj = err as { data?: { message?: string | string[] } };
            const msg = Array.isArray(errObj?.data?.message)
                ? errObj.data.message.join(", ")
                : errObj?.data?.message || t("errorReply");
            setEntries(prev => [
                ...prev,
                {
                    id: `e-${Date.now()}`,
                    role: "assistant",
                    content: msg,
                    isError: true,
                    createdAt: new Date(),
                },
            ]);
        }
    }

    function copyText(id: string, content: string) {
        if (typeof navigator === "undefined") return;
        navigator.clipboard?.writeText(content);
        setCopiedId(id);
        setTimeout(
            () => setCopiedId(prev => (prev === id ? null : prev)),
            2000,
        );
    }

    return (
        <div className="flex h-[calc(100svh-12rem)] min-h-[540px] flex-col overflow-hidden rounded-2xl border border-hairline bg-card shadow-xs">
            {/* Top Context Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-surface-ivory/60 px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-xl border border-hairline bg-background text-foreground">
                        <Bot className="size-4.5 text-brand" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-[14px] font-semibold text-foreground">
                                {t("consoleTitle")}
                            </h2>
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                <ShieldCheck className="size-3" />
                                {t("readOnlyBadge")}
                            </span>
                        </div>
                        <p className="text-[11px] text-slate-gray">
                            {t("consoleSubtitle")}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                        aria-label={t("scopeLabel")}
                        value={selectedTenantId}
                        onChange={e => setSelectedTenantId(e.target.value)}
                        className="h-9 max-w-[230px] rounded-xl border border-hairline bg-background px-3 text-[12px] font-medium text-foreground outline-none focus:border-foreground/30"
                    >
                        <option value="">{t("allRestaurants")}</option>
                        {tenants.map(tenant => (
                            <option key={tenant.id} value={tenant.id}>
                                {tenant.name}
                            </option>
                        ))}
                    </select>

                    {entries.length > 0 ? (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEntries([])}
                            className="h-9 gap-1.5 rounded-xl text-[12px]"
                        >
                            <RotateCcw className="size-3.5" />
                            <span>{t("clearChat")}</span>
                        </Button>
                    ) : null}
                </div>
            </div>

            {/* Chat Thread Viewport */}
            <div className="app-scroll flex-1 overflow-y-auto px-4 py-5 sm:px-6">
                {entries.length === 0 ? (
                    <div className="mx-auto flex max-w-3xl flex-col items-center justify-center py-6 text-center">
                        <div className="flex size-12 items-center justify-center rounded-2xl border border-hairline bg-secondary/70 text-brand">
                            <Bot className="size-6" />
                        </div>
                        <h3 className="mt-4 text-[18px] font-semibold tracking-tight text-foreground">
                            {t("emptyHeading")}
                        </h3>
                        <p className="mt-1.5 max-w-xl text-[13px] text-slate-gray">
                            {t("emptyBody")}
                        </p>

                        <div className="mt-6 grid w-full gap-2.5 text-left sm:grid-cols-2">
                            {starterPrompts.map(card => {
                                const Icon = card.icon;
                                return (
                                    <button
                                        key={card.title}
                                        type="button"
                                        onClick={() =>
                                            void sendMessage(card.prompt)
                                        }
                                        className="group flex items-start gap-3 rounded-xl border border-hairline bg-background p-3.5 text-left transition-colors hover:border-foreground/25 hover:bg-secondary/40"
                                    >
                                        <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-card text-slate-gray group-hover:text-brand">
                                            <Icon className="size-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[12.5px] font-semibold text-foreground">
                                                {card.title}
                                            </p>
                                            <p className="mt-0.5 line-clamp-2 text-[11.5px] text-slate-gray">
                                                {card.prompt}
                                            </p>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    <div className="mx-auto max-w-4xl space-y-4">
                        {entries.map(msg =>
                            msg.role === "user" ? (
                                <div key={msg.id} className="flex justify-end">
                                    <div className="max-w-[85%] space-y-1 rounded-2xl rounded-br-md bg-foreground px-4 py-2.5 text-[13px] text-background sm:max-w-[75%]">
                                        {msg.scopedTenantName ? (
                                            <p className="text-[10px] font-medium opacity-70">
                                                {msg.scopedTenantName}
                                            </p>
                                        ) : null}
                                        <p className="whitespace-pre-wrap leading-relaxed">
                                            {msg.content}
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div
                                    key={msg.id}
                                    className="flex items-start gap-3"
                                >
                                    <div
                                        className={cn(
                                            "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl border",
                                            msg.isError
                                                ? "border-destructive-border bg-destructive-soft text-destructive"
                                                : "border-hairline bg-secondary/70 text-brand",
                                        )}
                                    >
                                        <Bot className="size-4" />
                                    </div>
                                    <div
                                        className={cn(
                                            "min-w-0 flex-1 rounded-2xl rounded-tl-md border px-4 py-3",
                                            msg.isError
                                                ? "border-destructive-border bg-destructive-soft/50 text-destructive"
                                                : "border-hairline bg-background",
                                        )}
                                    >
                                        <MarkdownMessage
                                            content={msg.content}
                                        />

                                        {!msg.isError ? (
                                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-2 text-[11px] text-slate-gray">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {msg.toolsUsed &&
                                                    msg.toolsUsed.length > 0 ? (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setExpandedTools(
                                                                    prev => ({
                                                                        ...prev,
                                                                        [msg.id]:
                                                                            !prev[
                                                                                msg
                                                                                    .id
                                                                            ],
                                                                    }),
                                                                )
                                                            }
                                                            className="inline-flex items-center gap-1 rounded-full border border-hairline bg-card px-2.5 py-0.5 font-mono text-[10.5px] text-slate-gray hover:text-foreground"
                                                        >
                                                            <Terminal className="size-3 text-brand" />
                                                            <span>
                                                                {t(
                                                                    "toolsUsedCount",
                                                                    {
                                                                        count: msg
                                                                            .toolsUsed
                                                                            .length,
                                                                    },
                                                                )}
                                                            </span>
                                                            {expandedTools[
                                                                msg.id
                                                            ] ? (
                                                                <ChevronUp className="size-3" />
                                                            ) : (
                                                                <ChevronDown className="size-3" />
                                                            )}
                                                        </button>
                                                    ) : null}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        copyText(
                                                            msg.id,
                                                            msg.content,
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 hover:bg-secondary hover:text-foreground"
                                                >
                                                    {copiedId === msg.id ? (
                                                        <>
                                                            <Check className="size-3 text-emerald-600" />
                                                            <span>
                                                                {t("copied")}
                                                            </span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Copy className="size-3" />
                                                            <span>
                                                                {t("copy")}
                                                            </span>
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        ) : null}

                                        {expandedTools[msg.id] &&
                                        msg.toolsUsed?.length ? (
                                            <div className="mt-2 flex flex-wrap gap-1.5">
                                                {msg.toolsUsed.map(toolName => (
                                                    <span
                                                        key={toolName}
                                                        className="rounded-md border border-hairline bg-card px-2 py-0.5 font-mono text-[10.5px] text-slate-gray"
                                                    >
                                                        {toolName}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : null}
                                    </div>
                                </div>
                            ),
                        )}

                        {isLoading ? (
                            <div className="flex items-start gap-3">
                                <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl border border-hairline bg-secondary/70 text-brand">
                                    <RestorchSpinner className="size-4" />
                                </div>
                                <div className="rounded-2xl rounded-tl-md border border-hairline bg-background px-4 py-3 text-[12.5px] text-slate-gray">
                                    {t("analyzing")}
                                </div>
                            </div>
                        ) : null}
                        <div ref={bottomRef} />
                    </div>
                )}
            </div>

            {/* Bottom Composer */}
            <div className="border-t border-hairline bg-surface-ivory/50 px-4 py-3 sm:px-6">
                {entries.length > 0 ? (
                    <div className="mx-auto mb-2 flex max-w-4xl items-center gap-1.5 overflow-x-auto pb-1 whitespace-nowrap">
                        {starterPrompts.slice(0, 4).map(chip => (
                            <button
                                key={chip.title}
                                type="button"
                                disabled={isLoading}
                                onClick={() => void sendMessage(chip.prompt)}
                                className="rounded-full border border-hairline bg-background px-2.5 py-1 text-[11px] font-medium text-slate-gray transition-colors hover:border-foreground/30 hover:text-foreground disabled:opacity-50"
                            >
                                {chip.title}
                            </button>
                        ))}
                    </div>
                ) : null}

                <form
                    onSubmit={e => {
                        e.preventDefault();
                        void sendMessage();
                    }}
                    className="mx-auto flex max-w-4xl items-end gap-2 rounded-2xl border border-hairline bg-background p-2 focus-within:border-foreground/30"
                >
                    <textarea
                        ref={textareaRef}
                        rows={1}
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={e => {
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                void sendMessage();
                            }
                        }}
                        placeholder={
                            selectedTenant
                                ? t("inputPlaceholderScoped", {
                                      name: selectedTenant.name,
                                  })
                                : t("inputPlaceholderAll")
                        }
                        className="max-h-32 min-h-[38px] flex-1 resize-none bg-transparent px-2 py-2 text-[13px] text-foreground placeholder:text-slate-gray focus:outline-none"
                    />
                    <Button
                        type="submit"
                        size="icon"
                        disabled={!input.trim() || isLoading}
                        aria-label={t("send")}
                        className="size-9 shrink-0 rounded-xl bg-foreground text-background hover:bg-foreground/90 disabled:opacity-40"
                    >
                        <ArrowUp className="size-4" />
                    </Button>
                </form>

                <p className="mx-auto mt-1.5 max-w-4xl text-center text-[10.5px] text-slate-gray">
                    {t("footerNote")}
                </p>
            </div>
        </div>
    );
}
