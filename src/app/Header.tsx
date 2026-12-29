import { Bookmark, ChevronDown, Flame, Globe2, House, Layers3, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { changeLocale, locales } from '../i18n';
import { getStreak } from '../features/study/progress';
import { useWorkspace } from './workspace';

const links = [
  { page: 'home', icon: House }, { page: 'library', icon: Layers3 }, { page: 'saved', icon: Bookmark },
];

export function LanguagePicker({ isFull = false }: { isFull?: boolean }) {
  const { t, i18n } = useTranslation();
  const { onLanguageSave } = useWorkspace();
  return <label className="language">
    <Globe2 />{isFull ? t('nav.locale') : i18n.language.toUpperCase()}<ChevronDown size={15} />
    <select aria-label={t('nav.language')} value={i18n.language}
      onChange={event => { void changeLocale(event.target.value).then(onLanguageSave); }}>
      {locales.map(locale => <option value={locale} lang={locale} key={locale}>
        {t('nav.locale', { lng: locale })}
      </option>)}
    </select>
  </label>;
}

export function Header({ page }: { page: string }) {
  const { t } = useTranslation();
  const { library, open } = useWorkspace();
  return <header className="site-header">
    <div className="shell header-inner">
      <a className="brand" href="#home" aria-label={t('nav.home')}>
        <img src={`${import.meta.env.BASE_URL}logo.svg`} width="40" height="40" alt="" />Fliply
      </a>
      <nav aria-label={t('nav.menu')} className={page === 'study' ? 'in-study' : ''}>
        {links.map(({ page: target, icon: Icon }) => <a key={target} href={'#' + target}
          aria-current={page === target ? 'page' : undefined}><Icon />{t(`nav.${target}`)}</a>)}
      </nav>
      <div className="tools">
        <button className="streak" title={t('nav.streakTitle')} onClick={() => open({ type: 'settings' })}>
          <Flame size={20} fill="currentColor" />{t('nav.streak', { count: getStreak(library.studiedByDate) })}
        </button>
        <LanguagePicker />
        <button className="icon" aria-label={t('nav.settings')} onClick={() => open({ type: 'settings' })}><Settings /></button>
      </div>
    </div>
  </header>;
}
