import { ChevronDown } from "lucide-react";
import { cn } from "@/src/lib/utils/cn";
import { EviAccordionSummary } from "@/src/components/ui/EviAccordionSummary";

/**
 * EviAccordion — liste af native `<details>`-disclosures (tastatur + skærmlæser
 * gratis, samme filosofi som EviDrawer's native `<dialog>`). Åben/luk animeres via
 * `::details-content` i globals.css (progressivt: browsere uden support åbner/lukker
 * øjeblikkeligt — stadig fuldt funktionelt), og en egen `prefers-reduced-motion`-
 * regel slår animationen fra. Toggle er 100% native/ingen JS; kun `<summary>` bærer
 * en lille klient-handler ([[EviAccordionSummary]]) der undgår dobbeltklik-markering.
 *
 * @example
 * <EviAccordion>
 *   <EviAccordionItem summary={<EviRichText.Raw field={q} .../>}>
 *     <EviRichText field={a} .../>
 *   </EviAccordionItem>
 * </EviAccordion>
 */
export function EviAccordion({
  className,
  children,
  ...props
}: React.ComponentProps<"div">): React.ReactElement {
  return (
    <div
      data-slot="evi-accordion"
      className={cn("border-t border-current/10", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export type EviAccordionItemProps = Omit<
  React.ComponentProps<"details">,
  "title"
> & {
  /**
   * Klikbar overskrift (spørgsmålet). Kun tekst og overskrifter (fx
   * EviRichText.Raw med en h3), ingen div og intet interaktivt indhold.
   */
  summary: React.ReactNode;
};

export function EviAccordionItem({
  summary,
  className,
  children,
  ...props
}: EviAccordionItemProps): React.ReactElement {
  return (
    <details
      data-slot="evi-accordion-item"
      className={cn("border-b border-current/10", className)}
      {...props}
    >
      {/* <summary> må kun rumme tekst og overskrifter (ingen div), så pilen
          står absolut i højre side i stedet for i en flex-række. */}
      <EviAccordionSummary className="relative block cursor-pointer list-none py-5 pe-9 focus-visible:outline-2 focus-visible:outline-offset-2 [&_h3]:m-0 [&_h3]:text-base [&_h3]:leading-snug [&_h3]:font-semibold [&_h3]:tracking-[-0.01em] md:[&_h3]:text-lg [&::-webkit-details-marker]:hidden">
        {summary}
        <ChevronDown
          className="evi-accordion-chevron absolute inset-e-0 top-[calc(50%-0.625rem)] size-5"
          aria-hidden
        />
      </EviAccordionSummary>
      <div className="pb-5">{children}</div>
    </details>
  );
}
