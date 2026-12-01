import { NextRequest, NextResponse } from 'next/server';
import { User } from '@/types';

// Authorized Owner Account
// Owner: 8300602443 -> OTP 654321
const OWNER_PHONE = '8300602443';
const OWNER_OTP = '654321';

const OWNER_USER: User = {
  id: 'usr-owner-01',
  name: 'Indhu Vijay (Owner)',
  email: 'owner@tintoza.com',
  phone: '8300602443',
  role: 'owner',
};

export async function POST(request: NextRequest) {
  try {
    const { action, phone, otp } = await request.json();
    const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);

    if (!cleanPhone || cleanPhone.length < 10) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid 10-digit mobile number' },
        { status: 400 }
      );
    }

    if (cleanPhone !== OWNER_PHONE) {
      return NextResponse.json(
        { success: false, error: 'Only authorized owner mobile number is allowed to sign in.' },
        { status: 403 }
      );
    }

    // ACTION: SEND OTP
    if (action === 'send_otp') {
      return NextResponse.json({
        success: true,
        message: `Verification code sent to +91 ${cleanPhone}`,
        phone: cleanPhone,
        role: 'owner',
      });
    }

    // ACTION: VERIFY OTP
    if (action === 'verify_otp') {
      const trimmedOtp = (otp || '').trim();

      if (!trimmedOtp || trimmedOtp.length !== 6) {
        return NextResponse.json(
          { success: false, error: 'Please enter a valid 6-digit verification code' },
          { status: 400 }
        );
      }

      if (trimmedOtp === OWNER_OTP) {
        return NextResponse.json({
          success: true,
          user: OWNER_USER,
          message: 'Owner authenticated successfully.',
        });
      }

      return NextResponse.json(
        { success: false, error: 'Invalid verification code. Please check and try again.' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Invalid authentication request' },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Authentication service temporarily unavailable' },
      { status: 500 }
    );
  }
}
