import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { name, email, phone } = await request.json();
    if (!name || !email) {
      return NextResponse.json({ success: false, error: 'Name and email are required' }, { status: 400 });
    }

    const existing = await db.findUserByEmail(email);
    if (existing) {
      return NextResponse.json({ success: true, user: existing, message: 'Account exists, signed in' });
    }

    const newUser = await db.createUser({
      name,
      email,
      phone
    });

    return NextResponse.json({ success: true, user: newUser }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Registration failed' }, { status: 500 });
  }
}
