import { NextResponse } from 'next/server';
import { deleteQuote, getQuoteById } from '@/lib/db';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Missing quote ID' }, { status: 400 });
    }

    const quote = await getQuoteById(Number(id));
    if (quote) {
      return NextResponse.json({ success: true, data: quote });
    } else {
      return NextResponse.json({ error: 'Quote not found' }, { status: 404 });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch quote' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Missing quote ID' }, { status: 400 });
    }

    const result = await deleteQuote(Number(id));
    if (result.success) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ error: 'Quote not found' }, { status: 404 });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete quote' }, { status: 500 });
  }
}
