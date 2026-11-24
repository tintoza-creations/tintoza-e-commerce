import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const summary = await db.getFinancialSummary();
    return NextResponse.json({ success: true, ...summary });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Failed to generate financial summary' }, { status: 500 });
  }
}
