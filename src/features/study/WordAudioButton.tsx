import { useTranslation } from 'react-i18next';
import { Volume2, Square } from 'lucide-react';
import { usePronunciation } from './use-pronunciation';

interface Props {
  word: string;
  audioUrl?: string;
  resetKey?: string;
  className?: string;
}

// Speaker button that plays the English word — a recorded clip when available,
// otherwise the browser's speech voice. It is a study hint: it never flips the
// card or records an answer.
export function WordAudioButton({ word, audioUrl, resetKey, className }: Props) {
  const { t } = useTranslation();
  const { isSupported, isPlaying, toggle } = usePronunciation({ text: word, audioUrl, resetKey });
  if (!isSupported) return null;
  const label = t(isPlaying ? 'study.audioStop' : 'study.audioPlay', { word });
  return <button type="button" className={className ?? 'soft audio'} data-playing={isPlaying}
    aria-label={label} title={label} aria-pressed={isPlaying} onClick={toggle}>
    {isPlaying ? <Square /> : <Volume2 />}
    <span>{t(isPlaying ? 'study.audioStopLabel' : 'study.audioPlayLabel')}</span>
  </button>;
}
