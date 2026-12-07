import zlib from 'zlib';
import { parsePdfBuffer } from './pdf-parser';

/**
 * Universal File Text Parser for Noviq
 * Handles PDF, DOCX, XLSX, PPTX, ODT, TXT, MD, JSON, CSV, XML, HTML, Code files, logs, and arbitrary binary formats.
 */
export function parseFileBuffer(buffer, filename = '', mimeType = '') {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    return '';
  }

  const ext = filename.split('.').pop()?.toLowerCase() || '';

  // 1. PDF Files
  if (ext === 'pdf' || mimeType === 'application/pdf') {
    try {
      const pdfText = parsePdfBuffer(buffer);
      if (pdfText && pdfText.length > 5) return cleanText(pdfText);
    } catch (e) {
      console.error('PDF parsing error:', e);
    }
  }

  // 2. ZIP-based Office Documents (.docx, .xlsx, .pptx, .odt)
  const isZip = buffer.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  const officeExts = new Set(['docx', 'xlsx', 'pptx', 'odt', 'ods', 'odp']);
  if (isZip || officeExts.has(ext) || mimeType.includes('officedocument') || mimeType.includes('opendocument')) {
    const zipText = extractZipOfficeText(buffer);
    if (zipText && zipText.length > 5) {
      return zipText;
    }
  }

  // 3. Known Plain Text / Code / Markup / Data formats
  const textExtensions = new Set([
    'txt', 'md', 'markdown', 'json', 'csv', 'tsv', 'xml', 'html', 'htm',
    'css', 'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'c', 'cpp', 'h', 'hpp',
    'cs', 'go', 'rs', 'php', 'rb', 'swift', 'kt', 'sh', 'bash', 'yml',
    'yaml', 'log', 'env', 'sql', 'rtf', 'ini', 'conf', 'properties', 'toml',
    'rst', 'tex', 'nfo', 'org'
  ]);

  const isKnownText = textExtensions.has(ext) || mimeType.startsWith('text/') || mimeType.includes('json') || mimeType.includes('xml');

  if (isKnownText) {
    const utf8Text = buffer.toString('utf8');
    if (ext === 'html' || ext === 'htm' || ext === 'xml') {
      return stripHtmlTags(utf8Text);
    }
    return cleanText(utf8Text);
  }

  // 4. Universal Fallback for arbitrary/unknown binary files
  // First attempt UTF-8 conversion and check for printable text
  const rawUtf8 = buffer.toString('utf8');
  const printableText = extractPrintableText(rawUtf8);

  if (printableText && printableText.length >= 10) {
    return printableText;
  }

  return cleanText(rawUtf8);
}

/**
 * Extracts text from ZIP-compressed Office files (DOCX, XLSX, PPTX, ODT)
 * Parses ZIP local headers, decompresses deflated XML streams using Node zlib, and extracts XML text.
 */
function extractZipOfficeText(buffer) {
  try {
    let offset = 0;
    let accumulatedText = '';

    while (offset < buffer.length - 30) {
      // Check for ZIP Local File Header signature: PK\x03\x04 (0x04034b50)
      if (buffer[offset] === 0x50 && buffer[offset + 1] === 0x4b && buffer[offset + 2] === 0x03 && buffer[offset + 3] === 0x04) {
        const compressionMethod = buffer.readUInt16LE(offset + 8);
        const compressedSize = buffer.readUInt32LE(offset + 18);
        const filenameLen = buffer.readUInt16LE(offset + 26);
        const extraLen = buffer.readUInt16LE(offset + 28);

        const entryName = buffer.toString('utf8', offset + 30, offset + 30 + filenameLen);
        const dataStart = offset + 30 + filenameLen + extraLen;
        const dataEnd = dataStart + compressedSize;

        // Target relevant XML entries inside DOCX, PPTX, XLSX, ODT
        const isTargetXml =
          (entryName.startsWith('word/') && entryName.endsWith('.xml') && !entryName.includes('styles') && !entryName.includes('fontTable') && !entryName.includes('theme') && !entryName.includes('settings')) ||
          (entryName.startsWith('ppt/slides/') && entryName.endsWith('.xml')) ||
          (entryName.startsWith('xl/') && (entryName.includes('sharedStrings') || entryName.includes('worksheets/')) && entryName.endsWith('.xml')) ||
          entryName === 'content.xml';

        if (isTargetXml && dataEnd <= buffer.length && compressedSize > 0) {
          const compressedData = buffer.slice(dataStart, dataEnd);
          let xmlText = '';

          if (compressionMethod === 8) {
            // Deflated
            try {
              xmlText = zlib.inflateRawSync(compressedData).toString('utf8');
            } catch (e) {
              try {
                xmlText = zlib.inflateSync(compressedData).toString('utf8');
              } catch (e2) {}
            }
          } else if (compressionMethod === 0) {
            // Stored (uncompressed)
            xmlText = compressedData.toString('utf8');
          }

          if (xmlText) {
            // Extract text from <w:t>, <a:t>, <t> tags or strip tags
            const wtRegex = /<(?:w:t|a:t|t)[^>]*>(.*?)<\/(?:w:t|a:t|t)>/gi;
            let match;
            let extractedChunk = '';
            while ((match = wtRegex.exec(xmlText)) !== null) {
              if (match[1]) {
                extractedChunk += match[1] + ' ';
              }
            }

            if (!extractedChunk) {
              extractedChunk = stripHtmlTags(xmlText);
            }

            accumulatedText += extractedChunk + ' ';
          }
        }

        offset = dataEnd > offset ? dataEnd : offset + 1;
      } else {
        offset++;
      }
    }

    return cleanText(accumulatedText);
  } catch (err) {
    console.error('Error in extractZipOfficeText:', err);
    return '';
  }
}

/**
 * Strip HTML / XML tags from string
 */
function stripHtmlTags(html) {
  if (!html) return '';
  const stripped = html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ');
  return cleanText(stripped);
}

/**
 * Clean up text string:
 * Remove Unicode replacement char (\uFFFD / ), control chars, null bytes, normalize spaces.
 */
function cleanText(str) {
  if (!str) return '';
  return str
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFFFD]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract clean, printable ASCII/UTF-8 words from arbitrary binary streams, filtering out zip headers and replacement chars.
 */
function extractPrintableText(str) {
  if (!str) return '';
  const words = str.match(/[a-zA-Z0-9\s,.!?:;'"-]{5,}/g) || [];
  const cleanWords = words
    .map((w) => w.trim())
    .filter(
      (w) =>
        w.length >= 5 &&
        !w.includes('\uFFFD') &&
        !/\.(xml|rels|jpeg|png|gif|bin|dat|tmp)$/i.test(w) &&
        !w.includes('stylesWithEffects') &&
        !w.includes('Content_Types')
    );

  return cleanWords.join(' ').replace(/\s+/g, ' ').trim();
}
