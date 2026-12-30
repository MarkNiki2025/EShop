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

export function ProductImage({ src, alt, sizes }: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return (
    <div className={styles.frame}>
      {src && src !== failedSrc && (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className={styles.image}
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  );
}
