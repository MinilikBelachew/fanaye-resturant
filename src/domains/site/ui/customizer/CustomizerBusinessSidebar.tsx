"use client";

import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { TemplateCustomizerState } from "./useTemplateCustomizer";

export function CustomizerBusinessSidebar({
    state,
}: {
    state: TemplateCustomizerState;
}) {
    const t = useTranslations("websiteStudio");
    const { profile, setProfile } = state;

    return (
        <div className="space-y-3">
            <p className="text-[10px] font-normal text-muted-foreground">
                {t("sharedInfoHint")}
            </p>
            <div>
                <Label className="text-[11px] font-normal text-muted-foreground">
                    {t("shortTagline")}
                </Label>
                <Input
                    value={profile.tagline ?? ""}
                    onChange={e =>
                        setProfile(p => ({ ...p, tagline: e.target.value }))
                    }
                    placeholder={t("shortTaglinePlaceholder")}
                    className="mt-1 h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                />
            </div>
            <div>
                <Label className="text-[11px] font-normal text-muted-foreground">
                    {t("restaurantStory")}
                </Label>
                <Textarea
                    rows={3}
                    value={profile.story ?? ""}
                    onChange={e =>
                        setProfile(p => ({ ...p, story: e.target.value }))
                    }
                    className="mt-1 text-[11px] font-normal sm:text-xs"
                />
            </div>
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <Label className="text-[11px] font-normal text-muted-foreground">
                        {t("phone")}
                    </Label>
                    <Input
                        value={profile.phone ?? ""}
                        onChange={e =>
                            setProfile(p => ({ ...p, phone: e.target.value }))
                        }
                        className="mt-1 h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                    />
                </div>
                <div>
                    <Label className="text-[11px] font-normal text-muted-foreground">
                        {t("email")}
                    </Label>
                    <Input
                        value={profile.email ?? ""}
                        onChange={e =>
                            setProfile(p => ({ ...p, email: e.target.value }))
                        }
                        className="mt-1 h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                    />
                </div>
            </div>
            <div>
                <Label className="text-[11px] font-normal text-muted-foreground">
                    {t("address")}
                </Label>
                <Input
                    value={profile.address ?? ""}
                    onChange={e =>
                        setProfile(p => ({ ...p, address: e.target.value }))
                    }
                    className="mt-1 h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                />
            </div>
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <Label className="text-[11px] font-normal text-muted-foreground">
                        {t("city")}
                    </Label>
                    <Input
                        value={profile.city ?? ""}
                        onChange={e =>
                            setProfile(p => ({ ...p, city: e.target.value }))
                        }
                        className="mt-1 h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                    />
                </div>
                <div>
                    <Label className="text-[11px] font-normal text-muted-foreground">
                        {t("hours")}
                    </Label>
                    <Input
                        value={profile.hours ?? ""}
                        onChange={e =>
                            setProfile(p => ({ ...p, hours: e.target.value }))
                        }
                        className="mt-1 h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                    />
                </div>
            </div>
            <div className="pt-2 border-t border-border space-y-2">
                <Label className="text-[11px] font-normal text-muted-foreground">
                    {t("socialLinks")}
                </Label>
                <Input
                    placeholder={t("instagramUrl")}
                    value={profile.instagram ?? ""}
                    onChange={e =>
                        setProfile(p => ({ ...p, instagram: e.target.value }))
                    }
                    className="h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                />
                <Input
                    placeholder={t("telegramUrl")}
                    value={profile.telegram ?? ""}
                    onChange={e =>
                        setProfile(p => ({ ...p, telegram: e.target.value }))
                    }
                    className="h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                />
                <Input
                    placeholder={t("tiktokUrl")}
                    value={profile.tiktok ?? ""}
                    onChange={e =>
                        setProfile(p => ({ ...p, tiktok: e.target.value }))
                    }
                    className="h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                />
            </div>
        </div>
    );
}
