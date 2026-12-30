import { Button } from "@eshop/shared/frontend";
import { getErrorMessage } from "@/shared/api/error-message";
import styles from "./QueryError.module.scss";

type QueryErrorProps = {
  error: Error;
  isRetrying: boolean;
  onRetry: () => void;
};

export function QueryError({ error, isRetrying, onRetry }: QueryErrorProps) {
  return (
    <div role="alert" className={styles.error}>
      <p>{getErrorMessage(error)}</p>
      <Button disabled={isRetrying} onClick={onRetry}>
        Спробувати ще раз
      </Button>
    </div>
  );
}
