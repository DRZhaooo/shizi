import { ArrowRight, Volume2 } from 'lucide-react';
import type { Artwork } from './data/artworks';
import { lineProgress } from './art-study';
import { useState, useEffect } from 'react';
import { pronounce, type Group } from './model';

export type LineActions = {
  practiced: Set<string>;
  start: (group: Group, index: number) => void;
};

export function ArtLine({ work, practiced, start }: { work: Artwork } & LineActions) {
  const [error, setError] = useState(false);
  useEffect(
    () => () => {
      window.speechSynthesis?.cancel();
    },
    [],
  );
  const { group, fresh, next } = lineProgress(work, practiced);
  return (
    <section className="art-line" aria-label="画中十字">
      <div className="art-line-head">
        <span>画中十字</span>
        <span>{fresh ? fresh + ' 个新字' : '十字已练'}</span>
      </div>
      <button
        className="line-voice"
        aria-label="朗读画中十字"
        onClick={() => {
          setError(false);
          pronounce(group.note, () => setError(true));
        }}
      >
        <span>{group.note}</span>
        <Volume2 size={17} />
      </button>
      {error && <small role="status">暂时无法朗读，请检查设备上的中文语音。</small>}
      <button className="primary" onClick={() => start(group, next)}>
        {fresh === 0 ? '重温这句' : next ? '接着写这句' : '写这句'} <ArrowRight size={17} />
      </button>
    </section>
  );
}
