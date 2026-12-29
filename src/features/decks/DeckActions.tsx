import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { navigate, useWorkspace } from '../../app/workspace';
import { createId } from '../../shared/identifier';
import { Modal } from '../../shared/Modal';
import { getDeckName, type Card, type Deck } from '../../shared/model';
import { PhotoView, photosById } from '../../shared/PhotoView';
import { PhotoCredit } from '../../shared/PhotoCredit';
import { MASTERED_CORRECT_COUNT, selectReviewCards, startSession } from '../study/progress';
import { saveDeck, removeItems } from './library';

interface Props {
  action: 'deckForm' | 'deckMenu' | 'cardMenu' | 'remove';
  deck?: Deck;
  card?: Card;
}

export function DeckActions({ action, deck, card }: Props) {
  const { t, i18n } = useTranslation();
  const { library, update, open, start, isSaving } = useWorkspace();
  const close = () => open(null);
  if (action === 'deckForm') return <DeckForm deck={deck} />;
  if (!deck) return null;
  const name = getDeckName(deck, i18n.language);
  if (action === 'remove') {
    const handleDelete = async () => {
      await update(previous => removeItems(previous, deck, card));
      close();
      if (!card) navigate('home');
    };
    return <Modal title={t(card ? 'common.deleteCard' : 'decks.delete')} onClose={close}>
      <p>{card ? t('decks.removeCard', { name: card.word }) : t('decks.remove', { name, count: deck.cards.length })}</p>
      <div className="form-actions">
        <button className="outline" onClick={close} data-initial-focus>{t('common.cancel')}</button>
        <button className="danger" disabled={isSaving} onClick={handleDelete}><Trash2 />{t('common.delete')}</button>
      </div>
    </Modal>;
  }
  const missed = selectReviewCards(deck.cards, library.progressByCardId);
  const photo = card && photosById.get(card.imageId);
  const progress = card && library.progressByCardId[card.id];
  return <Modal title={card?.word ?? name} onClose={close}>
    <div className="menu-list">
      {card ? <>
        <div className="card-detail">
          <div className="preview"><PhotoView imageId={card.imageId} /></div>
          <div><strong lang="vi">{card.meaningVi}</strong>
            {card.ipa && <p className="ipa" lang="en">{card.ipa}</p>}
            {card.partOfSpeech && <p>{t(`pos.${card.partOfSpeech}`, { defaultValue: card.partOfSpeech })}</p>}
            {card.example && <p lang="en">{card.example}</p>}
            {card.translation && <p lang="vi">{card.translation}</p>}
          </div>
        </div>
        <p>{t('study.correctCount', { current: progress?.correctCount ?? 0, total: MASTERED_CORRECT_COUNT })}</p>
        {progress?.hasSelfRating && <p>{t('study.selfRating')}</p>}
        {photo && <PhotoCredit photo={photo} />}
        <button onClick={() => open({ type: 'cardForm', deck, card })}><Pencil />{t('common.editCard')}</button>
      </> : <>
        <button onClick={() => { close(); navigate('library', deck.id); }}><BookOpen />{t('decks.manage')}</button>
        {missed.length > 0 && <button onClick={() => start(startSession(missed, 'review', deck.id))}>
          <RotateCcw />{t('study.reviewOnly')} ({missed.length})</button>}
        <button onClick={() => open({ type: 'cardForm', deck })}><Plus />{t('decks.add')}</button>
        <button onClick={() => open({ type: 'deckForm', deck })}><Pencil />{t('decks.rename')}</button>
      </>}
      <button className="delete" onClick={() => open({ type: 'remove', deck, card })}>
        <Trash2 />{t(card ? 'common.deleteCard' : 'decks.delete')}
      </button>
    </div>
  </Modal>;
}

function DeckForm({ deck }: { deck?: Deck }) {
  const { t, i18n } = useTranslation();
  const { decks, update, open, isSaving } = useWorkspace();
  const [error, setError] = useState('');
  const original = deck ? getDeckName(deck, i18n.language) : '';
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    const name = String(new FormData(event.currentTarget).get('name') ?? '').trim();
    if (!name) return setError('common.required');
    if (deck && name === original) return open(null);
    if (decks.some(item => item.id !== deck?.id && getDeckName(item, i18n.language).toLowerCase() === name.toLowerCase())) {
      return setError('decks.nameExists');
    }
    const id = deck?.id ?? createId('deck');
    await update(previous => saveDeck(previous, id, name, !deck));
    open(null);
    if (!deck) navigate('library', id);
  }
  return <Modal title={t(deck ? 'decks.rename' : 'decks.create')} onClose={() => open(null)}>
    <form onSubmit={handleSubmit} noValidate>
      <label>{t('decks.name')}<input name="name" defaultValue={original} data-initial-focus required
        placeholder={t('decks.placeholder')} aria-invalid={!!error} /></label>
      {error && <p role="alert">{t(error)}</p>}
      <div className="form-actions">
        <button className="outline" type="button" onClick={() => open(null)}>{t('common.cancel')}</button>
        <button className="primary" disabled={isSaving}>{t(isSaving ? 'common.saving' : 'common.save')}</button>
      </div>
    </form>
  </Modal>;
}
