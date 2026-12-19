import type { ReactNode } from "react";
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
                "mx-auto w-full max-w-6xl min-w-0 space-y-4 sm:space-y-6",
                className,
            )}
        >
            {children}
        </div>
    );
}
