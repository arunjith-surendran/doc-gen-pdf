import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Res,
  NotFoundException,
} from '@nestjs/common';
import { pdfQueue } from 'src/queue/pdf.queue';
import type { GeneratePdfJob } from 'src/queue/pdf.types';
import * as fs from 'fs';
import * as path from 'path';
import type { Response } from 'express'; // ✅ FIXED

@Controller('pdf')
export class PdfController {
  // 🔥 GENERATE PDF
  @Post('generate')
  async generate(@Body() body: GeneratePdfJob) {
    const job = await pdfQueue.add('generate-pdf', body);

    return {
      success: true,
      jobId: job.id,
      message: 'PDF generation started',
    };
  }

  // 🔥 GET SINGLE PDF
  @Get(':jobId')
  async getPdf(@Param('jobId') jobId: string, @Res() res: Response) {
    const filePath = path.join(
      process.cwd(),
      'outputs',
      `output-${jobId}.pdf`,
    );

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('PDF not ready or not found');
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename=output-${jobId}.pdf`,
    );

    return res.sendFile(filePath);
  }

  // 🔥 GET ALL GENERATED PDFs
  @Get()
  getAllPdfs() {
    const dir = path.join(process.cwd(), 'outputs');

    if (!fs.existsSync(dir)) {
      return {
        success: true,
        data: [],
      };
    }

    const files = fs.readdirSync(dir);

    return {
      success: true,
      data: files.map((file) => ({
        fileName: file,
        jobId: file.replace('output-', '').replace('.pdf', ''),
        url: `/pdf/${file.replace('output-', '').replace('.pdf', '')}`,
      })),
    };
  }
}