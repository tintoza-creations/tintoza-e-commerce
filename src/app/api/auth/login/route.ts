import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { email, name } = await request.json();
    if (!email) {
      return NextResponse.json({ success: false, error: 'Email is required' }, { status: 400 });
    }

    let user = await db.findUserByEmail(email);
    if (!user) {
      user = await db.createUser({
        name: name || email.split('@')[0],
        email
      });
    }

    return NextResponse.json({ success: true, user });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Sign in failed' }, { status: 500 });
  }
}
