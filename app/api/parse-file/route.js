import { NextResponse } from 'next/server';
import { parseFileBuffer } from '@/lib/universal-file-parser';

export async function POST(req) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 });
    }

    // 10 MB size limit
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'File is too large. Please select a file under 10 MB.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let text = '';
    try {
      text = parseFileBuffer(buffer, file.name || '', file.type || '');
    } catch (parseError) {
      console.error('File parsing error:', parseError);
      return NextResponse.json(
        {
          error:
            `Could not read text from "${file.name}". Please ensure the file is not corrupted or password-protected.`,
        },
        { status: 400 }
      );
    }

    if (!text || text.trim().length < 5) {
      return NextResponse.json(
        {
          error:
            `Could not extract readable text from "${file.name}". Please upload a file containing readable text or document content.`,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      text,
      filename: file.name,
      size: file.size,
    });
  } catch (err) {
    console.error('Unhandled parse-file route error:', err);
    return NextResponse.json(
      { error: err.message || 'An error occurred while processing the uploaded file.' },
      { status: 500 }
    );
  }
}
