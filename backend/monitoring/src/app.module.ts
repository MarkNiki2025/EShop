import { BackendInfraModule } from "@eshop/shared/backend-infra";
import { Module } from "@nestjs/common";

@Module({
  imports: [BackendInfraModule.forRoot("monitoring")],
})
export class AppModule {}
