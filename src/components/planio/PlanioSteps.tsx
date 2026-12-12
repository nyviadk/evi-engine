import { EviStack } from "@/src/components/layout/EviStack";
import { PlanioStar } from "@/src/components/planio/PlanioStar";
import { cn } from "@/src/lib/utils/cn";

/**
 * My Planios trin på en lodret stiplet sti: tal i primærfarven og stjernen som
 * mål på sidste trin. Linjen går fra mærke til mærke, så den stopper ved stjernen.
 */
function Root({
  className,
  ...props
}: React.ComponentProps<"ol">): React.ReactElement {
  return <ol data-slot="planio-steps" className={cn("m-0 list-none ps-0", className)} {...props} />;
}

export type PlanioStepProps = {
  /** Trinnets nummer, eller "star" for målet. */
  marker: number | "star";
  /** Sidste trin: ingen linje videre ned. */
  last?: boolean;
  children: React.ReactNode;
};

function Step({ marker, last = false, children }: PlanioStepProps): React.ReactElement {
  return (
    <li className={cn("relative grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-5", !last && "pb-7")}>
      {!last && (
        <span
          aria-hidden
          className="absolute top-12 bottom-1 left-[calc(1.375rem-1px)] border-l-2 border-dashed border-evi-primary/70"
        />
      )}
      <span aria-hidden className="grid size-11 place-items-center">
        {marker === "star" ? (
          <PlanioStar className="size-9 text-evi-primary" />
        ) : (
          <span className="grid size-11 place-items-center rounded-full bg-evi-primary text-lg font-bold text-evi-text-on-primary">
            {marker}
          </span>
        )}
      </span>
      <EviStack gap="xs" className="pt-2">
        {children}
      </EviStack>
    </li>
  );
}

export const PlanioSteps = Object.assign(Root, { Step });
