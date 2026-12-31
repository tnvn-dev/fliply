import { useTranslation } from 'react-i18next';
import type { Photo } from './model';

const CREDIT_KEYS: Record<string, string> = {
  'Public domain': 'credits.publicDomain',
  'Crop, WebP': 'credits.cropped',
  'Resize, WebP': 'credits.resized',
  'Crop, highlight, WebP': 'credits.highlighted',
  'Rotate, crop, WebP': 'credits.rotated',
  'Crop, month marker, WebP': 'credits.croppedWithMonth',
  'Resize, month marker, WebP': 'credits.resizedWithMonth',
};

export function PhotoCredit({ photo }: { photo: Photo }) {
  const { t } = useTranslation();
  function translateCredit(value?: string) {
    return value && CREDIT_KEYS[value] ? t(CREDIT_KEYS[value]) : value;
  }
  const license = translateCredit(photo.license);
  const changes = translateCredit(photo.changes);
  return <span className="photo-credit">
    <span>{photo.author}</span>
    {photo.source && <a href={photo.source} target="_blank" rel="noreferrer">{t('credits.source')}</a>}
    {photo.licenseUrl ? <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{license}</a> : license}
    {changes && <span>{changes}</span>}
  </span>;
}
