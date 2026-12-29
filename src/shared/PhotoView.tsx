import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ImageOff } from 'lucide-react';
import { useWorkspace } from '../app/workspace';
import { photos } from '../features/decks/catalog';

export const photosById = new Map(photos.map(photo => [photo.id, photo]));

interface Props { imageId: string; blob?: Blob; alt?: string; isThumbnail?: boolean }

export function PhotoView(props: Props) {
  return <PhotoContent key={props.imageId} {...props} />;
}

function PhotoContent({ imageId, blob, alt, isThumbnail }: Props) {
  const { t, i18n } = useTranslation();
  const { store } = useWorkspace();
  const photo = photosById.get(imageId);
  const [url, setUrl] = useState(photo?.url);
  const [hasFailed, setHasFailed] = useState(false);
  useEffect(() => {
    if (photo) return;
    let isActive = true;
    let objectUrl: string | undefined;
    async function load() {
      const data = blob ?? (imageId && await store.readPhoto(imageId));
      if (!data) throw new Error('Missing photo');
      if (isActive) {
        objectUrl = URL.createObjectURL(data);
        setUrl(objectUrl);
      }
    }
    load().catch(() => { if (isActive) setHasFailed(true); });
    return () => {
      isActive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [blob, imageId, photo, store]);
  const description = alt ?? photo?.descriptions[i18n.language] ?? photo?.descriptions.vi ?? t('editor.own');
  if (hasFailed) return <span className="missing-photo"><ImageOff />{t('study.failed')}</span>;
  return url ? <img className="photo" loading={isThumbnail ? 'lazy' : 'eager'}
    src={url} alt={description} onError={() => setHasFailed(true)} /> : null;
}
