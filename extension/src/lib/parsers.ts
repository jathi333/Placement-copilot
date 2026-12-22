import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';

// Bundle the PDF.js worker locally (no external CDN, strictly MV3 CSP compliant)
const workerUrl =
  typeof chrome !== 'undefined' && chrome.runtime?.getURL
    ? chrome.runtime.getURL('assets/pdf.worker.min.mjs')
    : './assets/pdf.worker.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export interface ParsedResumeResult {
  text: string;
  fileType: 'pdf' | 'docx' | 'txt';
  pageCount?: number;
  wordCount: number;
}

function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function parsePdfBuffer(arrayBuffer: ArrayBuffer): Promise<{ text: string; pageCount: number }> {
  const data = new Uint8Array(arrayBuffer);
  const loadingTask = pdfjsLib.getDocument({
    data,
    useSystemFonts: true,
    isEvalSupported: false,
  });

  const pdf = await loadingTask.promise;
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    // Group items by vertical coordinate to preserve visual lines
    const lines: string[] = [];
    let currentLine = '';
    let lastY: number | null = null;

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const str = item.str;
      if (!str && !item.hasEOL) continue;

      const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = str;
      } else {
        currentLine += currentLine && str && !currentLine.endsWith(' ') && !str.startsWith(' ') ? ` ${str}` : str;
      }
      lastY = y;

      if (item.hasEOL) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = '';
        lastY = null;
      }
    }
    if (currentLine.trim()) lines.push(currentLine.trim());

    pageTexts.push(lines.join('\n'));
  }

  return {
    text: normalizeExtractedText(pageTexts.join('\n\n')),
    pageCount: pdf.numPages,
  };
}

export async function parseDocxBuffer(arrayBuffer: ArrayBuffer): Promise<string> {
  const result = await mammoth.extractRawText({ arrayBuffer });
  return normalizeExtractedText(result.value || '');
}

export async function parseResumeFile(file: File): Promise<ParsedResumeResult> {
  const lowerName = file.name.toLowerCase();
  const maxBytes = 10 * 1024 * 1024; // 10 MB
  if (file.size > maxBytes) {
    throw new Error('File is larger than 10 MB. Please upload a smaller PDF or DOCX resume.');
  }

  let text = '';
  let fileType: 'pdf' | 'docx' | 'txt';
  let pageCount: number | undefined;

  if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
    fileType = 'pdf';
    const buffer = await file.arrayBuffer();
    const parsed = await parsePdfBuffer(buffer);
    text = parsed.text;
    pageCount = parsed.pageCount;
  } else if (
    lowerName.endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    fileType = 'docx';
    const buffer = await file.arrayBuffer();
    text = await parseDocxBuffer(buffer);
  } else if (lowerName.endsWith('.txt') || file.type === 'text/plain') {
    fileType = 'txt';
    text = normalizeExtractedText(await file.text());
  } else {
    throw new Error('Unsupported file format. Please upload a .pdf, .docx, or .txt resume.');
  }

  if (text.length < 40) {
    throw new Error(
      fileType === 'pdf'
        ? 'Could not extract readable text from this PDF (it may be a scanned image). Please upload a text-based PDF or DOCX.'
        : 'The uploaded file appears to be empty or unreadable.',
    );
  }

  const wordCount = text.split(/\s+/).filter(Boolean).length;
  return { text, fileType, pageCount, wordCount };
}
