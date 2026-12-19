import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Artwork } from './data/artworks';
import { cropFor } from './art-study';

type ImageProps = { work: Artwork; full?: boolean; cover?: boolean };

export function Detail(props: ImageProps) {
  return <Painting key={props.work.id} {...props} />;
}

// Request the original for the frontispiece and the reading sheet, not every
// painting on the shelf. A cached thumbnail still works on a spotty connection.
function Painting({ work, full = false, cover = false }: ImageProps) {
  const [fallback, setFallback] = useState(false);
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  const thumb = './art/thumb/' + work.id + '.webp';
  const original = './art/' + work.id + '.webp';
  const large = full && !fallback;
  useEffect(() => {
    if (!failed && !fallback) return;
    const retry = () => {
      setFailed(false);
      setFallback(false);
    };
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [failed, fallback]);
  useLayoutEffect(() => {
    const picture = img.current;
    if (!picture) return;
    const place = () => {
      const w = picture.clientWidth,
        h = picture.clientHeight;
      if (!w || !h) return;
      const spot = cover ? (w < 510 ? 0.73 : 0.58) : 0.5;
      picture.style.objectPosition = cropFor(work, w, h, spot);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(picture);
    return () => observer.disconnect();
  }, [work, cover, failed]);
  if (failed) return <span className="unloaded">联网后可看画</span>;
  // Some narrow hanging scrolls have thumbnails less than 200 pixels wide.
  const portrait = !full && work.height > work.width * 1.65 && !fallback;
  return (
    <img
      ref={img}
      alt=""
      draggable={false}
      loading={full ? 'eager' : 'lazy'}
      decoding="async"
      src={large ? original : thumb}
      srcSet={portrait ? thumb + ' 1x, ' + original + ' 2x' : undefined}
      onError={(e) => {
        if (!fallback && e.currentTarget.currentSrc.endsWith('/art/' + work.id + '.webp')) setFallback(true);
        else setFailed(true);
      }}
    />
  );
}
