import { Module } from "@nestjs/common";
import { RoboticsFacade } from "./robotics.facade";

@Module({
  providers: [RoboticsFacade],
  exports: [RoboticsFacade],
})
export class RoboticsModule {}
