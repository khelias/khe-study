import React, { useState } from 'react';
import { Check, ClipboardPaste, Copy, EllipsisVertical, Share, SquarePlus } from 'lucide-react';
import { AppModal, AppModalHeader } from '../../components/shared';
import { useTranslation } from '../../i18n/useTranslation';
import { leaveForOldProgress } from '../../move/detour';
import { copyableSave } from '../../move/merge';
import { askToInstall, useInstallWay } from '../../offline/install';
import { OpenRow } from './OpenRow';

const Step: React.FC<{ icon: typeof Share; children: React.ReactNode }> = ({
  icon: Icon,
  children,
}) => (
  <li className="ui-row flex items-start gap-4 py-4">
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sunken">
      <Icon size={24} aria-hidden />
    </span>
    <div className="min-w-0 flex-1 self-center">{children}</div>
  </li>
);

/** Safari keeps the app's storage apart from its own, so what was played goes along by hand. */
const SafariSteps: React.FC = () => {
  const { install } = useTranslation().parent;
  const [save] = useState(copyableSave);
  const [copied, setCopied] = useState<boolean | null>(null);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      {save !== null && (
        <Step icon={Copy}>
          <p>{install.progress}</p>
          <button type="button" onClick={() => void copy(save)} className="ui-btn mt-3 bg-sunken">
            {copied && <Check size={20} strokeWidth={3} aria-hidden />}
            <span aria-live="polite">{copied ? install.copied : install.copy}</span>
          </button>
          <p role="status" className="text-[15px] text-ink-2 [&:not(:empty)]:mt-2">
            {copied === false && install.copyFailed}
          </p>
        </Step>
      )}
      <Step icon={Share}>{install.share}</Step>
      <Step icon={SquarePlus}>{install.add}</Step>
      {save !== null && <Step icon={ClipboardPaste}>{install.paste}</Step>}
    </>
  );
};

/** Left in the tab before the trip to the old address, so the steps are open on the way back. */
const OPEN_KEY = 'lallipall_install_open';

/** How to put the app on this device's home screen; not there once it is. */
export const InstallRow: React.FC = () => {
  const t = useTranslation();
  const { install } = t.parent;
  const way = useInstallWay();
  const [open, setOpen] = useState(() => sessionStorage.getItem(OPEN_KEY) !== null);
  if (!way) return null;

  const press = () => {
    // The installed app cannot fetch what is still at the old address, so it is brought here first.
    sessionStorage.setItem(OPEN_KEY, '1');
    if (leaveForOldProgress()) return;
    if (way !== 'ask') return setOpen(true);
    sessionStorage.removeItem(OPEN_KEY);
    void askToInstall();
  };
  const close = () => {
    sessionStorage.removeItem(OPEN_KEY);
    setOpen(false);
  };

  return (
    <>
      <OpenRow label={install.open} value={install.why} onClick={press} />
      {open && (
        <AppModal labelledBy="install-title" onClose={close}>
          <AppModalHeader
            title={install.open}
            titleId="install-title"
            onClose={close}
            closeLabel={t.common.close}
          />
          <ol className="px-5 pb-5">
            {way === 'safari' ? (
              <SafariSteps />
            ) : (
              <>
                <Step icon={EllipsisVertical}>{install.menu}</Step>
                <Step icon={SquarePlus}>{install.menuAdd}</Step>
              </>
            )}
          </ol>
        </AppModal>
      )}
    </>
  );
};
