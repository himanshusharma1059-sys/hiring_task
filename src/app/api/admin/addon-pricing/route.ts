import { NextResponse } from 'next/server';
import { updateAddonPricing } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const { tierId, featureId, pricingModel, value } = await request.json();

    if (!tierId || !featureId || !pricingModel || value === undefined) {
      return NextResponse.json({ error: 'Missing required fields: tierId, featureId, pricingModel, value' }, { status: 400 });
    }

    const updated = await updateAddonPricing(
      Number(tierId),
      Number(featureId),
      pricingModel,
      Number(value)
    );
    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update add-on pricing' }, { status: 500 });
  }
}
