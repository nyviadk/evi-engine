import { type Content } from "@prismicio/client";
import type { SliceComponentProps } from "@prismicio/react";

import { PlanioGetStartedLayout } from "@/src/components/planio/parts/PlanioGetStartedLayout";
import type { EviPageSliceContext } from "@/src/lib/prismic/slices";

/**
 * PlanioGetStarted — "Fra download til din første dag": trin på en stiplet sti
 * med butiksknapper og skærmbilleder (kun myplanio + evi-engine via
 * planio_-præfikset). Tynd dispatcher på variation (R4.2).
 */
export default function PlanioGetStarted({
  slice,
  index,
  context,
}: SliceComponentProps<
  Content.PlanioGetStartedSlice,
  EviPageSliceContext
>): React.ReactElement | null {
  switch (slice.variation) {
    case "default":
      return <PlanioGetStartedLayout slice={slice} index={index} context={context} />;
    default:
      return null;
  }
}
