import { Module } from "@nestjs/common";
import { AiProxyModule } from "./ai-proxy/ai-proxy.module";
import { AiFacade } from "./ai.facade";

@Module({
  imports: [AiProxyModule],
  providers: [AiFacade],
  exports: [AiFacade],
})
export class AiModule {}
