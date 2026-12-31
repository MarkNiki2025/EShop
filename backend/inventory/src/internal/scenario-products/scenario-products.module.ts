import { Module } from "@nestjs/common";
import { ScenarioProductsService } from "./scenario-products.service.js";

@Module({ providers: [ScenarioProductsService] })
export class ScenarioProductsModule {}
