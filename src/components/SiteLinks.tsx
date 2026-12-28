import React from 'react';
import { getLocale } from '../i18n';
import { useTranslation } from '../i18n/useTranslation';
import { MOVED, OLD_ORIGIN } from '../site';

/** Whose app this is and what it keeps, at the foot of the pages a parent reads. */
export const SiteLinks: React.FC = () => {
  const t = useTranslation();
  const locale = getLocale();
  const links = [
    { label: t.siteFooter.privacy, href: `${MOVED ? OLD_ORIGIN : ''}/privacy?lang=${locale}` },
    { label: 'KHE.ee', href: `https://khe.ee/?lang=${locale}` },
    { label: 'GitHub', href: 'https://github.com/khelias/khe-study' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/kaido-henrik-elias/' },
  ];
  return (
    <footer className="mt-10 text-center text-[15px] text-ink-2">
      <nav aria-label={t.siteFooter.linksLabel} className="flex flex-wrap justify-center gap-x-1">
        {links.map(({ label, href }) => (
          <a
            key={label}
            href={href}
            className="inline-flex min-h-11 items-center justify-center px-2.5 underline underline-offset-4"
          >
            {label}
          </a>
        ))}
      </nav>
      <p>{t.siteFooter.hosting}</p>
    </footer>
  );
};
