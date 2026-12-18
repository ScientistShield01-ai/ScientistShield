import { Module } from "@nestjs/common";
import { FitnessFacade } from "./fitness.facade";

@Module({
  providers: [FitnessFacade],
  exports: [FitnessFacade],
})
export class FitnessModule {}
