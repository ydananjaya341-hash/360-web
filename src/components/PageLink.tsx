import React from 'react';
import { resolvePublicSitePath } from '../utils/cmsHelpers';

export interface PageLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
}

/**
 * Standard document navigation anchor used for SEO-indexed pages, brands, and news articles,
 * resolving clean root-level paths (`/news`, `/brands/...`, `/about`, etc.) safely.
 */
export const PageLink: React.FC<PageLinkProps> = ({ to, children, ...rest }) => {
  return (
    <a href={resolvePublicSitePath(to)} {...rest}>
      {children}
    </a>
  );
};
