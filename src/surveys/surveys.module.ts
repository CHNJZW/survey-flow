import { Module } from '@nestjs/common';
import { PublicController } from './public.controller.js';
import { ResponsesRepository } from './responses.repository.js';
import { ResponsesService } from './responses.service.js';
import { StatsService } from './stats.service.js';
import { SurveysController } from './surveys.controller.js';
import { SurveysRepository } from './surveys.repository.js';
import { SurveysService } from './surveys.service.js';

@Module({
  controllers: [SurveysController, PublicController],
  providers: [
    SurveysService,
    SurveysRepository,
    ResponsesService,
    ResponsesRepository,
    StatsService,
  ],
})
export class SurveysModule {}