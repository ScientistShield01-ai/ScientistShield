import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { validateEnv } from "./config/env.schema";
import { DatabaseModule } from "./database/database.module";
import { HealthModule } from "./health/health.module";
import { AiModule, AiProxyModule } from "./modules/ai";
import { CoreModule } from "./modules/core";
import { FitnessModule } from "./modules/fitness";
import { ProgrammingModule } from "./modules/programming";
import { RoboticsModule } from "./modules/robotics";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env.local", ".env", "../../.env.local", "../../.env"],
      validate: validateEnv,
    }),
    DatabaseModule,
    AiProxyModule,
    CoreModule,
    FitnessModule,
    ProgrammingModule,
    AiModule,
    RoboticsModule,
    HealthModule,
  ],
})
export class AppModule {}
