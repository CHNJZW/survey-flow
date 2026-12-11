import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../users/jwt-auth.guard.js';
import { StatsService } from './stats.service.js';
import type { CreateSurveyInput, UpdateSurveyInput } from './surveys.service.js';
import { SurveysService } from './surveys.service.js';

interface JwtPayload {
  sub: number;
  email: string;
  name: string;
}

@Controller('api/surveys')
@UseGuards(JwtAuthGuard)
export class SurveysController {
  constructor(
    private readonly surveysService: SurveysService,
    private readonly statsService: StatsService,
  ) {}

  @Post()
  create(@Body() body: CreateSurveyInput, @Req() req: Request & { user: JwtPayload }) {
    return this.surveysService.create(body, req.user.sub);
  }

  @Get()
  list(@Req() req: Request & { user: JwtPayload }) {
    return this.surveysService.list(req.user.sub);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: Request & { user: JwtPayload }) {
    return this.surveysService.findOne(Number(id), req.user.sub);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() body: UpdateSurveyInput,
    @Req() req: Request & { user: JwtPayload },
  ) {
    return this.surveysService.update(Number(id), body, req.user.sub);
  }

  @Post(':id/publish')
  publish(@Param('id') id: string, @Req() req: Request & { user: JwtPayload }) {
    return this.surveysService.publish(Number(id), req.user.sub);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: Request & { user: JwtPayload }) {
    return this.surveysService.remove(Number(id), req.user.sub);
  }

  @Get(':id/stats')
  stats(@Param('id') id: string, @Req() req: Request & { user: JwtPayload }) {
    return this.statsService.getStats(Number(id), req.user.sub);
  }

  /** GET /api/surveys/:id/export —— 下载 CSV */
  @Get(':id/export')
  export(
    @Param('id') id: string,
    @Req() req: Request & { user: JwtPayload },
    @Res() res: Response,
  ) {
    const csv = this.statsService.exportCsv(Number(id), req.user.sub);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="survey-${id}.csv"`,
    );
    // \uFEFF 是 BOM，让 Excel 正确识别 UTF-8 中文
    res.send('\uFEFF' + csv);
  }
}