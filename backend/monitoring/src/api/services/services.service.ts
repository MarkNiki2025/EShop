import {
  type ServiceName,
  type ServiceState,
  serviceNameSchema,
} from "@eshop/shared/contracts";
import {
  Injectable,
  type MessageEvent,
  type OnModuleDestroy,
} from "@nestjs/common";
import {
  exhaustMap,
  firstValueFrom,
  map,
  type Observable,
  ReplaySubject,
  Subject,
  share,
  takeUntil,
  timer,
} from "rxjs";

const CHECK_INTERVAL_MS = 5_000;
const CHECK_TIMEOUT_MS = 3_000;

@Injectable()
export class ServicesService implements OnModuleDestroy {
  private readonly stopped = new Subject<void>();
  private readonly states: Observable<ServiceState[]>;

  constructor(private readonly serviceUrls: Record<ServiceName, string>) {
    this.states = timer(0, CHECK_INTERVAL_MS).pipe(
      exhaustMap(() => this.checkServices()),
      takeUntil(this.stopped),
      share({ connector: () => new ReplaySubject(1) }),
    );
  }

  async getStates(): Promise<ServiceState[]> {
    return firstValueFrom(this.states);
  }

  watch(): Observable<MessageEvent> {
    return this.states.pipe(
      map((states) => ({ type: "services.state", data: states })),
    );
  }

  onModuleDestroy(): void {
    this.stopped.next();
  }

  private async checkServices(): Promise<ServiceState[]> {
    return Promise.all(
      serviceNameSchema.options.map((name) => this.checkService(name)),
    );
  }

  private async checkService(name: ServiceName): Promise<ServiceState> {
    const isReady = await this.isReady(this.serviceUrls[name]);
    return { name, isReady, checkedAt: new Date().toISOString() };
  }

  private async isReady(serviceUrl: string): Promise<boolean> {
    try {
      const response = await fetch(new URL("/ready", serviceUrl), {
        signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
      });
      await response.body?.cancel();
      return response.ok;
    } catch {
      return false;
    }
  }
}
