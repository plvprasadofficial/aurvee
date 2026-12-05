import React from 'react';
import './MediaGallery.css';

function getMediaDetails(item, index) {
  if (typeof item === 'string') {
    return { type: 'image', src: item, alt: `GALLERY IMAGE ${index + 1}` };
  }

  const src = item.src || item.url || item.videoUrl || item.image;
  const extension = src?.split('?')[0].split('.').pop()?.toLowerCase();
  const mimeTypes = { mp4: 'video/mp4', webm: 'video/webm', ogv: 'video/ogg', ogg: 'video/ogg' };

  return {
    type: item.type || (item.videoUrl ? 'video' : 'image'),
    src,
    poster: item.poster,
    mimeType: item.mimeType || mimeTypes[extension] || 'video/mp4',
    alt: item.alt || `GALLERY MEDIA ${index + 1}`,
    caption: item.caption || item.title,
    credit: item.credit,
  };
}

export default function MediaGallery({ items = [], label = 'MEDIA GALLERY' }) {
  return (
    <div className="media-gallery" aria-label={label}>
      {items.map((item, index) => {
        const media = getMediaDetails(item, index);
        if (!media.src) return null;

        return (
          <figure className="media-gallery-item" key={`${media.src}-${index}`}>
            {media.type === 'video' ? (
              <video controls playsInline preload="metadata" poster={media.poster} aria-label={media.alt}>
                <source src={media.src} type={media.mimeType} />
                YOUR BROWSER DOES NOT SUPPORT HTML VIDEO.
              </video>
            ) : (
              <img src={media.src} alt={media.alt} loading="lazy" />
            )}
            {(media.caption || media.credit) && (
              <figcaption>
                {media.caption && <span>{media.caption}</span>}
                {media.credit && <small>{media.credit}</small>}
              </figcaption>
            )}
          </figure>
        );
      })}
    </div>
  );
}
