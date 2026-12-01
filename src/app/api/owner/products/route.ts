import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureDatabaseTables } from '@/lib/db-init';

function cleanImageUrls(images: unknown): string[] {
  if (!Array.isArray(images)) return [];
  return images
    .map((u) => (typeof u === 'string' ? u.trim() : ''))
    .filter(Boolean)
    .slice(0, 5);
}

export async function GET() {
  try {
    await ensureDatabaseTables();
    const products = await db.getProducts();
    return NextResponse.json({ success: true, count: products.length, products });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureDatabaseTables();
    const body = await request.json();
    const {
      productCode,
      name,
      category,
      categoryLabel,
      price,
      originalPrice,
      dimensions,
      medium,
      depth,
      stockCount,
      images,
      description,
      details,
      badge,
      colorPalette
    } = body;

    if (!name || price === undefined || price === '' || !category) {
      return NextResponse.json({ success: false, error: 'Product title, category and price are required' }, { status: 400 });
    }

    const sanitizedImages = cleanImageUrls(images);
    const parsedStock = Math.max(0, Math.round(Number(stockCount) || 0));

    const newProduct = await db.addProduct({
      productCode: typeof productCode === 'string' ? productCode.trim() : '',
      name,
      category,
      categoryLabel: categoryLabel || (category === 'texture' ? 'Texture Art' : category === 'thread' ? 'Thread Art' : 'Canvas Art'),
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      dimensions: dimensions || '',
      medium: medium || '',
      depth: depth || '',
      stockCount: parsedStock,
      images: sanitizedImages,
      description: description || '',
      details: Array.isArray(details) ? details : [],
      colorPalette: Array.isArray(colorPalette) ? colorPalette : [],
      badge: badge || undefined,
      inStock: parsedStock > 0,
      rating: 5.0,
      reviewsCount: 0,
      featured: false,
    });

    return NextResponse.json({ success: true, product: newProduct }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Failed to create product' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await ensureDatabaseTables();
    const { id, ...updates } = await request.json();
    if (!id) return NextResponse.json({ success: false, error: 'Product ID required' }, { status: 400 });
    if (updates.images !== undefined) {
      updates.images = cleanImageUrls(updates.images);
    }
    if (updates.stockCount !== undefined) {
      updates.stockCount = Math.max(0, Math.round(Number(updates.stockCount) || 0));
      updates.inStock = updates.stockCount > 0;
    }
    const updated = await db.updateProduct(id, updates);
    return NextResponse.json({ success: true, product: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Failed to update product' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await ensureDatabaseTables();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ success: false, error: 'Product ID required' }, { status: 400 });
    await db.deleteProduct(id);
    return NextResponse.json({ success: true, message: 'Product removed' });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Failed to delete product' }, { status: 500 });
  }
}
