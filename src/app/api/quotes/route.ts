import { NextResponse } from 'next/server';
import { getQuotes, saveQuote } from '@/lib/db';

export async function GET() {
  try {
    const quotes = await getQuotes();
    return NextResponse.json({ data: quotes });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch quotes' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();

    // Validate fields
    if (!data.clientName || !data.productId || !data.tierId || !data.seats || !data.termId) {
      return NextResponse.json({ error: 'Missing required fields to save quote' }, { status: 400 });
    }

    const saved = await saveQuote({
      clientName: data.clientName,
      productId: Number(data.productId),
      tierId: Number(data.tierId),
      seats: Number(data.seats),
      termId: Number(data.termId),
      baseCostPerSeatMonth: Number(data.baseCostPerSeatMonth),
      discountPercentApplied: Number(data.discountPercentApplied),
      manualDiscountPercent: Number(data.manualDiscountPercent || 0),
      calculatedBaseCostMonth: Number(data.calculatedBaseCostMonth),
      totalAddonCostMonth: Number(data.totalAddonCostMonth),
      totalMonthlyCost: Number(data.totalMonthlyCost),
      totalContractValue: Number(data.totalContractValue),
      addons: data.addons || []
    });

    return NextResponse.json({ success: true, data: saved });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to save quote' }, { status: 500 });
  }
}
