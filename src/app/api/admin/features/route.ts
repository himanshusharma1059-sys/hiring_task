import { NextResponse } from 'next/server';
import { createFeature } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const { name, code, description } = await request.json();
    if (!name || !code) {
      return NextResponse.json({ error: 'Missing required fields: name, code' }, { status: 400 });
    }
    const feature = await createFeature(name, code, description);
    return NextResponse.json({ success: true, data: feature });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create feature' }, { status: 500 });
  }
}
