import type { ReactNode } from "react";
import { APP_CONTENT_MAX_CLASS } from "@/components/layout/contentWidth";
import { cn } from "@/lib/utils";

export default function DashboardFrame({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "mx-auto w-full min-w-0 space-y-4 sm:space-y-6",
                APP_CONTENT_MAX_CLASS,
                className,
            )}
        >
            {children}
        </div>
    );
}
