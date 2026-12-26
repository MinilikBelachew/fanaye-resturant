"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
    ChevronDown,
    ChevronsUpDown,
    ChevronUp,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import EmptyState from "@/components/custom/molecules/EmptyState";
import { cn } from "@/lib/utils";
import { RestorchLoader } from "@/components/common/RestorchLoader";
import { Inbox } from "lucide-react";

export interface DataTableColumn<T> {
    id: string;
    header: string;
    cell: (row: T) => ReactNode;
    sortValue?: (row: T) => string | number;
    hideable?: boolean;
    defaultHidden?: boolean;
    className?: string;
    headerClassName?: string;
    /** Prefer this column as the card title on mobile */
    cardPrimary?: boolean;
    /** Hide this field on mobile cards (still in table) */
    hideOnMobileCard?: boolean;
}

export interface DataTablePagination {
    page: number;
    totalPages: number;
    total: number;
    limit?: number;
    onPageChange: (page: number) => void;
}

export type SortState = { id: string; dir: "asc" | "desc" } | null;

export default function DataTable<T>({
    columns,
    data,
    rowKey,
    empty,
    loading = false,
    className,
    searchPlaceholder,
    searchText,
    searchQuery,
    onSearchChange,
    headerActions,
    pagination,
    serverSide = false,
    serverSort,
    onServerSort,
    showColumnToggle = true,
    rowClassName,
    onRowClick,
    /** Mobile (< md): card list. Tablet/desktop: table. Default on. */
    mobileCards = true,
}: {
    columns: DataTableColumn<T>[];
    data: T[];
    rowKey: (row: T) => string;
    empty?: ReactNode;
    loading?: boolean;
    className?: string;
    searchPlaceholder?: string | null;
    searchText?: (row: T) => string;
    searchQuery?: string;
    onSearchChange?: (query: string) => void;
    headerActions?: ReactNode;
    pagination?: DataTablePagination;
    serverSide?: boolean;
    serverSort?: SortState;
    onServerSort?: (value: SortState) => void;
    showColumnToggle?: boolean;
    rowClassName?: (row: T) => string | undefined;
    onRowClick?: (row: T) => void;
    mobileCards?: boolean;
}) {
    const tTable = useTranslations("dataTable");
    const tCommon = useTranslations("common");
    const resolvedEmpty = empty ?? tTable("noRows");
    const resolvedSearchPlaceholder =
        searchPlaceholder === undefined ? tCommon("search") : searchPlaceholder;
    const [internalQuery, setInternalQuery] = useState("");
    const isControlledSearch = searchQuery !== undefined;
    const query = isControlledSearch ? searchQuery : internalQuery;

    const [localSort, setSort] = useState<SortState>(null);
    const sort = onServerSort ? serverSort : localSort;
    const [hidden, setHidden] = useState<Record<string, boolean>>(() =>
        Object.fromEntries(
            columns
                .filter(column => column.defaultHidden)
                .map(column => [column.id, true]),
        ),
    );
    const [columnsOpen, setColumnsOpen] = useState(false);
    const columnsRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function onPointerDown(event: MouseEvent) {
            if (!columnsRef.current?.contains(event.target as Node)) {
                setColumnsOpen(false);
            }
        }
        document.addEventListener("mousedown", onPointerDown);
        return () => document.removeEventListener("mousedown", onPointerDown);
    }, []);

    const visibleColumns = columns.filter(column => !hidden[column.id]);

    const cardPrimaryColumn = useMemo(() => {
        const marked = visibleColumns.find(c => c.cardPrimary);
        return marked ?? visibleColumns[0] ?? null;
    }, [visibleColumns]);

    const cardDetailColumns = useMemo(
        () =>
            visibleColumns.filter(
                c => c.id !== cardPrimaryColumn?.id && !c.hideOnMobileCard,
            ),
        [visibleColumns, cardPrimaryColumn],
    );

    const preparedRows = useMemo(() => {
        if (serverSide) return data;
        const needle = query.trim().toLowerCase();
        const filtered = needle
            ? data.filter(row => {
                  const text =
                      searchText?.(row) ??
                      columns
                          .map(column => String(column.sortValue?.(row) ?? ""))
                          .join(" ");
                  return text.toLowerCase().includes(needle);
              })
            : data;
        if (!sort) return filtered;
        const column = columns.find(entry => entry.id === sort.id);
        if (!column?.sortValue) return filtered;
        return [...filtered].sort((a, b) => {
            const left = column.sortValue!(a);
            const right = column.sortValue!(b);
            const compared =
                typeof left === "number" && typeof right === "number"
                    ? left - right
                    : String(left).localeCompare(String(right), undefined, {
                          numeric: true,
                          sensitivity: "base",
                      });
            return sort.dir === "asc" ? compared : -compared;
        });
    }, [columns, data, query, searchText, serverSide, sort]);

    const clientPageSize =
        !serverSide && pagination?.limit && pagination.limit > 0
            ? pagination.limit
            : null;

    const clientTotalPages = clientPageSize
        ? Math.max(1, Math.ceil(preparedRows.length / clientPageSize))
        : (pagination?.totalPages ?? 1);

    const clientPage = Math.min(
        Math.max(1, pagination?.page ?? 1),
        clientTotalPages,
    );

    const rows = useMemo(() => {
        if (!clientPageSize) return preparedRows;
        const start = (clientPage - 1) * clientPageSize;
        return preparedRows.slice(start, start + clientPageSize);
    }, [clientPage, clientPageSize, preparedRows]);

    const resolvedPagination =
        pagination &&
        (clientPageSize
            ? {
                  ...pagination,
                  page: clientPage,
                  totalPages: clientTotalPages,
                  total: preparedRows.length,
              }
            : pagination);

    function toggleSort(column: DataTableColumn<T>) {
        if (!column.sortValue) return;
        const next: SortState =
            sort?.id !== column.id
                ? { id: column.id, dir: "asc" }
                : sort.dir === "asc"
                  ? { id: column.id, dir: "desc" }
                  : null;
        if (onServerSort) onServerSort(next);
        else setSort(next);
    }

    function toggleColumn(id: string) {
        setHidden(current => {
            const nextHidden = !current[id];
            const next = { ...current, [id]: nextHidden };
            const stillVisible = columns.some(column => !next[column.id]);
            return stillVisible ? next : current;
        });
    }

    const handleSearchChange = (val: string) => {
        if (onSearchChange) {
            onSearchChange(val);
        } else {
            setInternalQuery(val);
        }
    };

    const emptyIsLoading =
        typeof resolvedEmpty === "string" &&
        /loading|በመጫን/i.test(resolvedEmpty);
    const emptyContent = emptyIsLoading ? (
        <div className="flex justify-center py-2">
            <RestorchLoader size="sm" label={String(resolvedEmpty)} />
        </div>
    ) : typeof resolvedEmpty === "string" ? (
        <EmptyState compact icon={Inbox} title={resolvedEmpty} />
    ) : (
        resolvedEmpty
    );

    return (
        <div className={cn("space-y-3", className)}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-1 flex-wrap items-center gap-2.5">
                    {resolvedSearchPlaceholder ? (
                        <Input
                            value={query}
                            onChange={event =>
                                handleSearchChange(event.target.value)
                            }
                            placeholder={resolvedSearchPlaceholder}
                            className="h-9 w-full max-w-xs rounded-md bg-card"
                            aria-label={resolvedSearchPlaceholder}
                        />
                    ) : null}
                    {headerActions}
                </div>
                {showColumnToggle ? (
                    <div className="relative hidden md:block" ref={columnsRef}>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="rounded-md"
                            onClick={() => setColumnsOpen(open => !open)}
                        >
                            {tTable("columns")}
                            <ChevronDown className="size-4 opacity-60" />
                        </Button>
                        {columnsOpen ? (
                            <div className="absolute top-[calc(100%+8px)] right-0 z-40 w-52 rounded-md border border-hairline bg-card p-2 shadow-subtle">
                                {columns.map(column => {
                                    const hideable = column.hideable !== false;
                                    const checked = !hidden[column.id];
                                    return (
                                        <label
                                            key={column.id}
                                            className={cn(
                                                "flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px]",
                                                hideable
                                                    ? "cursor-pointer hover:bg-secondary"
                                                    : "cursor-not-allowed opacity-60",
                                            )}
                                        >
                                            <Checkbox
                                                checked={checked}
                                                disabled={!hideable}
                                                onCheckedChange={() => {
                                                    if (hideable) {
                                                        toggleColumn(column.id);
                                                    }
                                                }}
                                            />
                                            {column.header}
                                        </label>
                                    );
                                })}
                            </div>
                        ) : null}
                    </div>
                ) : null}
            </div>

            {/* Mobile cards — phones only */}
            {mobileCards ? (
                <div className="space-y-1.5 md:hidden">
                    {loading ? (
                        <div className="flex justify-center rounded-xl border border-hairline bg-card py-10">
                            <RestorchLoader
                                size="sm"
                                label={tTable("loadingRecords")}
                            />
                        </div>
                    ) : rows.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-hairline bg-card px-4 py-10 text-center text-[12px] text-slate-gray">
                            {emptyContent}
                        </div>
                    ) : (
                        rows.map(row => {
                            const clickable = Boolean(onRowClick);
                            const Wrapper = clickable ? "button" : "div";
                            return (
                                <Wrapper
                                    key={rowKey(row)}
                                    type={clickable ? "button" : undefined}
                                    className={cn(
                                        "w-full rounded-xl border border-hairline bg-card p-2.5 text-left shadow-2xs",
                                        clickable &&
                                            "transition-colors active:bg-secondary/50",
                                        rowClassName?.(row),
                                    )}
                                    onClick={
                                        onRowClick
                                            ? () => onRowClick(row)
                                            : undefined
                                    }
                                >
                                    {cardPrimaryColumn ? (
                                        <div className="text-[12px] font-normal text-foreground">
                                            {cardPrimaryColumn.cell(row)}
                                        </div>
                                    ) : null}
                                    {cardDetailColumns.length > 0 ? (
                                        <dl
                                            className={cn(
                                                "space-y-1.5",
                                                cardPrimaryColumn &&
                                                    "mt-2 border-t border-hairline pt-2",
                                            )}
                                        >
                                            {cardDetailColumns.map(column => (
                                                <div
                                                    key={column.id}
                                                    className="grid grid-cols-[minmax(0,38%)_minmax(0,62%)] items-start gap-2"
                                                >
                                                    <dt className="text-[10px] font-normal leading-snug text-slate-gray">
                                                        {column.header}
                                                    </dt>
                                                    <dd
                                                        className={cn(
                                                            "min-w-0 break-words text-right text-[11px] font-normal leading-snug text-foreground [overflow-wrap:anywhere]",
                                                            column.className,
                                                        )}
                                                    >
                                                        {column.cell(row)}
                                                    </dd>
                                                </div>
                                            ))}
                                        </dl>
                                    ) : null}
                                </Wrapper>
                            );
                        })
                    )}
                </div>
            ) : null}

            {/* Tablet + desktop table */}
            <div
                className={cn(
                    "overflow-x-auto rounded-[12px] border border-hairline bg-card",
                    mobileCards && "hidden md:block",
                )}
            >
                <Table className="min-w-[640px]">
                    <TableHeader className="bg-muted [&_tr]:hover:bg-muted">
                        <TableRow className="border-hairline hover:bg-muted">
                            {visibleColumns.map(column => {
                                const sortable =
                                    Boolean(column.sortValue) &&
                                    (!serverSide || Boolean(onServerSort));
                                const active = sort?.id === column.id;
                                return (
                                    <TableHead
                                        key={column.id}
                                        className={cn(
                                            "h-10 text-[11px] font-medium tracking-[0.06em] text-slate-gray uppercase",
                                            column.headerClassName,
                                        )}
                                    >
                                        {sortable ? (
                                            <button
                                                type="button"
                                                className="inline-flex items-center gap-1.5 hover:text-foreground"
                                                onClick={() =>
                                                    toggleSort(column)
                                                }
                                            >
                                                {column.header}
                                                {active &&
                                                sort?.dir === "asc" ? (
                                                    <ChevronUp className="size-3.5" />
                                                ) : active ? (
                                                    <ChevronDown className="size-3.5" />
                                                ) : (
                                                    <ChevronsUpDown className="size-3.5 opacity-50" />
                                                )}
                                            </button>
                                        ) : (
                                            column.header
                                        )}
                                    </TableHead>
                                );
                            })}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow className="hover:bg-transparent">
                                <TableCell
                                    colSpan={Math.max(visibleColumns.length, 1)}
                                    className="h-28 text-center"
                                >
                                    <div className="flex justify-center py-4">
                                        <RestorchLoader
                                            size="sm"
                                            label={tTable("loadingRecords")}
                                        />
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : rows.length === 0 ? (
                            <TableRow className="hover:bg-transparent">
                                <TableCell
                                    colSpan={Math.max(visibleColumns.length, 1)}
                                    className="h-24 text-center text-[12px] text-slate-gray"
                                >
                                    {emptyContent}
                                </TableCell>
                            </TableRow>
                        ) : (
                            rows.map(row => (
                                <TableRow
                                    key={rowKey(row)}
                                    className={cn(
                                        rowClassName?.(row),
                                        onRowClick &&
                                            "cursor-pointer hover:bg-secondary/40",
                                    )}
                                    onClick={
                                        onRowClick
                                            ? () => onRowClick(row)
                                            : undefined
                                    }
                                >
                                    {visibleColumns.map(column => (
                                        <TableCell
                                            key={column.id}
                                            className={cn(
                                                "py-2.5 text-[12px]",
                                                column.className,
                                            )}
                                        >
                                            {column.cell(row)}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {resolvedPagination && resolvedPagination.totalPages > 1 ? (
                <div className="flex items-center justify-between px-1 py-2 text-[11px] text-slate-gray">
                    <span>
                        {tTable("pageSummary", {
                            page: resolvedPagination.page,
                            totalPages: resolvedPagination.totalPages,
                            total: resolvedPagination.total,
                        })}
                    </span>
                    <div className="flex items-center gap-1.5">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={resolvedPagination.page <= 1}
                            onClick={() =>
                                resolvedPagination.onPageChange(
                                    resolvedPagination.page - 1,
                                )
                            }
                            className="h-7 gap-1 rounded-full px-2.5 text-[11px] font-normal"
                        >
                            <ChevronLeft className="size-3.5" />
                            <span>{tCommon("prev")}</span>
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={
                                resolvedPagination.page >=
                                resolvedPagination.totalPages
                            }
                            onClick={() =>
                                resolvedPagination.onPageChange(
                                    resolvedPagination.page + 1,
                                )
                            }
                            className="h-7 gap-1 rounded-full px-2.5 text-[11px] font-normal"
                        >
                            <span>{tCommon("next")}</span>
                            <ChevronRight className="size-3.5" />
                        </Button>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
