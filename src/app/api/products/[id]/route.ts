import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const product = await db.getProductById(params.id);
    if (!product) {
      return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
    }
    const reviews = await db.getReviews(product.id);
    return NextResponse.json({ success: true, product, reviews });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Failed to fetch product' }, { status: 500 });
  }
}
