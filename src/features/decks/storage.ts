import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { createLibrary, type CardProgress, type Library } from '../../shared/model';

// WebKit can reject Blob writes even when IndexedDB itself is available.
type StoredPhoto = Blob | { bytes: ArrayBuffer; type: string };

type StoredLibrary = Omit<Library, 'progressByCardId'> & {
  progressByCardId: Record<string, CardProgress | 'known' | 'review'>;
};

// Old self-ratings are not evidence of typed answers. Persist the conversion on the next normal save.
export function restoreLibrary(saved: StoredLibrary): Library {
  const progressByCardId: Library['progressByCardId'] = {};
  for (const [cardId, value] of Object.entries(saved.progressByCardId)) {
    if (value === 'known') progressByCardId[cardId] = { correctCount: 0, hasSelfRating: true };
    else if (value === 'review') progressByCardId[cardId] = { correctCount: 0, shouldReview: true };
    else progressByCardId[cardId] = value;
  }
  return { ...saved, progressByCardId };
}

interface FlashcardDatabase extends DBSchema {
  state: { key: string; value: { revision: number; library: StoredLibrary } };
  photos: { key: string; value: StoredPhoto };
}

export function getPersonalPhotoIds(library: Pick<Library, 'changesByCardId'>) {
  return new Set(Object.values(library.changesByCardId)
    .map(({ card }) => card.imageId).filter(id => id?.startsWith('photo-')));
}

// A failed read must never be followed by writing an empty library over the old one.
export class LibraryStore {
  private database?: IDBPDatabase<FlashcardDatabase>;
  private revision = 0;
  private pendingPhotos = new Map<string, Blob>();
  private writes = Promise.resolve();
  private shouldStoreBytes = false;

  async load() {
    const database = await openDB<FlashcardDatabase>('fliply', 1, {
      upgrade(db) {
        db.createObjectStore('state');
        db.createObjectStore('photos');
      },
      blocking() { database.close(); },
    });
    const saved = await database.get('state', 'current');
    this.revision = saved?.revision ?? 0;
    this.database = database;
    return saved ? restoreLibrary(saved.library) : createLibrary();
  }

  stagePhoto(id: string, blob: Blob) {
    this.pendingPhotos.set(id, blob);
  }

  async readPhoto(id: string) {
    const photo = this.pendingPhotos.get(id) ?? await this.database?.get('photos', id);
    if (!photo || photo instanceof Blob) return photo;
    return new Blob([photo.bytes], { type: photo.type });
  }

  save(library: Library) {
    const write = this.writes.then(() => this.commit(library));
    this.writes = write.catch(() => undefined);
    return write;
  }

  private async commit(library: Library) {
    const ids = getPersonalPhotoIds(library);
    const additions = [...this.pendingPhotos].filter(([id]) => ids.has(id));
    if (!this.shouldStoreBytes || !additions.length) {
      try {
        await this.writeSnapshot(library, ids, additions);
        return;
      } catch (error) {
        if (!additions.length || !(error instanceof DOMException)
          || !['UnknownError', 'DataCloneError', 'AbortError'].includes(error.name)) throw error;
      }
    }
    // Convert before opening the retry transaction. Only one representation is stored.
    const converted: [string, StoredPhoto][] = [];
    for (const [id, blob] of additions) {
      converted.push([id, { bytes: await blob.arrayBuffer(), type: blob.type }]);
    }
    await this.writeSnapshot(library, ids, converted);
    this.shouldStoreBytes = true;
  }

  private async writeSnapshot(library: Library, ids: Set<string>, additions: [string, StoredPhoto][]) {
    if (!this.database) throw new Error('Storage unavailable');
    const transaction = this.database.transaction(['state', 'photos'], 'readwrite');
    const state = transaction.objectStore('state');
    const photos = transaction.objectStore('photos');
    try {
      const previous = await state.get('current');
      // A second tab may have changed this library. Never silently overwrite it.
      if ((previous?.revision ?? 0) !== this.revision) throw new Error('Stale revision');
      const updates: Promise<unknown>[] = [];
      for (const [id, photo] of additions) updates.push(photos.put(photo, id));
      if (previous) {
        for (const id of getPersonalPhotoIds(previous.library)) {
          if (!ids.has(id)) updates.push(photos.delete(id));
        }
      }
      updates.push(state.put({ revision: this.revision + 1, library }, 'current'));
      await Promise.all([...updates, transaction.done]);
      this.revision++;
      for (const [id] of additions) this.pendingPhotos.delete(id);
    } catch (error) {
      try { transaction.abort(); } catch { /* Already aborted or complete. */ }
      await transaction.done.catch(() => undefined);
      throw error;
    }
  }
}
