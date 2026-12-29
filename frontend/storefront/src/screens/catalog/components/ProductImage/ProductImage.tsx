"use client";

import type { Product } from "@eshop/shared/contracts";
import Image from "next/image";
import { useState } from "react";
import styles from "./ProductImage.module.scss";

type ProductImageProps = {
  src: Product["imageUrl"];
  alt: string;
};

export function ProductImage({ src, alt }: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return (
    <div className={styles.frame}>
      {src && src !== failedSrc && (
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(min-width: 768px) 280px, 100vw"
          className={styles.image}
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  );
}
