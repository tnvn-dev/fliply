import { useTranslation } from 'react-i18next';
import { useWorkspace } from '../../app/workspace';
import { Modal } from '../../shared/Modal';
import { getDeckName } from '../../shared/model';
import { PhotoCredit } from '../../shared/PhotoCredit';
import { catalog, coversByTopicId, photos } from './catalog';

export function Credits() {
  const { t, i18n } = useTranslation();
  const { open } = useWorkspace();
  return <Modal title={t('common.photos')} onClose={() => open(null)} isWide>
    <div className="credits stack">
      <h3>{t('credits.ipa')}</h3>
      <p>{t('credits.ipaSource')}</p>
      <div className="inline">
        <a href="https://github.com/open-dict-data/ipa-dict#credits" target="_blank" rel="noreferrer">ipa-dict</a>
        <a href="https://github.com/lingz/cmudict-ipa" target="_blank" rel="noreferrer">cmudict-ipa</a>
        <a href="https://www.speech.cs.cmu.edu/cgi-bin/cmudict" target="_blank" rel="noreferrer">CMUdict</a>
        <a href={import.meta.env.BASE_URL + 'ipa-licenses.txt'} target="_blank" rel="noreferrer">{t('credits.ipaLicenses')}</a>
      </div>
      <p>{t('credits.edited')}</p>
      <p>{t('credits.sameLicense')}</p>
      <h3>{t('credits.covers')}</h3>
      {catalog.map(deck => {
        const cover = coversByTopicId.get(deck.id);
        return cover && <div className="cover-credit" key={deck.id}>
          <strong>{getDeckName(deck, i18n.language)}</strong>
          <PhotoCredit photo={cover} />
        </div>;
      })}
      <h3>{t('credits.photos')}</h3>
      {photos.map(photo => <div key={photo.id}>
        <strong>{photo.descriptions[i18n.language] ?? photo.descriptions.vi}</strong>
        <PhotoCredit photo={photo} />
      </div>)}
    </div>
  </Modal>;
}
