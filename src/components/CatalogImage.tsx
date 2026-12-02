import { useState } from 'react';
import { resolveCatalogImage } from '../domain/catalog/catalogImages';

type CatalogImageProps = {
  imageRef?: string;
  alt: string;
  decorative?: boolean;
  className: string;
};

export function CatalogImage({
  imageRef,
  alt,
  decorative = false,
  className,
}: CatalogImageProps) {
  const [failed, setFailed] = useState(false);
  const imageUrl = resolveCatalogImage(imageRef);

  if (!imageUrl || failed) {
    return (
      <div
        className={`${className} catalog-image-fallback`}
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : `Image unavailable: ${alt}`}
        aria-hidden={decorative}
      >
        Image unavailable
      </div>
    );
  }

  return (
    <img
      className={className}
      src={imageUrl}
      alt={decorative ? '' : alt}
      aria-hidden={decorative}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
