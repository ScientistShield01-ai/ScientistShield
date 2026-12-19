import { Module } from "@nestjs/common";
import { CoreModule } from "../core";
import { AiProxyModule } from "./ai-proxy/ai-proxy.module";
import { AiController } from "./ai.controller";
import { AiFacade } from "./ai.facade";
import { AiService } from "./ai.service";
import { AiStorageService } from "./storage/ai-storage.service";

@Module({
  imports: [CoreModule, AiProxyModule],
  controllers: [AiController],
  providers: [AiStorageService, AiService, AiFacade],
  exports: [AiFacade],
})
export class AiModule {}
