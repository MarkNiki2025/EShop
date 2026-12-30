"use client";

import type { Product } from "@eshop/shared/contracts";
import Image from "next/image";
import { useState } from "react";
import styles from "./ProductImage.module.scss";

type ProductImageProps = {
  src: Product["imageUrl"];
  alt: string;
  sizes: string;
};

const getPhotoUrl = (path: string): string =>
  new URL(path, process.env.NEXT_PUBLIC_API_URL).href;

export function ProductImage({ src, alt, sizes }: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return (
    <div className={styles.frame}>
      {src && src !== failedSrc && (
        <Image
          src={getPhotoUrl(src)}
          alt={alt}
          fill
          unoptimized
          sizes={sizes}
          className={styles.image}
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  );
}
