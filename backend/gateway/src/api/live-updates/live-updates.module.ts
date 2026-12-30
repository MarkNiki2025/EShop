import { Module } from "@nestjs/common";
import { LiveUpdatesController } from "./live-updates.controller.js";
import { LiveUpdatesService } from "./live-updates.service.js";

@Module({
  controllers: [LiveUpdatesController],
  providers: [LiveUpdatesService],
  exports: [LiveUpdatesService],
})
export class LiveUpdatesModule {}
