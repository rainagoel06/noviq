import { NextResponse } from 'next/server';
import { parseFileBuffer } from '@/lib/universal-file-parser';

export async function POST(req) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 });
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'File is too large. Please select a file under 10 MB.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let text = '';
    try {
      text = parseFileBuffer(buffer, file.name || '', file.type || '');
    } catch (parseError) {
      console.error('File extraction error:', parseError);
      return NextResponse.json(
        {
          error:
            'Could not read text from this file. Please ensure the file contains readable text or selectable content.',
        },
        { status: 400 }
      );
    }

    if (!text || text.length < 5) {
      return NextResponse.json(
        {
          error:
            'Could not read text from this file. Please ensure the document contains readable text and is not an image-only scan or password-protected.',
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      text,
      filename: file.name,
    });
  } catch (err) {
    console.error('Unhandled parse route error:', err);
    return NextResponse.json(
      { error: err.message || 'An error occurred while processing the file.' },
      { status: 500 }
    );
  }
}
