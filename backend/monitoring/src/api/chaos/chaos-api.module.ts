import { Module } from "@nestjs/common";
import { ScenarioModule } from "@/internal/scenario/scenario.module.js";
import { ChaosController } from "./chaos.controller.js";
import { ChaosService } from "./chaos.service.js";

@Module({
  imports: [ScenarioModule],
  controllers: [ChaosController],
  providers: [ChaosService],
})
export class ChaosApiModule {}
