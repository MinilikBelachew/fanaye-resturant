"use client";

import type { Config } from "@puckeditor/core";
import { FOODLY_SAMPLE_ITEMS } from "./config/FoodlyMenuSection";
import { menuBlock } from "./config/blockMenu";
import { layoutBlocks } from "./config/blocksLayout";
import { marketingAndInfoBlocks } from "./config/blocksMarketingInfo";
import { aboutAndMediaBlocks } from "./config/blocksMenuAbout";
import {
    SiteRenderContext,
    bindSiteRender,
    useSiteRender,
    type SiteRenderContextValue,
} from "./config/puckRenderContext";
import type { SiteSectionProps } from "./config/puckTypes";

export {
    FOODLY_SAMPLE_ITEMS,
    SiteRenderContext,
    bindSiteRender,
    useSiteRender,
    type SiteRenderContextValue,
    type SiteSectionProps,
};

export const sitePuckConfig = {
    components: {
        ...layoutBlocks,
        ...menuBlock,
        ...aboutAndMediaBlocks,
        ...marketingAndInfoBlocks,
    },
} as Config<SiteSectionProps>;
