import { Worker } from 'bullmq';
import { connection } from './pdf.queue';
import { PdfService } from 'src/modules/pdf/pdf.service';



const pdfService = new PdfService();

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

    // 🔥 merge all PDFs
    const finalPdf = await pdfService.mergePdfs(pdfBuffers);

    console.log('✅ PDF Generated + Merged');

    return finalPdf;
  },
  { connection },
);