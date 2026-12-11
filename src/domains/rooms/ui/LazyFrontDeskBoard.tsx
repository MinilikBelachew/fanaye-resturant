"use client";

import dynamic from "next/dynamic";
import { RestorchLoader } from "@/components/common/RestorchLoader";

const FrontDeskBoard = dynamic(() => import("./FrontDeskBoard"), {
    ssr: false,
    loading: () => (
        <div className="flex min-h-[40vh] items-center justify-center py-16">
            <RestorchLoader size="md" />
        </div>
    ),
});

export default FrontDeskBoard;
