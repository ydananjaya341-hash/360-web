import React from 'react';
import { Link } from 'react-router-dom';
import { resolvePublicSitePath } from '../utils/cmsHelpers';

export interface PageLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
}

const EXTERNAL_OR_HASH_RE = /^(https?:\/\/|mailto:|tel:|#)/i;

/**
 * Navigation link component that uses client-side React Router <Link> for internal pages
 * (preventing full-page reloads, splash-screen flashes, and scroll/render lag) while
 * keeping standard <a> tags for external URLs, mailto/tel links, and in-page hash anchors.
 */
export const PageLink: React.FC<PageLinkProps> = ({ to, children, ...rest }) => {
  const resolved = resolvePublicSitePath(to);

  if (EXTERNAL_OR_HASH_RE.test(resolved)) {
    return (
      <a href={resolved} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <Link to={resolved} {...rest}>
      {children}
    </Link>
  );
};
