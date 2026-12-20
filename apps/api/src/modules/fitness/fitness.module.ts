import { Module } from "@nestjs/common";
import { CoreModule } from "../core";
import { FitnessController } from "./fitness.controller";
import { FitnessFacade } from "./fitness.facade";
import { FitnessService } from "./fitness.service";

@Module({
  imports: [CoreModule],
  controllers: [FitnessController],
  providers: [FitnessService, FitnessFacade],
  exports: [FitnessFacade],
})
export class FitnessModule {}
