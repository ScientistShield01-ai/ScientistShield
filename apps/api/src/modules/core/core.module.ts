import { Module } from "@nestjs/common";
import { CoreFacade } from "./core.facade";

@Module({
  providers: [CoreFacade],
  exports: [CoreFacade],
})
export class CoreModule {}
