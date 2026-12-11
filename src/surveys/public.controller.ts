import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ResponsesService } from './responses.service.js';

/**
 * 公开接口：答卷人不需要登录。
 * 注意：这里没有 @UseGuards，所以任何人不带 token 也能访问。
 */
@Controller('api/public/surveys')
export class PublicController {
  constructor(private readonly responsesService: ResponsesService) {}

  /** GET /api/public/surveys/:id —— 查看已发布问卷 */
  @Get(':id')
  getSurvey(@Param('id') id: string) {
    return this.responsesService.getPublicSurvey(Number(id));
  }

  /** POST /api/public/surveys/:id/responses —— 提交答卷 */
  @Post(':id/responses')
  submit(
    @Param('id') id: string,
    @Body() body: { answers?: unknown },
  ) {
    return this.responsesService.submit(Number(id), body.answers);
  }
}