"use client";

import { BadgeCheck, MapPin, Pencil, Search } from "lucide-react";
import { filePublicUrl } from "@/domains/catalog/application/mapAdminMenu";
import {
    TALENT_AVAILABILITY_LABELS,
    TALENT_AVAILABILITY_LABELS_AM,
    TALENT_PROFILE_STATUS_LABELS_AM,
    TALENT_ROLE_LABELS,
    TALENT_ROLE_LABELS_AM,
    TalentPagination,
    TalentProfileStatusBadge,
} from "../TalentShared";
import type { SuperAdminTalentState } from "./useSuperAdminTalent";

export function SuperAdminTalentPoolTab({
    tState,
}: {
    tState: SuperAdminTalentState;
}) {
    const { isAm, poolData, isLoadingPool } = tState;
    const profiles = poolData?.items ?? [];

    return (
        <>
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="text"
                        value={tState.poolSearch}
                        onChange={e => {
                            tState.setPoolSearch(e.target.value);
                            tState.setPoolPage(1);
                        }}
                        placeholder={
                            isAm
                                ? "በስም፣ ሙያ፣ አድራሻ ፈልግ..."
                                : "Search name, role, location..."
                        }
                        className="w-full rounded-lg border border-border bg-background py-2 pr-3 pl-9 text-sm text-foreground outline-none focus:border-primary"
                    />
                </div>
                <div className="flex flex-wrap gap-1.5">
                    {(
                        [
                            "ALL",
                            "AVAILABLE",
                            "IN_PROCESS",
                            "HIRED",
                            "ARCHIVED",
                        ] as const
                    ).map(st => (
                        <button
                            key={st}
                            type="button"
                            onClick={() => {
                                tState.setPoolStatus(st);
                                tState.setPoolPage(1);
                            }}
                            className={`rounded-lg border px-3 py-1 text-xs font-medium ${
                                tState.poolStatus === st
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-background text-muted-foreground hover:bg-muted"
                            }`}
                        >
                            {st === "ALL"
                                ? isAm
                                    ? "ሁሉም"
                                    : "All"
                                : isAm
                                  ? TALENT_PROFILE_STATUS_LABELS_AM[st]
                                  : st}{" "}
                            ({poolData?.counts ? poolData.counts[st] : 0})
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
                                    {isAm ? "ባለሙያ" : "Candidate"}
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    {isAm ? "አድራሻ እና ልምድ" : "Location & Exp"}
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    {isAm ? "መገናኛ" : "Contact"}
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    {isAm ? "ሁኔታ" : "Status"}
                                </th>
                                <th className="px-4 py-3 text-right font-medium">
                                    {isAm ? "አስተካክል" : "Edit"}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {isLoadingPool ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-4 py-10 text-center text-muted-foreground"
                                    >
                                        {isAm
                                            ? "ባለሙያዎችን በመጫን ላይ..."
                                            : "Loading talent pool..."}
                                    </td>
                                </tr>
                            ) : profiles.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-4 py-10 text-center text-muted-foreground"
                                    >
                                        {isAm
                                            ? "እስካሁን ምንም የተመዘገበ ባለሙያ የለም።"
                                            : "No candidates yet. Click Add Talent to post one."}
                                    </td>
                                </tr>
                            ) : (
                                profiles.map(p => (
                                    <tr
                                        key={p.id}
                                        className="hover:bg-muted/30"
                                    >
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                {p.photoUrl ? (
                                                    <img
                                                        src={
                                                            filePublicUrl(
                                                                p.photoUrl,
                                                            ) ?? p.photoUrl
                                                        }
                                                        alt={p.fullName}
                                                        className="h-11 w-11 shrink-0 rounded-xl border border-border object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-primary-soft text-xs font-bold text-primary">
                                                        {p.fullName
                                                            .slice(0, 2)
                                                            .toUpperCase()}
                                                    </div>
                                                )}
                                                <div>
                                                    <div className="flex items-center gap-1 font-medium text-foreground">
                                                        <span>
                                                            {p.fullName}
                                                        </span>
                                                        {p.isVerified ? (
                                                            <BadgeCheck className="h-3.5 w-3.5 text-sky-500" />
                                                        ) : null}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {p.roleTitle} (
                                                        {isAm
                                                            ? TALENT_ROLE_LABELS_AM[
                                                                  p.roleCategory
                                                              ]
                                                            : TALENT_ROLE_LABELS[
                                                                  p.roleCategory
                                                              ]}
                                                        )
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs">
                                            <div className="flex items-center gap-1 text-foreground">
                                                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                                                {p.location}
                                            </div>
                                            <div className="mt-0.5 text-muted-foreground">
                                                {p.yearsExperience}{" "}
                                                {isAm ? "ዓመት" : "yrs"} •{" "}
                                                {isAm
                                                    ? TALENT_AVAILABILITY_LABELS_AM[
                                                          p.availability
                                                      ]
                                                    : TALENT_AVAILABILITY_LABELS[
                                                          p.availability
                                                      ]}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs">
                                            <div className="text-foreground">
                                                {p.phone}
                                            </div>
                                            {p.email ? (
                                                <div className="text-muted-foreground">
                                                    {p.email}
                                                </div>
                                            ) : null}
                                        </td>
                                        <td className="px-4 py-3">
                                            <TalentProfileStatusBadge
                                                status={p.status}
                                            />
                                            {p.hiredByTenantName ? (
                                                <div className="mt-1 text-[11px] text-muted-foreground">
                                                    {isAm ? "በ" : "by"}{" "}
                                                    {p.hiredByTenantName}
                                                </div>
                                            ) : null}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    tState.openEditSheet(p)
                                                }
                                                className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                                            >
                                                <Pencil className="h-3 w-3" />
                                                {isAm ? "አስተካክል" : "Edit"}
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <TalentPagination
                    page={poolData?.page ?? tState.poolPage}
                    limit={poolData?.limit ?? 12}
                    total={poolData?.total ?? 0}
                    totalPages={poolData?.totalPages ?? 1}
                    onPageChange={tState.setPoolPage}
                />
            </div>
        </>
    );
}
