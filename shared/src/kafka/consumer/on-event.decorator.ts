import { Reflector } from "@nestjs/core";
import type { AppEvent, EventType } from "@/contracts/events.js";

export const EventHandlerMetadata = Reflector.createDecorator<EventType>();

type EventHandlerMethod<Type extends EventType> = (
  event: AppEvent<Type>,
  transaction: never,
) => Promise<void>;

export function OnEvent<Type extends EventType>(type: Type) {
  return <Method extends EventHandlerMethod<Type>>(
    target: object,
    key: string | symbol,
    descriptor: TypedPropertyDescriptor<Method>,
  ): void => {
    EventHandlerMetadata(type)(target, key, descriptor);
  };
}
