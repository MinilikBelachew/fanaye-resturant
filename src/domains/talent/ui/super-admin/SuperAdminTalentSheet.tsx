"use client";

import { Camera, Trash2, Upload, X } from "lucide-react";
import type {
    TalentAvailability,
    TalentProfileStatus,
    TalentRoleCategory,
} from "@/context/services/talentApi";
import { filePublicUrl } from "@/domains/catalog/application/mapAdminMenu";
import { TALENT_AVAILABILITIES, TALENT_ROLE_CATEGORIES } from "../TalentShared";
import type { SuperAdminTalentState } from "./useSuperAdminTalent";

export function SuperAdminTalentSheet({
    tState,
}: {
    tState: SuperAdminTalentState;
}) {
    if (!tState.sheetOpen) return null;
    const { t, editing } = tState;

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
            <div
                className="fixed inset-0"
                onClick={() => tState.setSheetOpen(false)}
            />
            <div className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-border bg-card shadow-2xl">
                <div className="flex items-start justify-between border-b border-border px-6 py-4">
                    <div>
                        <h2 className="text-lg font-semibold text-foreground">
                            {editing
                                ? t("sheet.editTitle")
                                : t("sheet.addTitle")}
                        </h2>
                        <p className="text-xs text-muted-foreground">
                            {editing
                                ? t("sheet.editSubtitle")
                                : t("sheet.addSubtitle")}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => tState.setSheetOpen(false)}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <form
                    onSubmit={e => void tState.handleSaveProfile(e)}
                    className="flex flex-1 flex-col overflow-y-auto px-6 py-5"
                >
                    <div className="flex-1 space-y-4">
                        <div>
                            <label className="mb-1.5 block text-xs font-medium text-foreground">
                                {t("sheet.photoLabel")}
                            </label>
                            {tState.photoUrl ? (
                                <div className="group relative h-44 w-full overflow-hidden rounded-2xl border border-border bg-muted">
                                    <img
                                        src={
                                            filePublicUrl(tState.photoUrl) ??
                                            tState.photoUrl
                                        }
                                        alt={t("sheet.photoPreviewAlt")}
                                        className="h-full w-full object-cover"
                                    />
                                    <div className="absolute inset-x-3 bottom-3 flex items-center justify-end gap-2">
                                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-background/90 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-xs transition hover:bg-background">
                                            <Upload className="h-3.5 w-3.5" />
                                            <span>
                                                {tState.isUploadingPhoto
                                                    ? t("sheet.uploading")
                                                    : t("sheet.changePhoto")}
                                            </span>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                disabled={
                                                    tState.isUploadingPhoto
                                                }
                                                onChange={e =>
                                                    void tState.handlePhotoChange(
                                                        e,
                                                    )
                                                }
                                                className="hidden"
                                            />
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                tState.setPhotoUrl("")
                                            }
                                            className="inline-flex items-center gap-1 rounded-xl bg-rose-600/90 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-rose-600"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            <span>
                                                {t("sheet.removePhoto")}
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <label className="flex h-36 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-muted/30 px-4 text-center transition hover:border-primary/50 hover:bg-muted/50">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                                        <Camera className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-foreground">
                                            {tState.isUploadingPhoto
                                                ? t("sheet.uploadingPhoto")
                                                : t("sheet.uploadClick")}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                                            {t("sheet.photoFormats")}
                                        </p>
                                    </div>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        disabled={tState.isUploadingPhoto}
                                        onChange={e =>
                                            void tState.handlePhotoChange(e)
                                        }
                                        className="hidden"
                                    />
                                </label>
                            )}
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-foreground">
                                {t("sheet.fullNameLabel")}
                            </label>
                            <input
                                type="text"
                                required
                                value={tState.fullName}
                                onChange={e =>
                                    tState.setFullName(e.target.value)
                                }
                                placeholder={t("sheet.fullNamePlaceholder")}
                                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-foreground">
                                    {t("sheet.phoneLabel")}
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={tState.phone}
                                    onChange={e =>
                                        tState.setPhone(e.target.value)
                                    }
                                    placeholder="+2519..."
                                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium text-foreground">
                                    {t("sheet.emailLabel")}
                                </label>
                                <input
                                    type="email"
                                    value={tState.email}
                                    onChange={e =>
                                        tState.setEmail(e.target.value)
                                    }
                                    placeholder="name@email.com"
                                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-foreground">
                                    {t("sheet.categoryLabel")}
                                </label>
                                <select
                                    value={tState.roleCategory}
                                    onChange={e =>
                                        tState.setRoleCategory(
                                            e.target
                                                .value as TalentRoleCategory,
                                        )
                                    }
                                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                >
                                    {TALENT_ROLE_CATEGORIES.map(k => (
                                        <option key={k} value={k}>
                                            {t(`roles.${k}`)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium text-foreground">
                                    {t("sheet.roleTitleLabel")}
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={tState.roleTitle}
                                    onChange={e =>
                                        tState.setRoleTitle(e.target.value)
                                    }
                                    placeholder={t(
                                        "sheet.roleTitlePlaceholder",
                                    )}
                                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-foreground">
                                    {t("sheet.locationLabel")}
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={tState.location}
                                    onChange={e =>
                                        tState.setLocation(e.target.value)
                                    }
                                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium text-foreground">
                                    {t("sheet.yearsExpLabel")}
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    required
                                    value={tState.yearsExperience}
                                    onChange={e =>
                                        tState.setYearsExperience(
                                            Number(e.target.value),
                                        )
                                    }
                                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                />
                            </div>
                        </div>

                        <div
                            className={editing ? "grid grid-cols-2 gap-3" : ""}
                        >
                            <div>
                                <label className="mb-1 block text-xs font-medium text-foreground">
                                    {t("sheet.availabilityLabel")}
                                </label>
                                <select
                                    value={tState.availability}
                                    onChange={e =>
                                        tState.setAvailability(
                                            e.target
                                                .value as TalentAvailability,
                                        )
                                    }
                                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                >
                                    {TALENT_AVAILABILITIES.map(k => (
                                        <option key={k} value={k}>
                                            {t(`availability.${k}`)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {editing ? (
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-foreground">
                                        {t("sheet.statusLabel")}
                                    </label>
                                    <select
                                        value={tState.profileStatus}
                                        onChange={e =>
                                            tState.setProfileStatus(
                                                e.target
                                                    .value as TalentProfileStatus,
                                            )
                                        }
                                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                    >
                                        <option value="AVAILABLE">
                                            {t("profileStatus.AVAILABLE")}
                                        </option>
                                        <option value="IN_PROCESS">
                                            {t("profileStatus.IN_PROCESS")}
                                        </option>
                                        <option value="HIRED">
                                            {t("profileStatus.HIRED")}
                                        </option>
                                        <option value="ARCHIVED">
                                            {t("profileStatus.ARCHIVED")}
                                        </option>
                                    </select>
                                </div>
                            ) : null}
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-foreground">
                                {t("sheet.skillsLabel")}
                            </label>
                            <input
                                type="text"
                                value={tState.skillsText}
                                onChange={e =>
                                    tState.setSkillsText(e.target.value)
                                }
                                placeholder={t("sheet.skillsPlaceholder")}
                                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-medium text-foreground">
                                {t("sheet.bioLabel")}
                            </label>
                            <textarea
                                rows={3}
                                value={tState.bio}
                                onChange={e => tState.setBio(e.target.value)}
                                placeholder={t("sheet.bioPlaceholder")}
                                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                            />
                        </div>
                    </div>

                    <div className="mt-6 flex justify-end gap-2 border-t border-border pt-4">
                        <button
                            type="button"
                            onClick={() => tState.setSheetOpen(false)}
                            className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
                        >
                            {t("sheet.cancel")}
                        </button>
                        <button
                            type="submit"
                            disabled={tState.isCreating || tState.isSaving}
                            className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                        >
                            {tState.isCreating || tState.isSaving
                                ? t("sheet.saving")
                                : t("sheet.saveCandidate")}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
