import { BackendInfraModule } from "@eshop/shared/backend-infra";
import { Module } from "@nestjs/common";

@Module({
  imports: [BackendInfraModule.forRoot("orders")],
})
export class AppModule {}
