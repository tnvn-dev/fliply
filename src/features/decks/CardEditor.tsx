import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ImagePlus, Images, Search, Upload } from 'lucide-react';
import { useWorkspace } from '../../app/workspace';
import { createId } from '../../shared/identifier';
import { Modal } from '../../shared/Modal';
import { PhotoView } from '../../shared/PhotoView';
import type { Card, Deck } from '../../shared/model';
import { catalog, photos } from './catalog';
import { compressPhoto } from './compress-photo';
import { saveCard } from './library';
import './editor.css';

interface Selection { imageId: string; blob?: Blob }
const PARTS_OF_SPEECH = [
  'n', 'adj', 'v', 'adv', 'phrase', 'prep', 'phr v',
  'adj & adv', 'adj & n', 'adj & v', 'adv & n', 'n & v', 'v & n', 'other',
];
const PHOTO_PAGE_SIZE = 12;

function Gallery({ onSelect }: { onSelect: (id: string) => void }) {
  const { t, i18n } = useTranslation();
  const { cards } = useWorkspace();
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PHOTO_PAGE_SIZE);
  const labelsById = new Map(photos.map(photo => [photo.id, Object.values(photo.descriptions).join(' ')]));
  for (const card of [...catalog.flatMap(deck => deck.cards), ...cards]) {
    if (card.imageId && (labelsById.has(card.imageId) || card.imageId.startsWith('photo-'))) {
      const words = `${card.word} ${card.meaningVi}`;
      labelsById.set(card.imageId, `${labelsById.get(card.imageId) ?? ''} ${words}`);
    }
  }
  const matches = [...labelsById].filter(([, label]) => label.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="gallery stack">
    <label className="search"><Search />
      <input type="search" value={query} aria-label={t('editor.photoSearch')} placeholder={t('editor.photoSearch')}
        onChange={event => { setQuery(event.target.value); setVisibleCount(PHOTO_PAGE_SIZE); }}
        onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} />
    </label>
    {!matches.length && <p>{t('editor.noPhotos')}</p>}
    <div className="gallery-grid">
      {matches.slice(0, visibleCount).map(([id]) => {
        const photo = photos.find(item => item.id === id);
        const description = photo?.descriptions[i18n.language] || photo?.descriptions.vi
          || t('editor.cardImage', { word: cards.find(card => card.imageId === id)?.word });
        return <button type="button" key={id} aria-label={description} title={description} onClick={() => onSelect(id)}>
          <PhotoView imageId={id} alt="" isThumbnail />
        </button>;
      })}
    </div>
    {visibleCount < matches.length && <button type="button" className="soft"
      onClick={() => setVisibleCount(visibleCount + PHOTO_PAGE_SIZE)}>{t('library.showMore')}</button>}
  </div>;
}

export function CardEditor({ deck, card }: { deck: Deck; card?: Card }) {
  const { t } = useTranslation();
  const { update, open, store, isSaving } = useWorkspace();
  const upload = useRef<HTMLInputElement>(null);
  const [selection, setSelection] = useState<Selection>({ imageId: card?.imageId ?? '' });
  const [isGalleryOpen, setGalleryOpen] = useState(false);
  const [isProcessing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const close = () => open(null);

  function selectPhoto(next: Selection) {
    setSelection(next);
    setGalleryOpen(false);
    setError('');
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    event.currentTarget.value = '';
    setGalleryOpen(false);
    setProcessing(true);
    try {
      const blob = await compressPhoto(file);
      selectPhoto({ imageId: createId('photo'), blob });
    } catch {
      setError('editor.imageFailed');
    } finally { setProcessing(false); }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || isProcessing) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const read = (key: string) => String(fields.get(key) ?? '').trim();
    for (const field of ['word', 'meaningVi']) {
      if (!read(field)) {
        setError('common.required');
        form.querySelector<HTMLInputElement>(`[name="${field}"]`)?.focus();
        return;
      }
    }
    if (!selection.imageId) return setError('editor.imageRequired');
    const nextCard: Card = {
      id: card?.id ?? createId('card'), imageId: selection.imageId,
      word: read('word'), meaningVi: read('meaningVi'), partOfSpeech: read('partOfSpeech'),
      ipa: read('ipa'), example: read('example'), translation: read('translation'),
    };
    if (selection.blob) store.stagePhoto(selection.imageId, selection.blob);
    await update(previous => saveCard(previous, deck.id, nextCard));
    close();
  }

  return <Modal title={t(card ? 'common.editCard' : 'decks.add')} onClose={close} isWide>
    <form noValidate className="stack card-editor" onSubmit={handleSubmit}>
      <div className="field-pair">
        <label>{t('editor.word')}<input name="word" lang="en" required data-initial-focus defaultValue={card?.word} /></label>
        <label>{t('editor.meaning')}<input name="meaningVi" lang="vi" required defaultValue={card?.meaningVi} /></label>
      </div>
      <fieldset>
        <legend>{t('editor.image')}</legend>
        <div className="photo-picker">
          <div className="preview">{selection.imageId ? <PhotoView {...selection} alt={t('editor.photoPreview')} /> : <ImagePlus />}</div>
          <div className="picker-actions">
            <button type="button" className="outline" disabled={isProcessing} onClick={() => upload.current?.click()}>
              <Upload />{t(isProcessing ? 'editor.processing' : 'editor.upload')}
            </button>
            <input type="file" ref={upload} hidden accept="image/jpeg,image/png,image/webp" onChange={handleUpload} />
            <button type="button" className="soft" disabled={isProcessing} aria-expanded={isGalleryOpen}
              onClick={() => setGalleryOpen(!isGalleryOpen)}><Images />{t('editor.gallery')}</button>
          </div>
        </div>
        {isGalleryOpen && <Gallery onSelect={imageId => selectPhoto({ imageId })} />}
      </fieldset>
      <label>{t('editor.ipa')}<input name="ipa" lang="en" spellCheck={false}
        defaultValue={card?.ipa} placeholder={t('editor.optional')} /></label>
      <label>{t('editor.pos')}
        <select name="partOfSpeech" defaultValue={card?.partOfSpeech ?? ''}>
          <option value="">{t('editor.optional')}</option>
          {PARTS_OF_SPEECH.map(value => <option key={value} value={value}>{t(`pos.${value}`)}</option>)}
          {card?.partOfSpeech && !PARTS_OF_SPEECH.includes(card.partOfSpeech)
            && <option value={card.partOfSpeech}>{card.partOfSpeech}</option>}
        </select>
      </label>
      <div className="field-pair">
        <label>{t('editor.example')}<textarea name="example" lang="en" defaultValue={card?.example} placeholder={t('editor.optional')} /></label>
        <label>{t('editor.translation')}<textarea name="translation" lang="vi" defaultValue={card?.translation} placeholder={t('editor.optional')} /></label>
      </div>
      {error && <p role="alert">{t(error)}</p>}
      <div className="form-actions">
        <button type="button" className="outline" onClick={close}>{t('common.cancel')}</button>
        <button type="submit" className="primary" disabled={isProcessing || isSaving}>{t(isSaving ? 'common.saving' : 'common.save')}</button>
      </div>
    </form>
  </Modal>;
}
