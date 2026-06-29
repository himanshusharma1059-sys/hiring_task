import { NextResponse } from 'next/server';
import { createOrUpdateProductTier } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const { productId, name, basePrice, description } = await request.json();
    if (!productId || !name || basePrice === undefined) {
      return NextResponse.json({ error: 'Missing required fields: productId, name, basePrice' }, { status: 400 });
    }
    const tier = await createOrUpdateProductTier(Number(productId), name, Number(basePrice), description);
    return NextResponse.json({ success: true, data: tier });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create/update product tier' }, { status: 500 });
  }
}
