import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ExpenseCategory } from '@/enums/category.enum';

export async function GET() {
  try {
    const expenses = await db.getExpenses();
    const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    return NextResponse.json({ success: true, totalExpenses, expenses });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Failed to fetch studio expenses' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, category, amount, date, notes } = body;

    if (!title || !amount) {
      return NextResponse.json({ success: false, error: 'Expense title and amount are required' }, { status: 400 });
    }

    const newExpense = await db.addExpense({
      title,
      category: category || ExpenseCategory.RAW_MATERIALS,
      amount: Number(amount),
      date: date || new Date().toISOString().split('T')[0],
      notes: notes || ''
    });

    return NextResponse.json({ success: true, expense: newExpense }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Failed to record expense' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ success: false, error: 'Expense ID required' }, { status: 400 });
    await db.deleteExpense(id);
    return NextResponse.json({ success: true, message: 'Expense deleted' });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Failed to delete expense' }, { status: 500 });
  }
}
