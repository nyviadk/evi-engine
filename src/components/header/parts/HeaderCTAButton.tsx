import { PrismicNextLink } from "@prismicio/next";
import {
  asLink,
  asLinkAttrs,
  type LinkField,
  type LinkResolverFunction,
} from "@prismicio/client";
import { is_link_filled } from "@/src/lib/prismic/links";
import { EviButton } from "@/src/components/ui/EviButton";
import { HeaderCTALink } from "@/src/components/header/parts/HeaderCTALink";

export type HeaderCTAButtonProps = {
  link: LinkField;
  /** Valgfrit: knappen går hertil på iPhone/iPad (fx App Store). */
  iosLink?: LinkField;
  /** Valgfrit: knappen går hertil på Android (fx Google Play). */
  androidLink?: LinkField;
  linkResolver: LinkResolverFunction;
  className?: string;
};

export function HeaderCTAButton({
  link,
  iosLink,
  androidLink,
  linkResolver,
  className,
}: HeaderCTAButtonProps): React.ReactElement | null {
  if (!is_link_filled(link)) return null;

  const ios = iosLink ? asLink(iosLink, { linkResolver }) : null;
  const android = androidLink ? asLink(androidLink, { linkResolver }) : null;
  const { href, target, rel } = asLinkAttrs(link, { linkResolver });

  return (
    <EviButton
      asChild
      variant="primary"
      appearance="solid"
      size="sm"
      className={className}
    >
      {(ios || android) && href ? (
        <HeaderCTALink href={href} ios={ios} android={android} target={target} rel={rel}>
          {link.text}
        </HeaderCTALink>
      ) : (
        <PrismicNextLink field={link} linkResolver={linkResolver} />
      )}
    </EviButton>
  );
}
