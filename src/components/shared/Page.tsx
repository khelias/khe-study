import React, { useLayoutEffect, useRef } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router-dom';
import { useTranslation } from '../../i18n/useTranslation';
import { SiteLinks } from '../SiteLinks';
import { BackLink } from './BackLink';

interface PageProps {
  title: string;
  /** Where its arrow leads, when that is not home. */
  back?: { to: string; label: string };
  /** Beside the title. */
  action?: React.ReactNode;
  /** The links at the foot, for the pages a parent reads. */
  links?: boolean;
  wide?: boolean;
  /** Coming back to the page finds it scrolled as it was left. */
  keepsPlace?: boolean;
  children: React.ReactNode;
}

/** How far each page that keeps its place was scrolled when it was left. */
const places = new Map<string, number>();

/** A page of cards on the ground colour, with the way home at its top. */
export const Page: React.FC<PageProps> = ({
  title,
  back,
  action,
  links,
  wide = false,
  keepsPlace = false,
  children,
}) => {
  const t = useTranslation();
  const { pathname } = useLocation();
  const cameBack = useNavigationType() === NavigationType.Pop;
  const pageRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const page = pageRef.current;
    if (!keepsPlace || !page) return;
    if (cameBack) page.scrollTop = places.get(pathname) ?? 0;
    return () => {
      places.set(pathname, page.scrollTop);
    };
  }, [keepsPlace, cameBack, pathname]);
  return (
    <div ref={pageRef} className="app-bg h-full overflow-y-auto overscroll-contain">
      <div
        className={`mx-auto w-full px-[max(1rem,env(safe-area-inset-left),env(safe-area-inset-right))] pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-[calc(1rem+env(safe-area-inset-top))] ${wide ? 'max-w-5xl' : 'max-w-2xl'}`}
      >
        <header className="mb-6 flex items-center gap-3">
          <BackLink to={back?.to} label={back?.label ?? t.gameScreen.returnToMenu} />
          <h1 className="ui-title min-w-0 flex-1 truncate pb-1">{title}</h1>
          {action}
        </header>
        {children}
        {links && <SiteLinks />}
      </div>
    </div>
  );
};
