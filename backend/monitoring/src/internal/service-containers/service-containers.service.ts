import type { StoppableServiceName } from "@eshop/shared/contracts";
import {
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";

const STOP_GRACE_SECONDS = 7;
const REQUEST_TIMEOUT_MS = 9_000;

type ContainerAction = "start" | "stop";

@Injectable()
export class ServiceContainersService {
  constructor(private readonly dockerProxyUrl: string | undefined) {}

  async stop(name: StoppableServiceName): Promise<void> {
    await this.changeContainer(name, "stop");
  }

  async start(name: StoppableServiceName): Promise<void> {
    await this.changeContainer(name, "start");
  }

  private async changeContainer(
    name: StoppableServiceName,
    action: ContainerAction,
  ): Promise<void> {
    if (!this.dockerProxyUrl) {
      throw new ServiceUnavailableException(
        "Services can be stopped only when they run in Docker",
      );
    }

    const path = `/containers/eshop-${name}-1/${action}`;
    const url = new URL(path, this.dockerProxyUrl);
    if (action === "stop") url.searchParams.set("t", `${STOP_GRACE_SECONDS}`);
    const status = await this.send(url);
    if (status >= HttpStatus.BAD_REQUEST) {
      throw new ServiceUnavailableException(
        `Docker answered ${status} to ${action} ${name}`,
      );
    }
  }

  private async send(url: URL): Promise<number> {
    try {
      const response = await fetch(url, {
        method: "POST",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      await response.body?.cancel();
      return response.status;
    } catch (error) {
      throw new ServiceUnavailableException("Docker did not answer", {
        cause: error,
      });
    }
  }
}
