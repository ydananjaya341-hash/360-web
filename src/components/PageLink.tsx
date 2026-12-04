import React from 'react';
import { resolvePublicSitePath } from '../utils/cmsHelpers';
import { navigateWithTransition } from '../utils/navigationTransition';

export interface PageLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string;
}

const EXTERNAL_OR_HASH_RE = /^(https?:\/\/|mailto:|tel:|#)/i;

/**
 * Multi-page navigation link targeting separate HTML entry points (/about, /brands, /news, etc.).
 * Intercepts normal left-clicks on internal pages to play the signature 360 Management
 * crimson loader transition smoothly before loading the target page HTML.
 */
export const PageLink: React.FC<PageLinkProps> = ({
  to,
  onClick,
  target,
  download,
  children,
  ...rest
}) => {
  const resolved = resolvePublicSitePath(to);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) {
      onClick(e);
    }
    if (e.defaultPrevented) return;

    // Preserve browser-native behavior for modifier clicks, new tabs, downloads, external links, and hashes
    if (
      EXTERNAL_OR_HASH_RE.test(resolved) ||
      target === '_blank' ||
      download !== undefined ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }

    e.preventDefault();
    navigateWithTransition(resolved);
  };

  return (
    <a href={resolved} target={target} download={download} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
};
