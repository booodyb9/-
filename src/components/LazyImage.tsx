import React, { useState } from 'react';
import { optimizeImageUrl, imageSrcSet } from '../lib/imageUrl';
import { localImageSrcSet } from '../lib/localImages';

interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  className?: string;
  loading?: 'eager' | 'lazy';
  decoding?: 'async' | 'auto' | 'sync';
  onLoad?: React.ReactEventHandler<HTMLImageElement>;
}

export default function LazyImage({
  src,
  alt,
  className,
  loading = 'lazy',
  decoding = 'async',
  onLoad,
  ...props
}: LazyImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-white/[0.04] w-full h-full ${className || ''}`}>
      <img width={1200} height={800}
        src={optimizeImageUrl(src, 800)}
        srcSet={imageSrcSet(src, [480, 800, 1200]) || localImageSrcSet(src)}
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
        alt={alt}
        loading={loading} fetchPriority={loading === "eager" ? "high" : "auto"}
        decoding={decoding}
        className={`w-full h-full object-cover transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
        onLoad={(event) => {
          setIsLoaded(true);
          onLoad?.(event);
        }}
        {...props}
      />
    </div>
  );
}
