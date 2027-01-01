import Image from "next/image";
import styles from "./ProductImage.module.scss";

type ProductImageProps = { path: string | null; alt: string };

const SIZE = 48;

export function ProductImage({ path, alt }: ProductImageProps) {
  if (!path) {
    return <span className={styles.image} />;
  }
  return (
    <Image
      src={new URL(path, process.env.NEXT_PUBLIC_API_URL).href}
      alt={alt}
      width={SIZE}
      height={SIZE}
      unoptimized
      className={styles.image}
    />
  );
}
