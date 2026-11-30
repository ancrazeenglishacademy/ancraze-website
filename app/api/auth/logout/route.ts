import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';

export async function POST(request: NextRequest) {
  try {
    let studentId: string | undefined;
    let deviceId: string | undefined;

    try {
      const body = await request.json();
      studentId = body?.studentId || body?.userId || body?.uid;
      deviceId = body?.deviceId;
    } catch {
      // Web logout may send an empty body
    }

    if (studentId && adminDb) {
      const userRef = (adminDb as any).collection('users').doc(studentId);
      const userDoc = await userRef.get();
      if (userDoc.exists) {
        const userData = userDoc.data();
        if (!userData.deviceId || !deviceId || userData.deviceId === deviceId) {
          await userRef.update({
            deviceId: null,
            deviceName: null,
            deviceManufacturer: null,
            deviceModel: null,
            deviceOs: null,
            deviceInfo: null,
          });
        }
      }
    }

    const response = NextResponse.json(
      {
        success: true,
        message: 'Logout successful',
      },
      { status: 200 }
    );

    // Clear authentication cookies with delete method
    response.cookies.delete('authToken');
    response.cookies.delete('role');
    response.cookies.delete('uid');
    response.cookies.delete('userData');
    response.cookies.delete('fullName');
    response.cookies.delete('email');
    response.cookies.delete('photoURL');

    return response;
  } catch (error: any) {
    console.error('Logout error:', error);

    return NextResponse.json(
      { error: error.message || 'Logout failed' },
      { status: 500 }
    );
  }
}
