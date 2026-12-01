import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureDatabaseTables } from '@/lib/db-init';

export async function GET(request: NextRequest) {
  try {
    await ensureDatabaseTables();
    const { searchParams } = new URL(request.url);
    const itemId = searchParams.get('itemId') || undefined;
    const [items, logs] = await Promise.all([
      db.getInventoryItems(),
      db.getInventoryLogs(itemId)
    ]);
    return NextResponse.json({ success: true, items, logs });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch inventory' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureDatabaseTables();
    const body = await request.json();
    const {
      name,
      category,
      sku,
      unit,
      quantity,
      minStock,
      unitPrice,
      supplier,
      location,
      details,
      recordExpense,
      expenseAmount
    } = body;

    if (!name || !category) {
      return NextResponse.json(
        { success: false, error: 'Item name and category are required' },
        { status: 400 }
      );
    }

    const item = await db.addInventoryItem({
      name,
      category,
      sku,
      unit: unit || 'pcs',
      quantity: Number(quantity) || 0,
      minStock: minStock !== undefined ? Number(minStock) : 5,
      unitPrice: Number(unitPrice) || 0,
      supplier,
      location,
      details
    });

    if (recordExpense) {
      const amountToLog =
        Number(expenseAmount) > 0
          ? Number(expenseAmount)
          : (Number(quantity) || 0) * (Number(unitPrice) || 0);
      if (amountToLog > 0) {
        await db.addExpense({
          title: `Inventory Purchase: ${item.name} (${item.quantity} ${item.unit})`,
          category: item.category,
          amount: amountToLog,
          date: new Date().toISOString().split('T')[0],
          notes: supplier ? `Supplier: ${supplier}` : 'Initial inventory stock purchase'
        });
      }
    }

    return NextResponse.json({ success: true, item }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to create inventory item' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    await ensureDatabaseTables();
    const body = await request.json();
    const { id, action } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Item ID is required' }, { status: 400 });
    }

    if (action === 'adjust_stock') {
      const { mode, amount, notes, recordExpense, expenseAmount } = body;
      const result = await db.adjustInventoryCount({
        id,
        mode: mode || 'in',
        amount: Number(amount) || 0,
        costAmount: Number(expenseAmount) || 0,
        notes
      });

      if (!result) {
        return NextResponse.json({ success: false, error: 'Inventory item not found' }, { status: 404 });
      }

      if (mode === 'in' && recordExpense && Number(expenseAmount) > 0) {
        await db.addExpense({
          title: `Inventory Restock: ${result.item.name} (+${amount} ${result.item.unit})`,
          category: result.item.category,
          amount: Number(expenseAmount),
          date: new Date().toISOString().split('T')[0],
          notes: notes || (result.item.supplier ? `Supplier: ${result.item.supplier}` : 'Stock restock')
        });
      }

      return NextResponse.json({ success: true, item: result.item, log: result.log });
    }

    // Default: update item details
    const updated = await db.updateInventoryItemDetails(id, {
      name: body.name,
      category: body.category,
      sku: body.sku,
      unit: body.unit,
      minStock: body.minStock,
      unitPrice: body.unitPrice,
      supplier: body.supplier,
      location: body.location,
      details: body.details
    });

    if (!updated) {
      return NextResponse.json({ success: false, error: 'Inventory item not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, item: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update inventory item' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await ensureDatabaseTables();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Item ID is required' }, { status: 400 });
    }
    await db.deleteInventoryItem(id);
    return NextResponse.json({ success: true, message: 'Inventory item deleted' });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to delete inventory item' },
      { status: 500 }
    );
  }
}
