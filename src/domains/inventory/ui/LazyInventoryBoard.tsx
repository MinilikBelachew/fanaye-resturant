"use client";

import dynamic from "next/dynamic";
import { RestorchLoader } from "@/components/common/RestorchLoader";

/**
 * Code-split InventoryBoard (~177KB) so inventory routes don't inflate the initial JS.
 */
const InventoryBoard = dynamic(() => import("./board/InventoryBoard"), {
    ssr: false,
    loading: () => (
        <div className="flex min-h-[40vh] items-center justify-center py-16">
            <RestorchLoader size="md" />
        </div>
    ),
});

export default InventoryBoard;
