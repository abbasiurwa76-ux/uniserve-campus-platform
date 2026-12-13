# PowerShell script to generate all remaining NestJS module files

Write-Host "Generating NestJS module files..." -ForegroundColor Green

# Auth Module
@"
export * from './jwt.strategy';
export * from './jwt-auth.guard';
export * from './local.strategy';
export * from './local-auth.guard';
"@ | Out-File -FilePath "src/auth/index.ts" -Encoding UTF8

# Common Guards
@"
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../enums';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    return requiredRoles.some((role) => user.role === role);
  }
}
"@ | Out-File -FilePath "src/common/guards/roles.guard.ts" -Encoding UTF8

# Common Decorators
@"
import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../enums';

export const Roles = (...roles: UserRole[]) => SetMetadata('roles', roles);
"@ | Out-File -FilePath "src/common/decorators/roles.decorator.ts" -Encoding UTF8

@"
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
"@ | Out-File -FilePath "src/common/decorators/current-user.decorator.ts" -Encoding UTF8

# Common Filters
@"
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal server error';

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      error: typeof message === 'string' ? message : message,
    });
  }
}
"@ | Out-File -FilePath "src/common/filters/all-exceptions.filter.ts" -Encoding UTF8

# Common Interceptors
@"
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
  data: T;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, Response<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
    return next.handle().pipe(map((data) => ({ data })));
  }
}
"@ | Out-File -FilePath "src/common/interceptors/transform.interceptor.ts" -Encoding UTF8

# Common DTO
@"
import { IsOptional, IsInt, Min, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class PaginationDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sortOrder?: 'ASC' | 'DESC' = 'ASC';
}
"@ | Out-File -FilePath "src/common/dto/pagination.dto.ts" -Encoding UTF8

Write-Host "✅ Module files generated successfully!" -ForegroundColor Green
