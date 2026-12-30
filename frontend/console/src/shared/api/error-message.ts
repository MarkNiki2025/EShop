import { type ErrorCode, getErrorCode } from "@eshop/shared/frontend";

const ERROR_MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_ERROR: "Сервер не прийняв дані. Перевірте поля.",
  UNAUTHORIZED: "Увійдіть, щоб продовжити.",
  INVALID_CREDENTIALS: "Неправильний email або пароль.",
  EMAIL_TAKEN: "Цей email уже зайнятий.",
  NOT_FOUND: "Нічого не знайдено.",
  RATE_LIMITED: "Забагато спроб. Зачекайте хвилину.",
  INTERNAL_ERROR: "Помилка на сервері. Спробуйте ще раз.",
  NETWORK_ERROR: "Немає зв'язку з сервером.",
  UNKNOWN_ERROR: "Невідома помилка. Спробуйте ще раз.",
};

export function getErrorMessage(error: unknown): string {
  return ERROR_MESSAGES[getErrorCode(error)];
}
