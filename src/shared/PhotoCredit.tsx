import { useTranslation } from 'react-i18next';
import type { Photo } from './model';

export function PhotoCredit({ photo }: { photo: Photo }) {
  const { t } = useTranslation();
  const changes = photo.changes === 'Crop, WebP' ? t('credits.cropped')
    : photo.changes === 'Resize, WebP' ? t('credits.resized') : photo.changes;
  return <span className="photo-credit">
    <span>{photo.author}</span>
    {photo.source && <a href={photo.source} target="_blank" rel="noreferrer">{t('credits.source')}</a>}
    {photo.licenseUrl ? <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a> : photo.license}
    {changes && <span>{changes}</span>}
  </span>;
}
