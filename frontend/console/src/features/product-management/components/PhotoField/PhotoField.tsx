import { productPhotoTypes } from "@eshop/shared/contracts";
import { Button } from "@eshop/shared/frontend";
import Image from "next/image";
import { type ChangeEvent, useEffect, useId, useRef, useState } from "react";
import styles from "./PhotoField.module.scss";

type PhotoFieldProps = {
  photo: File | null;
  error?: string;
  onChange: (photo: File | null) => void;
};

const PREVIEW_SIZE = 120;
const BROKEN_PHOTO_MESSAGE = "Файл не відкривається. Виберіть інше фото.";
const ACCEPTED_TYPES = productPhotoTypes.join(",");

export function PhotoField({ photo, error, onChange }: PhotoFieldProps) {
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const selectButtonRef = useRef<HTMLButtonElement>(null);
  const [brokenPhoto, setBrokenPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const isBroken = photo !== null && photo === brokenPhoto;
  const message = error ?? (isBroken ? BROKEN_PHOTO_MESSAGE : undefined);

  useEffect(() => {
    if (!photo) return;
    const url = URL.createObjectURL(photo);
    setPreviewUrl(url);
    return () => {
      setPreviewUrl(null);
      URL.revokeObjectURL(url);
    };
  }, [photo]);

  const selectPhoto = ({
    currentTarget,
  }: ChangeEvent<HTMLInputElement>): void => {
    const [selected] = currentTarget.files ?? [];
    if (selected) onChange(selected);
    currentTarget.value = "";
  };

  const removePhoto = (): void => {
    onChange(null);
    selectButtonRef.current?.focus();
  };

  return (
    <div className={styles.field}>
      {previewUrl && !message && (
        <Image
          src={previewUrl}
          alt="Вибране фото"
          width={PREVIEW_SIZE}
          height={PREVIEW_SIZE}
          unoptimized
          className={styles.preview}
          onError={() => setBrokenPhoto(photo)}
        />
      )}
      <div className={styles.details}>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          aria-label="Файл фото"
          hidden
          onChange={selectPhoto}
        />
        <div className={styles.actions}>
          <Button
            ref={selectButtonRef}
            variant="soft"
            aria-describedby={hintId}
            onClick={() => inputRef.current?.click()}
          >
            {photo ? "Замінити фото" : "Завантажити фото"}
          </Button>
          {photo && (
            <Button variant="soft" onClick={removePhoto}>
              Прибрати фото
            </Button>
          )}
        </div>
        {photo && <p className={styles.name}>{photo.name}</p>}
        <p id={hintId} className={styles.hint}>
          JPG, PNG або WebP, до 10 МБ
        </p>
        {message && (
          <p role="alert" className={styles.error}>
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
