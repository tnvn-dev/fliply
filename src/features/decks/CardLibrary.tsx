import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Bookmark, BookOpenCheck, Check, CircleDashed, Ellipsis, Play, Plus, RotateCcw, Search } from 'lucide-react';
import { navigate, useWorkspace } from '../../app/workspace';
import { getDeckName, type Deck } from '../../shared/model';
import { BookmarkButton } from '../../shared/BookmarkButton';
import { getCardStatus, startSession } from '../study/progress';
import './library.css';

const PAGE_SIZE = 30;
const filters = ['all', 'new', 'learned', 'known', 'review'];
const statusIcons = { new: CircleDashed, learned: BookOpenCheck, known: Check };

export function CardLibrary({ deck, isSaved }: { deck?: Deck; isSaved: boolean }) {
  const { t, i18n } = useTranslation();
  const { decks, library, open, start } = useWorkspace();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const title = isSaved ? t('library.saved') : deck ? getDeckName(deck, i18n.language) : t('library.title');
  const saved = new Set(library.starredCardIds);
  const entries = (deck ? [deck] : decks).flatMap(owner => owner.cards
    .filter(card => !isSaved || saved.has(card.id))
    .map(card => {
      const progress = library.progressByCardId[card.id];
      return { card, owner, status: getCardStatus(progress), shouldReview: progress?.shouldReview };
    }));
  const searchTerm = query.trim().toLowerCase();
  const matches = entries.filter(({ status, shouldReview, card }) => {
    const isMatch = filter === 'review' ? shouldReview : filter === 'all' || filter === status;
    return isMatch && `${card.word} ${card.meaningVi}`.toLowerCase().includes(searchTerm);
  });
  const isFullDeck = deck && !isSaved && matches.length === deck.cards.length;
  const isReview = filter === 'review';
  function handleStudy() {
    start(startSession(matches.map(entry => entry.card), isReview ? 'review' : 'deck', deck?.id));
  }
  return <div className="library">
    <div className="row library-head">
      <div className="inline title-group">
        {deck && <a href="#home" className="icon" aria-label={t('common.back')}><ArrowLeft /></a>}
        <h1>{title}</h1>
        {deck && <button className="icon" aria-label={t('common.options', { name: title })}
          onClick={() => open({ type: 'deckMenu', deck })}><Ellipsis /></button>}
      </div>
      <div className="inline actions">
        {!isSaved && (deck ? deck.cards.length > 0 && <button className="outline"
          onClick={() => open({ type: 'cardForm', deck })}><Plus />{t('decks.add')}</button>
          : <button className="outline" onClick={() => open({ type: 'deckForm' })}><Plus />{t('decks.create')}</button>)}
        {matches.length > 0 && <button className="primary" onClick={handleStudy}>
          <Play size={16} fill="currentColor" />{t(isReview ? 'study.reviewOnly' : isFullDeck ? 'decks.study' : 'library.study')}
        </button>}
      </div>
    </div>
    {!entries.length && <div className="empty stack">
      {isSaved ? <><Bookmark /><h2>{t('library.noStars')}</h2><p>{t('library.saveHint')}</p>
        <a className="primary" href="#library">{t('library.browse')}</a></>
        : deck ? <><p>{t('decks.empty')}</p><button className="primary" onClick={() => open({ type: 'cardForm', deck })}>
          <Plus />{t('decks.addFirst')}</button></> : <p>{t(decks.length ? 'home.noCards' : 'home.noDecks')}</p>}
    </div>}
    {(entries.length > 0 || (!isSaved && !deck && decks.length > 0)) && <>
      <div className="filters">
        <label className="search"><Search /><input type="search" aria-label={t('library.search')}
          placeholder={t('library.search')} value={query} onChange={event => setQuery(event.target.value)} /></label>
        {!isSaved && <select aria-label={t('decks.select')} value={deck?.id ?? ''}
          onChange={event => navigate('library', event.target.value)}>
          <option value="">{t('decks.all')}</option>
          {decks.map(item => <option key={item.id} value={item.id}>{getDeckName(item, i18n.language)}</option>)}
        </select>}
        <select aria-label={t('library.filter')} value={filter} onChange={event => setFilter(event.target.value)}>
          {filters.map(value => <option key={value} value={value}>{t(`common.${value}`)}</option>)}
        </select>
      </div>
      <p className="result-count" role="status">{t('common.cards', { count: matches.length })}</p>
      {matches.length ? <ul className="word-list">
        {matches.slice(0, visibleCount).map(({ card, owner, status, shouldReview }) => {
          const StatusIcon = statusIcons[status];
          return <li key={card.id}>
            <button className="word" onClick={() => open({ type: 'cardMenu', deck: owner, card })}>
              <strong lang="en">{card.word}</strong><span lang="vi">{card.meaningVi}</span>
            </button>
            <div className="card-badges">
              <span className={'badge ' + status}><StatusIcon size={15} />{t(`common.${status}`)}</span>
              {shouldReview && <span className="badge review"><RotateCcw size={15} />{t('common.review')}</span>}
            </div>
            <BookmarkButton cardId={card.id} />
            <button className="icon" aria-label={t('common.options', { name: card.word })}
              onClick={() => open({ type: 'cardMenu', deck: owner, card })}><Ellipsis /></button>
          </li>;
        })}
      </ul> : <div className="empty stack"><p>{t('library.none')}</p><button className="outline"
        onClick={() => { setQuery(''); setFilter('all'); }}>{t('library.clear')}</button></div>}
    </>}
    {matches.length > visibleCount && <button className="soft show-more"
      onClick={() => setVisibleCount(visibleCount + PAGE_SIZE)}>{t('library.showMore')}</button>}
  </div>;
}
