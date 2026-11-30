import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { adminAuth, adminDb, adminStorage } from "@/lib/firebaseAdmin";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const isAuthorized = async (request: NextRequest, targetUserId?: string) => {
  const apiKey = request.headers.get("x-api-key");
  const validApiKey =
    process.env.INTERNAL_API_KEY || process.env.NEXT_PUBLIC_INTERNAL_API_KEY;
  if (!validApiKey || apiKey === validApiKey) return true;

  const authHeader = request.headers.get("authorization") || "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (bearerToken && adminAuth) {
    try {
      const decoded = await adminAuth.verifyIdToken(bearerToken);
      if (!targetUserId || decoded.uid === targetUserId) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
};

const getExtensionFromMime = (mime: string) => {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
};

export async function POST(request: NextRequest) {
  try {
    if (!adminAuth || !adminDb || !adminStorage) {
      return NextResponse.json(
        { error: "Firebase Admin or Storage service not available" },
        { status: 503 }
      );
    }

    const contentType = request.headers.get("content-type") || "";
    let userId = "";
    let buffer: Buffer | null = null;
    let mimeType = "image/jpeg";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      userId = String(formData.get("userId") || formData.get("uid") || "").trim();
      const file = formData.get("file");

      if (!file || typeof (file as any).arrayBuffer !== "function") {
        return NextResponse.json(
          { error: "Image file is required" },
          { status: 400 }
        );
      }

      mimeType = ((file as any).type || "image/jpeg").toLowerCase();
      const arrayBuffer = await (file as any).arrayBuffer();
      buffer = Buffer.from(arrayBuffer);
    } else {
      const body = await request.json();
      userId = String(body?.userId || body?.uid || "").trim();
      const base64 = String(body?.base64 || "").trim();
      mimeType = String(body?.mimeType || "image/jpeg").toLowerCase();

      if (!base64) {
        return NextResponse.json(
          { error: "Image data is required" },
          { status: 400 }
        );
      }

      const cleaned = base64.replace(/^data:image\/\w+;base64,/, "");
      buffer = Buffer.from(cleaned, "base64");
    }

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    if (!(await isAuthorized(request, userId))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        { error: "Unsupported image format. Please use JPG, PNG, or WebP." },
        { status: 400 }
      );
    }

    if (!buffer || buffer.length === 0) {
      return NextResponse.json(
        { error: "Uploaded image is empty" },
        { status: 400 }
      );
    }

    if (buffer.length > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Image must be smaller than 5 MB" },
        { status: 400 }
      );
    }

    const bucketName = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
    const bucket = bucketName
      ? adminStorage.bucket(bucketName)
      : adminStorage.bucket();

    const ext = getExtensionFromMime(mimeType);
    const filePath = `avatars/${userId}/${Date.now()}.${ext}`;
    const downloadToken = randomUUID();
    const storageFile = bucket.file(filePath);

    await storageFile.save(buffer, {
      metadata: {
        contentType: mimeType,
        cacheControl: "public, max-age=31536000",
        metadata: {
          firebaseStorageDownloadTokens: downloadToken,
        },
      },
    });

    const photoURL = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(
      filePath
    )}?alt=media&token=${downloadToken}`;

    await Promise.all([
      (adminAuth as any).updateUser(userId, { photoURL }),
      (adminDb as any).collection("users").doc(userId).update({
        photoURL,
        updatedAt: new Date(),
      }),
    ]);

    return NextResponse.json(
      {
        success: true,
        message: "Profile picture uploaded successfully",
        photoURL,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("❌ Error uploading profile picture:", error);
    return NextResponse.json(
      {
        error: "Failed to upload profile picture",
        details: error?.message || "Unknown error",
      },
      { status: 500 }
    );
  }
}
