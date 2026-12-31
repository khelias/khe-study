import React, { useEffect, useId, useRef, useState } from 'react';
import { AppModal, AppModalHeader } from './AppModal';

interface InlineConfirmProps {
  variant: 'confirm';
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Style the confirm button as a destructive action. */
  destructive?: boolean;
  /** The buttons one over the other, for a label that says a whole sentence. */
  stacked?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

interface InlineInputProps {
  variant: 'input';
  title: string;
  message?: string;
  placeholder?: string;
  initialValue?: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}

type InlinePromptProps = InlineConfirmProps | InlineInputProps;

export const InlinePrompt: React.FC<InlinePromptProps> = (props) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState<string>(
    props.variant === 'input' ? (props.initialValue ?? '') : '',
  );

  useEffect(() => {
    if (props.variant === 'input') inputRef.current?.focus();
  }, [props.variant]);

  const titleId = useId();
  const messageId = useId();

  const handleSubmit = (event: React.FormEvent): void => {
    event.preventDefault();
    if (props.variant === 'input') {
      const trimmed = value.trim();
      if (!trimmed) return;
      props.onConfirm(trimmed);
    } else {
      props.onConfirm();
    }
  };

  const confirmClasses =
    props.variant === 'confirm' && props.destructive ? 'ui-btn-bad' : 'ui-btn-primary';

  const disabled = props.variant === 'input' && !value.trim();
  const stacked = props.variant === 'confirm' && props.stacked;

  return (
    <AppModal labelledBy={titleId} onClose={props.onCancel} size="sm" scrollable={stacked}>
      <AppModalHeader
        title={props.title}
        titleId={titleId}
        onClose={props.onCancel}
        closeLabel={props.cancelLabel}
      />
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5">
        {props.message && (
          <p id={messageId} className="text-[17px] text-ink-2">
            {props.message}
          </p>
        )}
        {props.variant === 'input' && (
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={props.placeholder}
            className="min-h-13 w-full rounded-full border-2 border-rule-strong bg-surface px-5 text-lg text-ink placeholder:text-muted"
            maxLength={40}
            autoComplete="off"
            aria-labelledby={props.message ? messageId : titleId}
          />
        )}
        <div className={`flex gap-2.5 ${stacked ? 'flex-col-reverse' : ''}`}>
          <button type="button" onClick={props.onCancel} className="ui-btn flex-1 px-3">
            {props.cancelLabel}
          </button>
          <button
            type="submit"
            disabled={disabled}
            className={`ui-btn flex-1 px-3 ${confirmClasses}`}
          >
            {props.confirmLabel}
          </button>
        </div>
      </form>
    </AppModal>
  );
};
