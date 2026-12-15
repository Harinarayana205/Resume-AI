import mammoth from 'mammoth';

/**
 * Detect whether a string is raw binary (e.g. %PDF, PK zip, raw PDF objects)
 * or contains garbled replacement/control characters.
 */
export function isGarbledBinaryString(text: string): boolean {
  if (!text) return false;
  const trimmed = text.trimStart();
  if (
    trimmed.startsWith('%PDF-') ||
    trimmed.startsWith('PK\x03\x04') ||
    /(\d+\s+0\s+obj[\s\S]*?endobj|stream[\s\S]*?endstream|\/FlateDecode)/i.test(
      trimmed.slice(0, 1500)
    )
  ) {
    return true;
  }
  const sample = text.slice(0, 2500);
  let badCount = 0;
  let highByteCount = 0;
  for (let i = 0; i < sample.length; i++) {
    const code = sample.charCodeAt(i);
    if (
      code === 0xfffd ||
      (code < 32 && code !== 9 && code !== 10 && code !== 13) ||
      (code >= 0x7f && code <= 0x9f)
    ) {
      badCount++;
    } else if (code > 126) {
      highByteCount++;
    }
  }
  if (sample.length > 0 && badCount / sample.length > 0.015) return true;
  if (sample.length > 40 && highByteCount / sample.length > 0.25) return true;
  return false;
}

/**
 * Remove binary control characters and replacement symbols () from text
 */
export function cleanReadableText(text: string): string {
  if (!text) return '';
  return text
    .replace(/\uFFFD/g, '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, ' ')
    .replace(/[ \t]{3,}/g, '  ')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();
}

/**
 * Convert ArrayBuffer to Base64 string
 */
export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(sub));
  }
  return btoa(binary);
}

/**
 * Read a user-selected File (.pdf, .docx, .txt, .md) and return clean, human-readable text
 * plus base64 data for backend AI multimodal analysis.
 */
export async function extractTextFromUploadedFile(file: File): Promise<{
  text: string;
  base64Data: string;
  mimeType: string;
}> {
  const arrayBuffer = await file.arrayBuffer();
  const base64Data = arrayBufferToBase64(arrayBuffer);
  const lowerName = file.name.toLowerCase();
  const mimeType =
    file.type ||
    (lowerName.endsWith('.pdf')
      ? 'application/pdf'
      : lowerName.endsWith('.docx')
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : 'text/plain');

  const isPdf = lowerName.endsWith('.pdf') || mimeType === 'application/pdf';
  const isDocx =
    lowerName.endsWith('.docx') ||
    mimeType ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  // 1. For plain text files (.txt, .md, .csv, .json), decode UTF-8 directly if not binary
  if (!isPdf && !isDocx && !lowerName.endsWith('.doc')) {
    const decoder = new TextDecoder('utf-8', { fatal: false });
    const rawText = decoder.decode(arrayBuffer);
    if (!isGarbledBinaryString(rawText)) {
      return {
        text: cleanReadableText(rawText),
        base64Data,
        mimeType,
      };
    }
  }

  // 2. Use server-side extraction endpoint (/api/extract-document-text) which runs pdfjs-dist + mammoth + Gemini OCR
  try {
    const res = await fetch('/api/extract-document-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: file.name,
        mimeType,
        base64Data,
      }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data.text && !isGarbledBinaryString(data.text)) {
        return {
          text: cleanReadableText(data.text),
          base64Data,
          mimeType,
        };
      }
    }
  } catch (err) {
    console.warn('Server document extraction fallback:', err);
  }

  // 3. Client-side DOCX extraction via Mammoth
  if (isDocx) {
    try {
      const result = await mammoth.extractRawText({ arrayBuffer });
      if (result.value && result.value.trim().length > 10 && !isGarbledBinaryString(result.value)) {
        return {
          text: cleanReadableText(result.value),
          base64Data,
          mimeType,
        };
      }
    } catch (err) {
      console.warn('Client mammoth extraction warning:', err);
    }
  }

  // 4. If PDF text extraction couldn't run locally (e.g. scanned PDF), return empty text with base64Data
  // so that clicking "Submit & Extract Skills" sends base64Data to the backend AI multimodal analyzer
  if (isPdf) {
    return {
      text: '',
      base64Data,
      mimeType,
    };
  }

  throw new Error(
    `Could not automatically extract plain text from "${file.name}". Please copy and paste your resume text into the Resume Content box below.`
  );
}
