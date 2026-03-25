import { Worker } from 'bullmq';
import { connection } from 'src/queue/pdf.queue';
import { PdfService } from 'src/modules/pdf/pdf.service';
import * as fs from 'fs';
import * as path from 'path';

const pdfService = new PdfService();

console.log('🚀 Worker started...');

new Worker(
  'pdf-queue',
  async (job) => {
    const { templates } = job.data;

    const pdfBuffers: Buffer[] = [];

    for (const item of templates) {
      const pdf = await pdfService.generateSinglePdf(
        item.templatePath,
        item.payload,
      );

      pdfBuffers.push(pdf);
    }

    const finalPdf = await pdfService.mergePdfs(pdfBuffers);

    // 🔥 SAVE FILE HERE
    const outputDir = path.join(process.cwd(), 'outputs');

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir);
    }

    const filePath = path.join(outputDir, `output-${job.id}.pdf`);

    fs.writeFileSync(filePath, finalPdf);

    console.log('✅ PDF saved at:', filePath);

    return { filePath };
  },
  { connection },
);