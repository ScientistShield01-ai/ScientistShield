import { Controller, Get, Res } from "@nestjs/common";
import type { Response } from "express";
import { Public } from "../modules/core";
import { HealthService } from "./health.service";

@Public()
@Controller("health")
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  async check(@Res() res: Response): Promise<void> {
    const { httpStatus, payload } = await this.healthService.getHealth();
    res.status(httpStatus).json(payload);
  }
}
