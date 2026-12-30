import { Button, getErrorCode } from "@eshop/shared/frontend";
import { useTranslations } from "next-intl";
import styles from "./QueryError.module.scss";

type QueryErrorProps = {
  error: Error;
  isRetrying: boolean;
  onRetry: () => void;
};

export function QueryError({ error, isRetrying, onRetry }: QueryErrorProps) {
  const t = useTranslations();

  return (
    <div role="alert" className={styles.error}>
      <p>{t(`errors.${getErrorCode(error)}`)}</p>
      <Button disabled={isRetrying} onClick={onRetry}>
        {t("common.retry")}
      </Button>
    </div>
  );
}
