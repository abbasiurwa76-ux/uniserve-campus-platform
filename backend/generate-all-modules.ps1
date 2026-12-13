# Comprehensive module generation script for UniServe
Write-Host "🚀 Generating all UniServe modules..." -ForegroundColor Green

$modules = @(
    "complaints",
    "bookings",
    "maintenance",
    "announcements",
    "notifications",
    "lost-found",
    "events",
    "transport",
    "faq",
    "analytics",
    "ai",
    "sla"
)

foreach ($module in $modules) {
    Write-Host "Creating $module module structure..." -ForegroundColor Cyan
    
    # Create module directories
    New-Item -ItemType Directory -Path "src/$module/dto" -Force | Out-Null
    
    # Create module file
    @"
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ${module}Controller } from './${module}.controller';
import { ${module}Service } from './${module}.service';

@Module({
  imports: [TypeOrmModule.forFeature([])],
  controllers: [${module}Controller],
  providers: [${module}Service],
  exports: [${module}Service],
})
export class ${module}Module {}
"@ | Out-File -FilePath "src/$module/${module}.module.ts" -Encoding UTF8
    
    # Create controller file
    @"
import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ${module}Service } from './${module}.service';

@ApiTags('$module')
@Controller('$module')
export class ${module}Controller {
  constructor(private readonly service: ${module}Service) {}
}
"@ | Out-File -FilePath "src/$module/${module}.controller.ts" -Encoding UTF8
    
    # Create service file
    @"
import { Injectable } from '@nestjs/common';

@Injectable()
export class ${module}Service {}
"@ | Out-File -FilePath "src/$module/${module}.service.ts" -Encoding UTF8
}

Write-Host "✅ All module structures created!" -ForegroundColor Green
Write-Host "Now implementing with full depth..." -ForegroundColor Yellow
