import type { DeadLetterSelection } from "@eshop/shared/contracts";
import {
  discardDeadLetters,
  replayDeadLetters,
} from "@/entities/dead-letter/dead-letter.api";

export type DeadLetterAction = {
  label: string;
  description: string;
  send: (selection: DeadLetterSelection) => Promise<void>;
};

export const REPLAY_ACTION: DeadLetterAction = {
  label: "Повторити",
  description:
    "Повідомлення повернуться у свої топіки з тими самими eventId. Сервіси, які вже їх обробили, пропустять їх.",
  send: replayDeadLetters,
};

export const DISCARD_ACTION: DeadLetterAction = {
  label: "Відкинути",
  description:
    "Ці повідомлення більше не можна буде повторити. Замовлення можуть лишитися незавершеними.",
  send: discardDeadLetters,
};
