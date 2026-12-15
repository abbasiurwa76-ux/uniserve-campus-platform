import { Controller, Post, Get, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums';
import { ClassifyComplaintDto } from './dto/classify-complaint.dto';

@ApiTags('AI')
@Controller('ai')
@ApiBearerAuth()
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('classify')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 40, ttl: 60_000 } })
  @ApiOperation({ summary: 'Preview AI classification for a complaint' })
  @ApiResponse({
    status: 200,
    description: 'Returns predicted department and confidence',
  })
  async classify(@Body() dto: ClassifyComplaintDto) {
    const result = await this.aiService.classifyComplaint(dto.title, dto.description);

    if (!result) {
      return {
        message: 'AI model not available',
        available: false,
      };
    }

    return {
      available: true,
      ...result,
    };
  }

  @Get('metrics')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get AI model metrics (admin only)' })
  @ApiResponse({ status: 200, description: 'Returns model accuracy and metrics' })
  async getMetrics() {
    const metrics = await this.aiService.getModelMetrics();

    if (!metrics) {
      return {
        message: 'Metrics not available',
        available: false,
      };
    }

    return {
      available: true,
      ...metrics,
    };
  }

  @Get('status')
  @ApiOperation({ summary: 'Check if AI model is loaded' })
  @ApiResponse({ status: 200, description: 'Returns model status' })
  getStatus() {
    return {
      loaded: this.aiService.isModelLoaded(),
      message: this.aiService.isModelLoaded() ? 'AI model is ready' : 'AI model not loaded',
    };
  }
}
