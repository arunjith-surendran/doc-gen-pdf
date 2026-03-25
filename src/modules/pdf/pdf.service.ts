import { Injectable } from '@nestjs/common';
import { PDFDocument } from 'pdf-lib';
import * as fs from 'fs';
import { fillDocTemplate } from 'src/utils/docx.util';
import { graphClient } from 'src/graph/graph.service';
import { config } from 'src/config/config';

@Injectable()
export class PdfService {
  // 🔥 GENERATE SINGLE PDF
  async generateSinglePdf(
    templatePath: string,
    payload: any,
  ): Promise<Buffer> {
    let fileId: string | null = null;

    try {
      // 1️⃣ Read template
      const templateBuffer = fs.readFileSync(templatePath);

      // 2️⃣ Fill DOCX
      const filledDoc = await fillDocTemplate(templateBuffer, payload);

      const fileName = `temp-${Date.now()}.docx`;

      // 3️⃣ Upload to SharePoint
      const uploadRes = await graphClient
        .api(`/sites/${config.azure.siteId}/drive/root:/${fileName}:/content`)
        .put(filledDoc);

      fileId = uploadRes.id;

      // 4️⃣ Convert to PDF
      const pdfArrayBuffer = await graphClient
        .api(
          `/sites/${config.azure.siteId}/drive/items/${fileId}/content?format=pdf`,
        )
        .responseType('arraybuffer' as any)
        .get();

      return Buffer.from(pdfArrayBuffer);
    } catch (error) {
      console.error('❌ PDF generation failed:', error);
      throw error;
    } finally {
      // 5️⃣ Cleanup temp file
      if (fileId) {
        try {
          await graphClient
            .api(`/sites/${config.azure.siteId}/drive/items/${fileId}`)
            .delete();
        } catch (err) {
          console.warn('⚠️ Failed to delete temp file:', err);
        }
      }
    }
  }

  // 🔥 MERGE MULTIPLE PDFs
  async mergePdfs(buffers: Buffer[]): Promise<Buffer> {
    const mergedPdf = await PDFDocument.create();

    for (const buffer of buffers) {
      const pdf = await PDFDocument.load(buffer);

      const pages = await mergedPdf.copyPages(
        pdf,
        pdf.getPageIndices(),
      );

      pages.forEach((page) => mergedPdf.addPage(page));
    }

    return Buffer.from(await mergedPdf.save());
  }
}