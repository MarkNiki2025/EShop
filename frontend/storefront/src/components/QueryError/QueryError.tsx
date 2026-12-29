import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button/Button";
import { getErrorCode } from "@/shared/api/error-code";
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
