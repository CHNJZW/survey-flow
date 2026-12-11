import { Injectable } from '@nestjs/common';

@Injectable()
export class HealthService {
  getStatus() {
    return {
      status: 'ok',
      service: 'survey-flow-api',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
      uptime: Math.round(process.uptime()),
    };
  }
}