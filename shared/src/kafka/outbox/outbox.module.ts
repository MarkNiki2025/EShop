import { type DynamicModule, Module, type Type } from "@nestjs/common";
import { OUTBOX_DATABASE, type OutboxDatabase } from "./outbox.database.js";
import { OutboxPublisher } from "./outbox.publisher.js";
import { OutboxService } from "./outbox.service.js";

@Module({})
export class OutboxModule {
  static forRoot(database: Type<OutboxDatabase>): DynamicModule {
    return {
      module: OutboxModule,
      global: true,
      providers: [
        { provide: OUTBOX_DATABASE, useExisting: database },
        OutboxService,
        OutboxPublisher,
      ],
      exports: [OutboxService],
    };
  }
}
