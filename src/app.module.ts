import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TemplateModule } from './modules/template/template.module';
import { PdfModule } from './modules/pdf/pdf.module';

@Module({
  imports: [TemplateModule, PdfModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
