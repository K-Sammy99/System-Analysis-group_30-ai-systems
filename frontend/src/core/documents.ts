// Extracts plain text from uploaded documents in the browser (no upload to any server):
//   .txt  – read directly
//   .pdf  – pdf.js (Mozilla, Apache-2.0), text layer only; scanned image PDFs have no text and are reported
//   .docx – the document.xml part read with JSZip (MIT)
// Files are validated for type and size before parsing.

export const MAX_DOC_BYTES = 5 * 1024 * 1024;

export class DocumentError extends Error {}

export const extractText = async (file: File): Promise<{ text: string; pages?: number; kind: 'txt' | 'pdf' | 'docx' }> => {
  if (file.size > MAX_DOC_BYTES) throw new DocumentError('File is larger than 5 MB.');
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt') || file.type === 'text/plain') return { text: await file.text(), kind: 'txt' };
  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('assets/pdf.worker.min.mjs', document.baseURI).toString();
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const parts: string[] = [];
    for (let i = 1; i <= Math.min(doc.numPages, 20); i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      parts.push(content.items.map((it) => ('str' in it ? it.str : '')).join(' '));
    }
    const text = parts.join('\n').replace(/\s+\n/g, '\n').trim();
    if (text.length < 20) throw new DocumentError('This PDF has no text layer (it may be a scanned image). OCR is not available in the demo.');
    return { text, pages: doc.numPages, kind: 'pdf' };
  }
  if (name.endsWith('.docx')) {
    const { default: JSZip } = await import('jszip');
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const xml = await zip.file('word/document.xml')?.async('string');
    if (!xml) throw new DocumentError('Not a valid Word document.');
    const text = xml.replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&apos;/g, "'").replace(/&quot;/g, '"');
    return { text: text.trim(), kind: 'docx' };
  }
  throw new DocumentError('Upload a PDF, Word (.docx) or text (.txt) file.');
};
