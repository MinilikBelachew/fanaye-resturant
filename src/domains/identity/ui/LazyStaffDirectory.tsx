"use client";

import dynamic from "next/dynamic";
import { RestorchLoader } from "@/components/common/RestorchLoader";

/**
 * Code-split StaffDirectory so staff routes stay light until opened.
 */
const StaffDirectory = dynamic(() => import("./StaffDirectory"), {
    ssr: false,
    loading: () => (
        <div className="flex min-h-[40vh] items-center justify-center py-16">
            <RestorchLoader size="md" />
        </div>
    ),
});

export default StaffDirectory;
