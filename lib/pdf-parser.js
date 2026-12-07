import zlib from 'zlib';

/**
 * Pure JavaScript PDF Text Stream Extractor
 * Extracts readable text from PDF streams and text operators (Tj, TJ, BT/ET).
 * Built with Node.js zlib decompression for 100% zero-dependency reliability.
 */
export function parsePdfBuffer(buffer) {
  try {
    const pdfString = buffer.toString('binary');
    let extractedText = '';

    // Match all stream ... endstream blocks in PDF
    const streamRegex = /stream[\r\n]+([\s\S]*?)[\r\n]+endstream/gi;
    let match;

    while ((match = streamRegex.exec(pdfString)) !== null) {
      const streamContent = match[1];
      let decompressed = '';

      try {
        const streamBuffer = Buffer.from(streamContent, 'binary');
        const unzipped = zlib.inflateSync(streamBuffer);
        decompressed = unzipped.toString('utf8');
      } catch (e) {
        // Fallback for uncompressed or alternate streams
        decompressed = streamContent;
      }

      // Extract text inside BT (Begin Text) ... ET (End Text) blocks
      const btRegex = /BT[\s\S]*?ET/gi;
      let btMatch;

      while ((btMatch = btRegex.exec(decompressed)) !== null) {
        const block = btMatch[0];

        // 1. Single string Tj operator: (Hello World) Tj
        const tjRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*T[jJ]/gi;
        let tjMatch;
        while ((tjMatch = tjRegex.exec(block)) !== null) {
          const str = tjMatch[1];
          if (str) {
            extractedText += unescapePdfString(str) + ' ';
          }
        }

        // 2. Array TJ operator: [ (Hello) -10 (World) ] TJ
        const tjArrayRegex = /\[\s*((?:\([^()\\]*(?:\\.[^()\\]*)*\)|-?\d+|[\s\S])*?)\s*\]\s*TJ/gi;
        let tjArrMatch;
        while ((tjArrMatch = tjArrayRegex.exec(block)) !== null) {
          const arrContent = tjArrMatch[1];
          const innerStrRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
          let innerMatch;
          while ((innerMatch = innerStrRegex.exec(arrContent)) !== null) {
            extractedText += unescapePdfString(innerMatch[1]) + ' ';
          }
        }
      }
    }

    // Fallback scanner: if BT/ET text extraction produced minimal text, scan for legible string blocks
    if (extractedText.trim().length < 15) {
      const stringLiteralRegex = /\(([^()\\]{4,})\)/g;
      let rawMatch;
      while ((rawMatch = stringLiteralRegex.exec(pdfString)) !== null) {
        const candidate = unescapePdfString(rawMatch[1]).trim();
        // Ignore font names or binary noise
        if (
          candidate.length >= 4 &&
          /[a-zA-Z0-9\s,.!?-]/.test(candidate) &&
          !candidate.startsWith('Font') &&
          !candidate.startsWith('Adobe') &&
          !candidate.includes('FontName')
        ) {
          extractedText += candidate + ' ';
        }
      }
    }

    const cleaned = extractedText
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    return cleaned;
  } catch (err) {
    console.error('Error parsing PDF buffer:', err);
    return '';
  }
}

function unescapePdfString(str) {
  if (!str) return '';
  return str
    .replace(/\\\( /g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t');
}
