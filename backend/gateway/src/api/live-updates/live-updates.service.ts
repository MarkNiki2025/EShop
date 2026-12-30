import type {
  OrderStatusUpdate,
  ProductStockUpdate,
} from "@eshop/shared/contracts";
import {
  Injectable,
  type MessageEvent,
  type OnModuleDestroy,
} from "@nestjs/common";
import {
  filter,
  interval,
  map,
  merge,
  type Observable,
  Subject,
  takeUntil,
} from "rxjs";

const HEARTBEAT_INTERVAL_MS = 25_000;

interface LiveUpdate {
  message: MessageEvent;
  ownerId?: string;
}

@Injectable()
export class LiveUpdatesService implements OnModuleDestroy {
  private readonly updates = new Subject<LiveUpdate>();
  private readonly stopped = new Subject<void>();

  sendStock(update: ProductStockUpdate): void {
    this.updates.next({ message: { type: "product.stock", data: update } });
  }

  sendOrderStatus(ownerId: string, update: OrderStatusUpdate): void {
    this.updates.next({
      ownerId,
      message: { type: "order.status", data: update },
    });
  }

  watch(userId: string | undefined): Observable<MessageEvent> {
    const messages = this.updates.pipe(
      filter(({ ownerId }) => !ownerId || ownerId === userId),
      map(({ message }) => message),
    );
    const heartbeat = interval(HEARTBEAT_INTERVAL_MS).pipe(
      map((): MessageEvent => ({ comment: "heartbeat" })),
    );
    return merge(messages, heartbeat).pipe(takeUntil(this.stopped));
  }

  onModuleDestroy(): void {
    this.stopped.next();
  }
}
