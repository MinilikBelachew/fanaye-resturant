"use client";

import dynamic from "next/dynamic";
import { RestorchLoader } from "@/components/common/RestorchLoader";

/**
 * Code-split FreshPrepEmbedBoard (~189KB) off the owner fresh-prep route.
 */
const FreshPrepEmbedBoard = dynamic(
    () =>
        import("./portals/FreshPrepEmbedBoard").then(m => ({
            default: m.FreshPrepEmbedBoard,
        })),
    {
        ssr: false,
        loading: () => (
            <div className="flex min-h-[40vh] items-center justify-center py-16">
                <RestorchLoader size="md" />
            </div>
        ),
    },
);

export default FreshPrepEmbedBoard;
