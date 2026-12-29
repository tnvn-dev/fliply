import { useLayoutEffect, useId, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

interface Props {
  title: string;
  children: ReactNode;
  onClose: () => void;
  isWide?: boolean;
}

export function Modal({ title, children, onClose, isWide }: Props) {
  const { t } = useTranslation();
  const headingId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    element.querySelector<HTMLElement>('[data-initial-focus]')?.focus();
    return () => element.close();
  }, []);
  return <dialog ref={dialog} className={isWide ? 'wide' : ''} aria-labelledby={headingId}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="dialog-body">
      <div className="row dialog-top">
        <h2 id={headingId}>{title}</h2>
        <button type="button" aria-label={t('common.close')} className="icon" onClick={onClose}><X /></button>
      </div>
      {children}
    </div>
  </dialog>;
}
