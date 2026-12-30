import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Images, Moon, Sun, Target, Volume2, VolumeX } from 'lucide-react';
import { LanguagePicker } from './Header';
import { readSound, saveSound, type SoundSetting } from './sound';
import { applyTheme, readTheme, saveTheme, type Theme } from './theme';
import { useWorkspace, type Panel } from './workspace';
import { Modal } from '../shared/Modal';
import type { StudySession } from '../shared/model';
import { DeckActions } from '../features/decks/DeckActions';
import { CardEditor } from '../features/decks/CardEditor';
import { Credits } from '../features/decks/Credits';

interface Props { panel: Panel; onBegin: (session: StudySession) => void }

export function Panels({ panel, onBegin }: Props) {
  const { t } = useTranslation();
  const { library, open, hasStorageError } = useWorkspace();
  const close = () => open(null);
  switch (panel.type) {
    case 'settings': return <Modal title={t('nav.settings')} onClose={close}>
      <div className="stack settings">
        <div className="row"><strong>{t('nav.language')}</strong><LanguagePicker isFull /></div>
        <ThemePicker />
        <SoundPicker />
        <button className="outline" onClick={() => open({ type: 'goal' })}>
          <Target />{t('home.goal')} · {t('common.cards', { count: library.goal })}
        </button>
        <p>{t('common.settingsHelp')}</p>
        <button className="outline" onClick={() => open({ type: 'credits' })}><Images />{t('common.photos')}</button>
        {hasStorageError ? <p className="warning" role="alert">{t('common.warning')}</p> : <>
          <strong>{t('common.storage')}</strong><p>{t('common.storageHelp')}</p>
        </>}
      </div>
    </Modal>;
    case 'goal': return <GoalForm />;
    case 'credits': return <Credits />;
    case 'replace': return <Modal title={t('study.replace')} onClose={close}>
      <p>{t('study.replaceHelp')}</p>
      <div className="form-actions">
        <button className="outline" onClick={close}>{t('common.cancel')}</button>
        <button className="primary" onClick={() => onBegin(panel.session)}>{t('study.confirmStart')}</button>
      </div>
    </Modal>;
    case 'cardForm': return <CardEditor deck={panel.deck} card={panel.card} />;
    case 'cardMenu': case 'deckMenu': case 'deckForm': case 'remove':
      return <DeckActions action={panel.type} deck={panel.deck} card={'card' in panel ? panel.card : undefined} />;
  }
}

const themeIcons: Record<Theme, typeof Sun> = { light: Sun, dark: Moon };

function ThemePicker() {
  const { t } = useTranslation();
  const [theme, setTheme] = useState<Theme>(readTheme);
  const options: { value: Theme; labelKey: string }[] = [
    { value: 'light', labelKey: 'common.themeLight' },
    { value: 'dark', labelKey: 'common.themeDark' },
  ];
  return <div className="settings-row" role="radiogroup" aria-label={t('common.theme')}>
    <span className="settings-row-label">{t('common.theme')}</span>
    <div className="segmented">
      {options.map(({ value, labelKey }) => {
        const Icon = themeIcons[value];
        return <button type="button" role="radio" aria-checked={theme === value} key={value}
          className="segment" onClick={() => { setTheme(value); saveTheme(value); applyTheme(value); }}>
          <Icon size={15} aria-hidden="true" />{t(labelKey)}
        </button>;
      })}
    </div>
  </div>;
}

const soundIcons: Record<SoundSetting, typeof Volume2> = { on: Volume2, off: VolumeX };

function SoundPicker() {
  const { t } = useTranslation();
  const [sound, setSound] = useState<SoundSetting>(readSound);
  const options: { value: SoundSetting; labelKey: string }[] = [
    { value: 'on', labelKey: 'common.soundOn' },
    { value: 'off', labelKey: 'common.soundOff' },
  ];
  return <div className="settings-row" role="radiogroup" aria-label={t('common.sound')}>
    <span className="settings-row-label">{t('common.sound')}</span>
    <div className="segmented">
      {options.map(({ value, labelKey }) => {
        const Icon = soundIcons[value];
        return <button type="button" role="radio" aria-checked={sound === value} key={value}
          className="segment" onClick={() => { setSound(value); saveSound(value); }}>
          <Icon size={15} aria-hidden="true" />{t(labelKey)}
        </button>;
      })}
    </div>
  </div>;
}

function GoalForm() {
  const { t } = useTranslation();
  const { library, open, update, isSaving } = useWorkspace();
  const [isInvalid, setInvalid] = useState(false);
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    const goal = Number(new FormData(event.currentTarget).get('goal'));
    if (!Number.isInteger(goal) || goal < 1 || goal > 999) return setInvalid(true);
    await update(previous => ({ ...previous, goal }));
    open(null);
  }
  return <Modal title={t('home.adjust')} onClose={() => open(null)}>
    <form className="stack" noValidate onSubmit={handleSubmit}>
      <label>{t('home.goalLabel')}
        <input name="goal" type="number" inputMode="numeric" defaultValue={library.goal}
          data-initial-focus min={1} max={999} aria-invalid={isInvalid} />
      </label>
      {isInvalid && <p role="alert">{t('home.goalRange')}</p>}
      <p>{t('home.goalHelp')}</p>
      <button className="primary" disabled={isSaving}>{t(isSaving ? 'common.saving' : 'common.save')}</button>
    </form>
  </Modal>;
}
