import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';

function cleanXml(xml: string): string {
  // ❌ remove invalid loops like {# something without closing }
  xml = xml.replace(/{#[^}]*$/gm, '');

  // ❌ remove broken tags
  xml = xml.replace(/{[^{}]*$/gm, '');

  // ❌ remove double }}
  xml = xml.replace(/}}+/g, '}');

  // ❌ remove random bad patterns like \s1\
  xml = xml.replace(/\\[^\\]+\\/g, '');

  return xml;
}

export async function fillDocTemplate(
  buffer: Buffer,
  payload: any,
): Promise<Buffer> {
  const zip = new PizZip(buffer);

  // 🔥 CLEAN XML BEFORE DOCXTEMPLATER TOUCHES IT
  const xmlFile = zip.file('word/document.xml');

  if (xmlFile) {
    const cleaned = cleanXml(xmlFile.asText());
    zip.file('word/document.xml', cleaned);
  }

  let doc;

  try {
    doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
    });
  } catch (e) {
    console.warn('⚠️ Compile error ignored');
    return buffer; // fallback
  }

  try {
    doc.render(payload);
  } catch (e) {
    console.warn('⚠️ Render error ignored');
  }

  return doc.getZip().generate({
    type: 'nodebuffer',
  });
}