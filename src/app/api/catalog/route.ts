import { NextResponse } from 'next/server';
import { getCatalog, getDbMode } from '@/lib/db';

export async function GET() {
  try {
    const catalog = await getCatalog();
    const mode = await getDbMode();
    return NextResponse.json({ catalog, mode });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch catalog' }, { status: 500 });
  }
}
