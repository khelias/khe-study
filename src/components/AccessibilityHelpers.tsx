// Accessibility helpers - better accessibility
import React, { ReactNode, useEffect } from 'react';
import { useTranslation } from '../i18n/useTranslation';
import { useProfileText } from '../hooks/useProfileText';

// Keyboard navigation helper
// eslint-disable-next-line react-refresh/only-export-components
export const useKeyboardNavigation = (onEscape?: () => void, onEnter?: () => void): void => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && onEscape) {
        onEscape();
      }
      if (e.key === 'Enter' && onEnter && !e.shiftKey) {
        onEnter();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onEscape, onEnter]);
};

interface FocusTrapProps {
  /** What carries `data-first-focus` takes the focus at first, else the first control. */
  children: ReactNode;
  active?: boolean;
  className?: string;
}

const FocusTrap: React.FC<FocusTrapProps> = ({ children, active = true, className }) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  // Read at the first render, before a child can take the focus at mount.
  const [opener] = React.useState(() => document.activeElement);
  const restoring = React.useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!active || !container) return;
    // A re-run on the same trap (StrictMode) is no closing.
    restoring.current = false;

    // Looked up each time, since a dialog's controls come and go.
    const ends = (): [HTMLElement | undefined, HTMLElement | undefined] => {
      const controls = container.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      return [controls[0], controls[controls.length - 1]];
    };

    const handleTab = (e: KeyboardEvent): void => {
      if (e.key !== 'Tab') return;
      const [first, last] = ends();
      const [edge, opposite] = e.shiftKey ? [first, last] : [last, first];
      if (document.activeElement !== edge) return;
      e.preventDefault();
      opposite?.focus();
    };

    document.addEventListener('keydown', handleTab);
    (container.querySelector<HTMLElement>('[data-first-focus]') ?? ends()[0])?.focus();

    return () => {
      document.removeEventListener('keydown', handleTab);
      restoring.current = true;
      // Deferred: a trap or screen that took the focus in the same commit keeps it.
      queueMicrotask(() => {
        if (!restoring.current) return;
        const now = document.activeElement;
        const lost = !now || now === document.body || container.contains(now);
        if (lost && opener instanceof HTMLElement && opener.isConnected) {
          opener.focus({ preventScroll: true });
        }
      });
    };
  }, [active, opener]);

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
};

// Screen reader friendly message
interface ScreenReaderMessageProps {
  message: string;
  priority?: 'polite' | 'assertive';
}

const ScreenReaderMessage: React.FC<ScreenReaderMessageProps> = ({
  message,
  priority = 'polite',
}) => {
  return (
    <div className="sr-only" role="status" aria-live={priority} aria-atomic="true">
      {message}
    </div>
  );
};

// Skip to content link
interface SkipToContentProps {
  targetId?: string;
}

const SkipToContent: React.FC<SkipToContentProps> = ({ targetId = 'main-content' }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-ink focus:text-paper focus:rounded-lg focus:font-semibold"
    >
      {formatText(t.accessibility.skipToContent)}
    </a>
  );
};

export { FocusTrap, ScreenReaderMessage, SkipToContent };
