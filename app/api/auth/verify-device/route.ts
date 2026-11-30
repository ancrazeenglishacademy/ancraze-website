import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    if (!adminDb) {
      return NextResponse.json({ valid: true });
    }

    const searchParams = request.nextUrl.searchParams;
    const studentId =
      searchParams.get('studentId') ||
      searchParams.get('userId') ||
      searchParams.get('uid');
    const deviceId = searchParams.get('deviceId');

    if (!studentId || !deviceId) {
      return NextResponse.json({ valid: true });
    }

    const userDoc = await (adminDb as any).collection('users').doc(studentId).get();
    if (!userDoc.exists) {
      return NextResponse.json(
        {
          valid: false,
          reason: 'USER_NOT_FOUND',
          message: 'Account not found. Please sign in again.',
        },
        { status: 200 }
      );
    }

    const userData = userDoc.data();
    if (userData.isBlocked === true) {
      return NextResponse.json(
        {
          valid: false,
          reason: 'BLOCKED',
          message: 'Your account has been blocked. Please contact support.',
        },
        { status: 200 }
      );
    }

    const isExempt = Boolean(
      userData.role === 'trainer' ||
        userData.role === 'admin' ||
        userData.role === 'superadmin' ||
        userData.isTrainerPreviewAccount ||
        userData.trainerPreviewAccount
    );

    if (isExempt) {
      return NextResponse.json({ valid: true });
    }

    if (!userData.deviceId) {
      return NextResponse.json(
        {
          valid: false,
          reason: 'DEVICE_RESET',
          message: 'Your device session was reset by an administrator. Please sign in again.',
        },
        { status: 200 }
      );
    }

    if (userData.deviceId !== deviceId) {
      return NextResponse.json(
        {
          valid: false,
          reason: 'DEVICE_MISMATCH',
          message: 'This account is logged in on another device. Only one device is allowed at a time.',
        },
        { status: 200 }
      );
    }

    return NextResponse.json({ valid: true });
  } catch (error: any) {
    console.error('Verify device error:', error);
    return NextResponse.json({ valid: true });
  }
}
