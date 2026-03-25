import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import PizZip from 'pizzip';

export interface TemplatePayload {
  fields: string[];
  loops: {
    name: string;
    fields: string[];
  }[];
}

export interface Template {
  id: number;
  fileName: string;
  originalName: string;
  folder: string;
  path: string;
  payload: TemplatePayload;
  createdAt: Date;
}

@Injectable()
export class TemplateService {
  private templates: Template[] = [];

  // 🔥 CORE: CLEAN + NORMALIZE XML
  private normalizeXml(xml: string): string {
    return xml
      // ✅ merge Word split tags
      .replace(/<\/w:t>\s*<w:t[^>]*>/g, '')

      // ✅ remove XML tags
      .replace(/<[^>]+>/g, ' ')

      // ✅ normalize spaces inside {}
      .replace(/{\s+/g, '{')
      .replace(/\s+}/g, '}')

      // ✅ normalize loop spacing
      .replace(/{#\s+/g, '{#')
      .replace(/{\/\s+/g, '{/')

      // ✅ remove weird patterns like \s1\
      .replace(/\\[^\\]+\\/g, '')

      // ✅ normalize whitespace
      .replace(/\s+/g, ' ');
  }

  // 🔥 MAIN EXTRACTION
  async extractPayload(filePath: string): Promise<TemplatePayload> {
    const content = fs.readFileSync(filePath, 'binary');
    const zip = new PizZip(content);

    let xml = zip.file('word/document.xml')?.asText() || '';

    const clean = this.normalizeXml(xml);

    // 🔥 FIELDS → supports {name} + { name }
    const fieldMatches = [...clean.matchAll(/{(?!#|\/)([^{}]+)}/g)];

    const fields = [
      ...new Set(
        fieldMatches
          .map((m) => m[1].trim())
          .filter((f) => /^[a-zA-Z0-9_]+$/.test(f)), // ✅ only valid
      ),
    ];

    // 🔥 LOOPS → supports {#loop} + {# loop }
    const loopMatches = [...clean.matchAll(/{#([^}]+)}([\s\S]*?){\/\1}/g)];

    const loops = loopMatches.map((match) => {
      const loopName = match[1].trim();

      const innerFields = [
        ...new Set(
          [...match[2].matchAll(/{(?!#|\/)([^{}]+)}/g)]
            .map((m) => m[1].trim())
            .filter((f) => /^[a-zA-Z0-9_]+$/.test(f)),
        ),
      ];

      return {
        name: loopName,
        fields: innerFields,
      };
    });

    return { fields, loops };
  }

  // 🔥 SAVE TEMPLATES
  async saveTemplates(
    files: Express.Multer.File[],
    folderName: string,
  ): Promise<Template[]> {
    const results: Template[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      const payload = await this.extractPayload(file.path);

      const template: Template = {
        id: Date.now() + i,
        fileName: file.filename,
        originalName: file.originalname,
        folder: folderName,
        path: file.path,
        payload,
        createdAt: new Date(),
      };

      this.templates.push(template);
      results.push(template);
    }

    return results;
  }

  getAllTemplates(): Template[] {
    return this.templates;
  }
}