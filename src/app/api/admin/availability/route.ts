import { NextResponse } from 'next/server';
import { updateFeatureAvailability } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const { tierId, featureId, availability } = await request.json();

    if (!tierId || !featureId || !availability) {
      return NextResponse.json({ error: 'Missing required fields: tierId, featureId, availability' }, { status: 400 });
    }

    const updated = await updateFeatureAvailability(Number(tierId), Number(featureId), availability);
    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update feature availability' }, { status: 500 });
  }
}
