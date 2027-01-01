import type {
  OrderStatusUpdate,
  Product,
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

interface LiveUpdate {
  message: MessageEvent;
  ownerId?: string;
}

@Injectable()
export class LiveUpdatesService implements OnModuleDestroy {
  private readonly updates = new Subject<LiveUpdate>();
  private readonly stopped = new Subject<void>();

  sendProduct(product: Product): void {
    this.updates.next({ message: { type: "product.added", data: product } });
  }

  sendStock(update: ProductStockUpdate): void {
    this.updates.next({
      message: { type: "product.stock", data: update },
    });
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
      map((update) => update.message),
    );
    const heartbeat = interval(25_000).pipe(
      map(() => ({ comment: "heartbeat" })),
    );
    return merge(messages, heartbeat).pipe(takeUntil(this.stopped));
  }

  onModuleDestroy(): void {
    this.stopped.next();
  }
}
