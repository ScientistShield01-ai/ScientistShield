import { Module } from "@nestjs/common";
import { ProgrammingFacade } from "./programming.facade";

@Module({
  providers: [ProgrammingFacade],
  exports: [ProgrammingFacade],
})
export class ProgrammingModule {}
