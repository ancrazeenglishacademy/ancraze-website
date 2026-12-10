import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebaseAdmin';

interface StudentLoginRequest {
    email: string;
    loginId: string;
    deviceId?: string;
    deviceName?: string;
    deviceManufacturer?: string;
    deviceModel?: string;
    deviceOs?: string;
    deviceInfo?: {
        deviceName?: string;
        manufacturer?: string;
        brand?: string;
        modelName?: string;
        modelId?: string;
        osName?: string;
        osVersion?: string;
    };
}

export async function POST(request: NextRequest) {
    try {
        const body: StudentLoginRequest = await request.json();
        const {
            email,
            loginId,
            deviceId,
            deviceName,
            deviceManufacturer,
            deviceModel,
            deviceOs,
            deviceInfo,
        } = body;

        if (!email || !loginId) {
            return NextResponse.json(
                { error: 'Email and Login ID are required' },
                { status: 400 }
            );
        }

        // Check if Admin SDK is initialized
        if (!adminAuth || !adminDb) {
            return NextResponse.json(
                { error: 'Login service temporarily unavailable' },
                { status: 503 }
            );
        }

        // Find user in Firestore with this email and loginId
        const userSnapshot = await (adminDb as any)
            .collection('users')
            .where('email', '==', email)
            .where('loginId', '==', loginId)
            .limit(1)
            .get();

        if (userSnapshot.empty) {
            return NextResponse.json(
                { error: 'Invalid email or Login ID' },
                { status: 401 }
            );
        }

        const userDoc = userSnapshot.docs[0];
        const userData = userDoc.data();

        // Check if student is blocked
        if (userData.isBlocked === true) {
            return NextResponse.json(
                { error: 'Your account has been blocked. Please contact support.', message: 'Your account has been blocked. Please contact support.' },
                { status: 403 }
            );
        }

        const isExemptFromDeviceLock = Boolean(
            userData.role === 'trainer' ||
            userData.role === 'admin' ||
            userData.role === 'superadmin' ||
            userData.isTrainerPreviewAccount ||
            userData.trainerPreviewAccount
        );

        // Single-device login enforcement for students
        if (!isExemptFromDeviceLock && userData.deviceId) {
            if (!deviceId || userData.deviceId !== deviceId) {
                const msg =
                    'Only one device is allowed to login at a time. Please log out from your previous device or contact your trainer to reset your device.';
                return NextResponse.json(
                    {
                        success: false,
                        code: 'DEVICE_LOCKED',
                        error: msg,
                        message: msg,
                    },
                    { status: 403 }
                );
            }
        }

        const resolvedManufacturer =
            deviceManufacturer || deviceInfo?.manufacturer || deviceInfo?.brand || null;
        const resolvedModel =
            deviceModel || deviceInfo?.modelName || deviceInfo?.modelId || null;
        const resolvedOs =
            deviceOs ||
            [deviceInfo?.osName, deviceInfo?.osVersion].filter(Boolean).join(' ') ||
            null;
        const resolvedDeviceName =
            deviceName ||
            deviceInfo?.deviceName ||
            [resolvedManufacturer, resolvedModel].filter(Boolean).join(' ') ||
            null;

        // Store active device metadata and lastLoginAt
        const loginMetadataUpdate: Record<string, any> = {
            lastLoginAt: new Date(),
        };
        if (deviceId) {
            loginMetadataUpdate.deviceId = deviceId;
            loginMetadataUpdate.deviceName = resolvedDeviceName;
            loginMetadataUpdate.deviceManufacturer = resolvedManufacturer;
            loginMetadataUpdate.deviceModel = resolvedModel;
            loginMetadataUpdate.deviceOs = resolvedOs;
            if (deviceInfo) {
                loginMetadataUpdate.deviceInfo = deviceInfo;
            }
        }
        await userDoc.ref.update(loginMetadataUpdate);

        const uid = userData.uid;
        const enrolledCourses = userData.enrolledCourses || [];

        // Authenticate using Firebase REST API with loginId as password
        const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
        if (!apiKey) {
            return NextResponse.json(
                { error: 'Firebase API key not configured' },
                { status: 500 }
            );
        }

        const authResponse = await fetch(
            `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email,
                    password: loginId,
                    returnSecureToken: true,
                }),
            }
        );

        const authData = await authResponse.json();

        if (!authResponse.ok) {
            console.error('Firebase REST API error:', authData);
            return NextResponse.json(
                { error: 'Authentication failed' },
                { status: 401 }
            );
        }

        const idToken = authData.idToken;

        // Build full user payload from DB to store in cookie
        const resolvedRole = userData.role || 'student';
        const userPayload = {
            uid,
            email: authData.email,
            fullName: userData.fullName || '',
            loginId: userData.loginId || loginId,
            role: resolvedRole,
            isTrainerPreviewAccount: Boolean(
                resolvedRole === 'trainer' ||
                userData.isTrainerPreviewAccount ||
                userData.trainerPreviewAccount
            ),
            isBlocked: userData.isBlocked || false,
            enrolledCourses,
            phone: userData.phone || null,
            deviceId: deviceId || userData.deviceId || null,
            deviceName: resolvedDeviceName || userData.deviceName || null,
            deviceManufacturer: resolvedManufacturer || userData.deviceManufacturer || null,
            deviceModel: resolvedModel || userData.deviceModel || null,
            deviceOs: resolvedOs || userData.deviceOs || null,
            lastOpenedCourseId: userData.lastOpenedCourseId || null,
            createdAt: userData.createdAt || null,
            createdByAdminName: userData.createdByAdminName || null,
            photoURL: userData.photoURL || null,
        };

        const response = NextResponse.json(
            {
                success: true,
                message: 'Login successful',
                user: userPayload,
                idToken,
            },
            { status: 200 }
        );

        const cookieOptions = {
            httpOnly: false,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax' as const,
            maxAge: 60 * 60 * 24 * 7,
            path: '/',
        };

        // Store full user object as JSON cookie
        response.cookies.set('userData', JSON.stringify(userPayload), cookieOptions);

        response.cookies.set('authToken', idToken, { ...cookieOptions, httpOnly: true });
        response.cookies.set('role', resolvedRole, cookieOptions);
        response.cookies.set('uid', uid, { ...cookieOptions, httpOnly: true });
        response.cookies.set('fullName', userData.fullName || '', cookieOptions);
        response.cookies.set('email', authData.email || '', cookieOptions);

        return response;
    } catch (error: any) {
        console.error('Student login error:', error);
        return NextResponse.json(
            { error: error.message || 'Login failed' },
            { status: 500 }
        );
    }
}
