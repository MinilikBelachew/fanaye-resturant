"use client";

import { ArrowUpRight, Building2, Search } from "lucide-react";
import type { TalentRequestStatus } from "@/context/services/talentApi";
import { Link } from "@/i18n/navigation";
import {
    ALLOWED_TALENT_REQUEST_TRANSITIONS,
    TALENT_REQUEST_STATUS_LABELS_AM,
    TALENT_REQUEST_STATUS_META,
    TalentPagination,
    TalentRequestStatusBadge,
} from "../TalentShared";
import type { SuperAdminTalentState } from "./useSuperAdminTalent";

export function SuperAdminTalentRequestsTab({
    tState,
}: {
    tState: SuperAdminTalentState;
}) {
    const { isAm, reqData, isLoadingReq } = tState;
    const requests = reqData?.items ?? [];
    const reqCounts = reqData?.counts;

    return (
        <>
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="text"
                        value={tState.reqSearch}
                        onChange={e => {
                            tState.setReqSearch(e.target.value);
                            tState.setReqPage(1);
                        }}
                        placeholder={
                            isAm
                                ? "በሬስቶራንት ወይም ባለሙያ ስም ፈልግ..."
                                : "Search restaurant or candidate..."
                        }
                        className="w-full rounded-lg border border-border bg-background py-2 pr-3 pl-9 text-sm text-foreground outline-none focus:border-primary"
                    />
                </div>
                <div className="flex flex-wrap gap-1.5">
                    {(
                        [
                            "ALL",
                            "CONTACTED",
                            "INTERVIEWING",
                            "HIRED",
                            "CANCELLED",
                        ] as const
                    ).map(st => (
                        <button
                            key={st}
                            type="button"
                            onClick={() => {
                                tState.setReqStatus(st);
                                tState.setReqPage(1);
                            }}
                            className={`rounded-lg border px-3 py-1 text-xs font-medium ${
                                tState.reqStatus === st
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-background text-muted-foreground hover:bg-muted"
                            }`}
                        >
                            {st === "ALL"
                                ? isAm
                                    ? "ሁሉም"
                                    : "All"
                                : isAm
                                  ? TALENT_REQUEST_STATUS_LABELS_AM[st]
                                  : TALENT_REQUEST_STATUS_META[st].label}{" "}
                            ({reqCounts ? reqCounts[st] : 0})
                        </button>
                    ))}
                </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3 font-medium">
                                    {isAm
                                        ? "ሬስቶራንት እና ባለሙያ"
                                        : "Restaurant & Candidate"}
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    {isAm ? "ሙያ እና አድራሻ" : "Role & Location"}
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    {isAm ? "ሁኔታ" : "Status"}
                                </th>
                                <th className="px-4 py-3 text-right font-medium">
                                    {isAm ? "ዝርዝር" : "Details"}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {isLoadingReq ? (
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="px-4 py-10 text-center text-muted-foreground"
                                    >
                                        {isAm
                                            ? "ጥያቄዎችን በመጫን ላይ..."
                                            : "Loading requests..."}
                                    </td>
                                </tr>
                            ) : requests.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="px-4 py-10 text-center text-muted-foreground"
                                    >
                                        {isAm
                                            ? "እስካሁን ምንም የቅጥር ጥያቄ የለም።"
                                            : "No hire or contact requests yet."}
                                    </td>
                                </tr>
                            ) : (
                                requests.map(r => {
                                    const nextLegal =
                                        ALLOWED_TALENT_REQUEST_TRANSITIONS[
                                            r.status
                                        ] ?? [];
                                    return (
                                        <tr
                                            key={r.id}
                                            className="hover:bg-muted/30"
                                        >
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                    <Building2 className="h-3.5 w-3.5" />
                                                    <span>
                                                        {r.tenantName ??
                                                            (isAm
                                                                ? "ሬስቶራንት"
                                                                : "Restaurant")}
                                                    </span>
                                                </div>
                                                <div className="mt-0.5 font-medium text-foreground">
                                                    {r.talentProfile.fullName}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-xs">
                                                <div className="text-foreground">
                                                    {r.talentProfile.roleTitle}
                                                </div>
                                                <div className="text-muted-foreground">
                                                    {r.talentProfile.location}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                {nextLegal.length > 0 ? (
                                                    <select
                                                        value={r.status}
                                                        onChange={e =>
                                                            void tState.handleReqStatusChange(
                                                                r.id,
                                                                e.target
                                                                    .value as TalentRequestStatus,
                                                            )
                                                        }
                                                        className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground"
                                                    >
                                                        <option
                                                            value={r.status}
                                                        >
                                                            {isAm
                                                                ? TALENT_REQUEST_STATUS_LABELS_AM[
                                                                      r.status
                                                                  ]
                                                                : TALENT_REQUEST_STATUS_META[
                                                                      r.status
                                                                  ].label}
                                                        </option>
                                                        {nextLegal.map(st => (
                                                            <option
                                                                key={st}
                                                                value={st}
                                                            >
                                                                →{" "}
                                                                {isAm
                                                                    ? TALENT_REQUEST_STATUS_LABELS_AM[
                                                                          st
                                                                      ]
                                                                    : TALENT_REQUEST_STATUS_META[
                                                                          st
                                                                      ].label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                ) : (
                                                    <TalentRequestStatusBadge
                                                        status={r.status}
                                                    />
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <Link
                                                    href={`/super-admin/talent/requests/${r.id}`}
                                                    className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                                                >
                                                    <span>
                                                        {isAm
                                                            ? "ይመልከቱ"
                                                            : "View"}
                                                    </span>
                                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                                </Link>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
                <TalentPagination
                    page={reqData?.page ?? tState.reqPage}
                    limit={reqData?.limit ?? 10}
                    total={reqData?.total ?? 0}
                    totalPages={reqData?.totalPages ?? 1}
                    onPageChange={tState.setReqPage}
                />
            </div>
        </>
    );
}
