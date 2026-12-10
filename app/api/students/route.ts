import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb, getActiveAuthUserSets, isUserPresentInAuth, isApiOrBearerAuthorized } from "@/lib/firebaseAdmin";

// Simple in-memory rate limiter
const rateLimitMap = new Map<string, { count: number; lastRequest: number }>();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const MAX_REQUESTS = 60; // 60 requests per minute per IP

const checkRateLimit = (ip: string) => {
  const now = Date.now();
  const userData = rateLimitMap.get(ip);

  if (!userData) {
    rateLimitMap.set(ip, { count: 1, lastRequest: now });
    return true;
  }

  if (now - userData.lastRequest > RATE_LIMIT_WINDOW) {
    userData.count = 1;
    userData.lastRequest = now;
    return true;
  }

  if (userData.count >= MAX_REQUESTS) {
    return false;
  }

  userData.count += 1;
  return true;
};

const checkApiKey = (request: NextRequest) => {
  const apiKey = request.headers.get("x-api-key");
  const validApiKey =
    process.env.INTERNAL_API_KEY || process.env.NEXT_PUBLIC_INTERNAL_API_KEY;

  if (!validApiKey) {
    console.warn(
      "⚠️ NO INTERNAL_API_KEY or NEXT_PUBLIC_INTERNAL_API_KEY is set in environment variables.",
    );
    return true;
  }

  return apiKey === validApiKey;
};

// Helper to generate a random login ID with academy prefix
const generateLoginId = () => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `ANC-${result}`;
};

export async function GET(request: NextRequest) {
  if (!(await isApiOrBearerAuthorized(request))) {
    return NextResponse.json({ error: "Invalid API Key" }, { status: 401 });
  }

  const ip = request.headers.get("x-forwarded-for") || "unknown";
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 },
    );
  }

  try {
    if (!adminDb) {
      throw new Error("Firebase Admin services not available");
    }

    const searchParams = request.nextUrl.searchParams;
    const studentId = searchParams.get("studentId");

    if (studentId) {
      // Fetch single student
      const doc = await (adminDb as any)
        .collection("users")
        .doc(studentId)
        .get();
      if (!doc.exists) {
        return NextResponse.json(
          { error: "Student not found" },
          { status: 404 },
        );
      }

      const data = doc.data();
      let trainerObj: Record<string, any> | null = null;
      if (data.trainerId) {
        try {
          const trainerDoc = await (adminDb as any)
            .collection("users")
            .doc(data.trainerId)
            .get();
          if (trainerDoc.exists) {
            const tData = trainerDoc.data();
            trainerObj = {
              id: trainerDoc.id,
              fullName: tData.fullName || "",
              phone: tData.phone || tData.phoneNumber || "",
              email: tData.email || "",
            };
          }
        } catch (tErr) {
          console.warn("Could not populate trainer details:", tErr);
        }
      }

      return NextResponse.json(
        {
          success: true,
          student: {
            id: doc.id,
            ...data,
            ...(trainerObj
              ? {
                  trainer: trainerObj,
                  trainerName: trainerObj.fullName,
                  trainerPhone: trainerObj.phone,
                  trainerEmail: trainerObj.email,
                }
              : {}),
            accountStatus: data.accountStatus || (data.isBlocked ? "frozen" : "active"),
            createdAt:
              data.createdAt?.toDate?.()?.toISOString() ||
              new Date().toISOString(),
          },
        },
        { status: 200 },
      );
    }

    // Fetch all students/staff
    const requestedRole = searchParams.get("role");
    const trainerIdFilter = searchParams.get("trainerId");

    const [snapshot, authSets] = await Promise.all([
      (adminDb as any).collection("users").get(),
      getActiveAuthUserSets(),
    ]);

    const students = snapshot.docs
      .map((doc: any) => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          accountStatus: data.accountStatus || (data.isBlocked ? "frozen" : "active"),
          createdAt:
            data.createdAt?.toDate?.()?.toISOString() ||
            new Date().toISOString(),
          lastLoginAt:
            data.lastLoginAt?.toDate?.()?.toISOString() || null,
        };
      })
      .filter((u: any) => {
        // Exclude orphaned Firestore docs whose accounts were deleted in Firebase Auth
        if (!isUserPresentInAuth(u, authSets)) return false;

        // Filter by trainerId if provided
        if (trainerIdFilter && u.trainerId !== trainerIdFilter) return false;

        // Filter by role if provided
        if (requestedRole) return u.role === requestedRole;

        // Default student/user/trainer roles
        return (
          u.role === "student" ||
          u.role === "user" ||
          u.role === "trainer" ||
          !u.role
        );
      })
      .sort(
        (a: any, b: any) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    // Resolve course details for each student (including daysCount and modulesCount)
    const coursesSnapshot = await (adminDb as any).collection("courses").get();
    const coursesMap = new Map();
    await Promise.all(
      coursesSnapshot.docs.map(async (doc: any) => {
        const courseData = doc.data();
        let daysCount = 0;
        let modulesCount = 0;
        let moduleIds: string[] = [];
        let dayIds: string[] = [];
        let days: any[] = [];
        try {
          const [daysSnap, modulesSnap] = await Promise.all([
            (adminDb as any)
              .collection("courses")
              .doc(doc.id)
              .collection("days")
              .orderBy("order", "asc")
              .get(),
            (adminDb as any).collection("courses").doc(doc.id).collection("modules").get(),
          ]);
          daysCount = daysSnap.size;
          modulesCount = modulesSnap.size;
          dayIds = daysSnap.docs.map((d: any) => d.id);
          moduleIds = modulesSnap.docs.map((m: any) => m.id);
          days = daysSnap.docs.map((d: any, idx: number) => {
            const dData = d.data();
            return {
              id: d.id,
              title: dData.title || `Day ${idx + 1}`,
              order: dData.order !== undefined ? dData.order : idx,
              dayNumber: idx + 1,
              taskTitle: dData.taskTitle || dData.task?.title || "",
              taskDescription: dData.taskDescription || dData.task?.description || "",
              taskType: dData.taskType || dData.task?.type || "speaking_recording",
              taskImageUrl:
                dData.taskImageUrl || dData.taskImage || dData.task?.imageUrl || "",
            };
          });
        } catch (subErr) {
          console.warn(`Could not fetch subcollection counts for course ${doc.id}:`, subErr);
        }

        coursesMap.set(doc.id, {
          id: doc.id,
          ...courseData,
          daysCount,
          modulesCount,
          dayIds,
          moduleIds,
          days,
        });
      })
    );

    // Resolve trainer details
    const trainersMap = new Map();
    snapshot.docs.forEach((doc: any) => {
      const d = doc.data();
      if (d.role === "trainer") {
        trainersMap.set(doc.id, d.fullName || "Trainer");
      }
    });

    const studentsWithCourses = await Promise.all(
      students.map(async (student: any) => {
        const enrolledCourseIds = student.enrolledCourses || [];
        const enrolledCoursesDetails = enrolledCourseIds
          .map((id: string) => coursesMap.get(id))
          .filter(Boolean);

        // Merge users/{studentId}/courseProgress subcollection with student.courseProgress map
        const mergedCourseProgress: Record<string, any> = {
          ...(student.courseProgress || {}),
        };
        try {
          const progSnap = await (adminDb as any)
            .collection("users")
            .doc(student.id)
            .collection("courseProgress")
            .get();
          progSnap.docs.forEach((pDoc: any) => {
            const pData = pDoc.data();
            const existing = mergedCourseProgress[pDoc.id] || {};
            mergedCourseProgress[pDoc.id] = {
              ...existing,
              ...pData,
              courseId: pDoc.id,
              startedAt:
                pData.startedAt?.toDate?.()?.toISOString() ||
                pData.startedAt ||
                existing.startedAt?.toDate?.()?.toISOString() ||
                existing.startedAt ||
                existing.enrolledAt?.toDate?.()?.toISOString() ||
                existing.enrolledAt ||
                null,
              updatedAt:
                pData.updatedAt?.toDate?.()?.toISOString() ||
                pData.updatedAt ||
                existing.updatedAt?.toDate?.()?.toISOString() ||
                existing.updatedAt ||
                null,
              watchedModuleIds: Array.isArray(pData.watchedModuleIds)
                ? pData.watchedModuleIds
                : Array.isArray(existing.watchedModuleIds)
                ? existing.watchedModuleIds
                : [],
            };
          });
        } catch (progErr) {
          console.warn(`Could not read courseProgress subcollection for ${student.id}:`, progErr);
        }

        // Normalize dates in courseEnrollments as ISO strings
        const normalizedEnrollments: Record<string, any> = {};
        if (student.courseEnrollments && typeof student.courseEnrollments === "object") {
          for (const [cId, eVal] of Object.entries<any>(student.courseEnrollments)) {
            normalizedEnrollments[cId] = {
              ...eVal,
              enrolledAt:
                eVal?.enrolledAt?.toDate?.()?.toISOString() ||
                eVal?.enrolledAt ||
                student.createdAt ||
                null,
              startedAt:
                eVal?.startedAt?.toDate?.()?.toISOString() ||
                eVal?.startedAt ||
                null,
            };
          }
        }

        return {
          ...student,
          courseProgress: mergedCourseProgress,
          courseEnrollments: normalizedEnrollments,
          trainerName: student.trainerId
            ? trainersMap.get(student.trainerId) || "Assigned Trainer"
            : null,
          enrolledCoursesDetails,
        };
      })
    );

    return NextResponse.json(
      { success: true, students: studentsWithCourses },
      { status: 200 },
    );
  } catch (error) {
    console.error("❌ Error fetching students:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch students",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  if (!checkApiKey(request)) {
    return NextResponse.json({ error: "Invalid API Key" }, { status: 401 });
  }

  const ip = request.headers.get("x-forwarded-for") || "unknown";
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 },
    );
  }

  try {
    if (!adminAuth || !adminDb) {
      throw new Error("Firebase Admin services not available");
    }

    const body = await request.json();
    const {
      email,
      fullName,
      enrolledCourses,
      phone,
      trainerId,
      customLoginId,
      initialFee,
      paymentStatus,
      paymentMethod,
      courseTitles,
      createInvoice,
      isTrainerPreviewAccount,
      trainerPreviewAccount,
    } = body;

    if (!email || !fullName) {
      return NextResponse.json(
        { error: "Email and Full Name are required" },
        { status: 400 },
      );
    }

    const normalizedEmail = String(email).trim();

    // Check if user already exists in Auth or Firestore.
    // If an account was previously permanently deleted (or closed in Firestore / orphaned in Firebase Auth
    // with no active Firestore user document), automatically purge the stale Auth/Firestore record so the
    // account can be re-created cleanly.
    let existingAuthUser: any = null;
    try {
      existingAuthUser = await (adminAuth as any).getUserByEmail(normalizedEmail);
    } catch (err: any) {
      if (err.code !== "auth/user-not-found") throw err;
    }

    // Check Firestore for any user documents with this email (case-insensitive check via exact & lowercase)
    const [exactEmailSnap, lowerEmailSnap] = await Promise.all([
      (adminDb as any).collection("users").where("email", "==", normalizedEmail).get(),
      normalizedEmail !== normalizedEmail.toLowerCase()
        ? (adminDb as any).collection("users").where("email", "==", normalizedEmail.toLowerCase()).get()
        : Promise.resolve({ docs: [] }),
    ]);

    const matchingDocsMap = new Map<string, any>();
    if (existingAuthUser?.uid) {
      const uidDoc = await (adminDb as any).collection("users").doc(existingAuthUser.uid).get();
      if (uidDoc.exists) {
        matchingDocsMap.set(uidDoc.id, uidDoc);
      }
    }
    exactEmailSnap.docs.forEach((d: any) => matchingDocsMap.set(d.id, d));
    lowerEmailSnap.docs.forEach((d: any) => matchingDocsMap.set(d.id, d));

    const matchingDocs = Array.from(matchingDocsMap.values());
    const activeDoc = matchingDocs.find((d: any) => {
      const data = d.data() || {};
      return data.accountStatus !== "closed" && data.isDeleted !== true;
    });

    if (activeDoc) {
      return NextResponse.json(
        { error: "A user with this email already exists" },
        { status: 409 },
      );
    }

    // No active Firestore user exists for this email!
    // Clean up any orphaned Firebase Auth account and any closed/deleted Firestore documents before creating the new user.
    if (existingAuthUser?.uid) {
      try {
        await (adminAuth as any).deleteUser(existingAuthUser.uid);
      } catch (cleanupAuthErr) {
        console.warn("Could not delete orphaned Firebase Auth user during re-creation:", cleanupAuthErr);
      }
    }
    if (matchingDocs.length > 0) {
      await Promise.all(
        matchingDocs.map(async (d: any) => {
          try {
            if (d.id !== existingAuthUser?.uid) {
              await (adminAuth as any).deleteUser(d.id).catch(() => {});
            }
            await d.ref.delete();
          } catch {
            // ignore
          }
        })
      );
    }

    const loginId = customLoginId || generateLoginId();

    // Get admin details from cookies
    const adminUid = request.cookies.get("uid")?.value;
    const adminName = request.cookies.get("fullName")?.value;

    // Create user in Firebase Auth with loginId as password
    const userRecord = await (adminAuth as any).createUser({
      email,
      password: loginId,
      displayName: fullName,
    });

    const now = new Date();
    const courseEnrollments: Record<string, any> = {};
    const courseProgress: Record<string, any> = {};
    if (Array.isArray(enrolledCourses)) {
      enrolledCourses.forEach((cId: string) => {
        courseEnrollments[cId] = {
          courseId: cId,
          enrolledAt: now,
        };
        courseProgress[cId] = {
          courseId: cId,
          enrolledAt: now,
          completedTasksCount: 0,
          completedDayIds: [],
          unlockedDaysCount: 1,
        };
      });
    }

    const isPreviewAccount = Boolean(isTrainerPreviewAccount || trainerPreviewAccount);

    const studentData = {
      uid: userRecord.uid,
      email,
      fullName,
      loginId, // Store the plain loginId for admin/student reference
      phone: phone || null,
      role: "student",
      isTrainerPreviewAccount: isPreviewAccount,
      trainerId: trainerId || null,
      enrolledCourses: enrolledCourses || [],
      courseEnrollments,
      courseProgress,
      accountStatus: "active",
      isBlocked: false,
      deviceId: null,
      initialFee: initialFee || null,
      paymentStatus: paymentStatus || "completed",
      createdAt: new Date(),
      authProvider: "email",
      createdByAdminUid: adminUid || null,
      createdByAdminName: adminName || "Admin",
    };

    // Save to Firestore
    await (adminDb as any)
      .collection("users")
      .doc(userRecord.uid)
      .set(studentData);

    // If an initial fee was recorded (or createInvoice is true), log it in financials
    let createdInvoice: Record<string, any> | null = null;
    const numericFee = initialFee ? Number(initialFee) : 0;
    if (numericFee > 0 || createInvoice === true) {
      try {
        const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;
        const resolvedCourseTitle = Array.isArray(courseTitles) && courseTitles.length > 0
          ? courseTitles.join(", ")
          : null;
        const financeRecord = {
          type: "revenue",
          title: `Admission Fee - ${fullName}`,
          amount: numericFee,
          currency: "INR",
          studentId: userRecord.uid,
          studentName: fullName,
          studentEmail: normalizedEmail,
          studentLoginId: loginId,
          courseId: enrolledCourses?.[0] || null,
          courseTitle: resolvedCourseTitle,
          status: paymentStatus || "completed",
          paymentMethod: paymentMethod || "UPI / Online",
          invoiceNumber,
          createdAt: new Date(),
        };
        const finRef = await (adminDb as any).collection("finances").add(financeRecord);
        createdInvoice = {
          id: finRef.id,
          ...financeRecord,
          createdAt: financeRecord.createdAt.toISOString(),
        };
      } catch (finErr) {
        console.warn("Could not auto-log admission finance record", finErr);
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: "Student registered successfully",
        student: studentData,
        invoice: createdInvoice,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("❌ Error adding student:", error);
    return NextResponse.json(
      {
        error: "Failed to add student",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await isApiOrBearerAuthorized(request))) {
    return NextResponse.json({ error: "Invalid API Key" }, { status: 401 });
  }

  const ip = request.headers.get("x-forwarded-for") || "unknown";
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 },
    );
  }

  try {
    if (!adminAuth || !adminDb) {
      throw new Error("Firebase Admin services not available");
    }

    const body = await request.json();
    const {
      studentId,
      studentIds,
      fullName,
      email,
      phone,
      enrolledCourses,
      resetDeviceId,
      role,
      trainerId,
      isBlocked,
      accountStatus,
      notes,
      isTrainerPreviewAccount,
      trainerPreviewAccount,
    } = body;

    // Handle bulk update (e.g. bulk trainer allocation, mass freeze, bulk course assignment, or trainer preview toggle)
    if (studentIds && Array.isArray(studentIds) && studentIds.length > 0) {
      const bulkUpdate: any = {};
      if (trainerId !== undefined) bulkUpdate.trainerId = trainerId || null;
      if (isBlocked !== undefined) {
        bulkUpdate.isBlocked = isBlocked;
        bulkUpdate.accountStatus = isBlocked ? "frozen" : "active";
      }
      if (accountStatus) bulkUpdate.accountStatus = accountStatus;
      if (enrolledCourses !== undefined && Array.isArray(enrolledCourses)) {
        bulkUpdate.enrolledCourses = enrolledCourses;
      }
      if (resetDeviceId) {
        bulkUpdate.deviceId = null;
        bulkUpdate.deviceName = null;
        bulkUpdate.deviceManufacturer = null;
        bulkUpdate.deviceModel = null;
        bulkUpdate.deviceOs = null;
        bulkUpdate.deviceInfo = null;
        bulkUpdate.deviceResetAt = new Date();
      }
      if (isTrainerPreviewAccount !== undefined || trainerPreviewAccount !== undefined) {
        bulkUpdate.isTrainerPreviewAccount = Boolean(
          isTrainerPreviewAccount !== undefined ? isTrainerPreviewAccount : trainerPreviewAccount
        );
      }

      const batch = (adminDb as any).batch();
      studentIds.forEach((id: string) => {
        const ref = (adminDb as any).collection("users").doc(id);
        batch.update(ref, bulkUpdate);
      });
      await batch.commit();

      return NextResponse.json(
        { success: true, message: `Updated ${studentIds.length} students` },
        { status: 200 }
      );
    }

    if (!studentId) {
      return NextResponse.json(
        { error: "Student ID is required" },
        { status: 400 },
      );
    }

    const updateData: any = {};
    if (fullName) updateData.fullName = fullName;
    if (email) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (enrolledCourses) updateData.enrolledCourses = enrolledCourses;
    if (resetDeviceId) {
      updateData.deviceId = null;
      updateData.deviceName = null;
      updateData.deviceManufacturer = null;
      updateData.deviceModel = null;
      updateData.deviceOs = null;
      updateData.deviceInfo = null;
      updateData.deviceResetAt = new Date();
    }
    if (role) updateData.role = role;
    if (trainerId !== undefined) updateData.trainerId = trainerId;
    if (isBlocked !== undefined) {
      updateData.isBlocked = isBlocked;
      if (isBlocked && !accountStatus) updateData.accountStatus = "frozen";
      if (!isBlocked && (!accountStatus || accountStatus === "frozen")) updateData.accountStatus = "active";
    }
    if (accountStatus) updateData.accountStatus = accountStatus;
    if (notes !== undefined) updateData.notes = notes;
    if (isTrainerPreviewAccount !== undefined || trainerPreviewAccount !== undefined) {
      updateData.isTrainerPreviewAccount = Boolean(
        isTrainerPreviewAccount !== undefined ? isTrainerPreviewAccount : trainerPreviewAccount
      );
    }

    await (adminDb as any)
      .collection("users")
      .doc(studentId)
      .update(updateData);

    return NextResponse.json(
      {
        success: true,
        message: "Student updated successfully",
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("❌ Error updating student:", error);
    return NextResponse.json(
      {
        error: "Failed to update student",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!checkApiKey(request)) {
    return NextResponse.json({ error: "Invalid API Key" }, { status: 401 });
  }

  const ip = request.headers.get("x-forwarded-for") || "unknown";
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 },
    );
  }

  try {
    if (!adminAuth || !adminDb) {
      throw new Error("Firebase Admin services not available");
    }

    const searchParams = request.nextUrl.searchParams;
    const studentId = searchParams.get("studentId");
    const studentIdsParam = searchParams.get("studentIds");

    let targetIds: string[] = [];
    if (studentId) {
      targetIds.push(studentId);
    }
    if (studentIdsParam) {
      studentIdsParam
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)
        .forEach((id) => {
          if (!targetIds.includes(id)) targetIds.push(id);
        });
    }

    if (targetIds.length === 0) {
      try {
        const body = await request.json();
        if (Array.isArray(body?.studentIds)) {
          body.studentIds
            .map((id: any) => String(id || "").trim())
            .filter(Boolean)
            .forEach((id: string) => {
              if (!targetIds.includes(id)) targetIds.push(id);
            });
        } else if (body?.studentId) {
          targetIds.push(String(body.studentId).trim());
        }
      } catch {
        // ignore if no JSON body
      }
    }

    if (targetIds.length === 0) {
      return NextResponse.json(
        { error: "Student ID or studentIds array is required" },
        { status: 400 },
      );
    }

    // Delete from Auth (by doc ID, stored uid, AND email lookup) and Firestore (including courseProgress subcollection)
    await Promise.all(
      targetIds.map(async (id) => {
        let studentEmail: string | null = null;
        let storedUid: string | null = null;

        try {
          const userDocRef = (adminDb as any).collection("users").doc(id);
          const userSnap = await userDocRef.get();
          if (userSnap.exists) {
            const uData = userSnap.data() || {};
            studentEmail = uData.email ? String(uData.email).trim() : null;
            storedUid = uData.uid ? String(uData.uid).trim() : null;
          }
        } catch (readErr) {
          console.warn(`Could not read student document ${id} before deletion:`, readErr);
        }

        // Collect all candidate Firebase Auth UIDs to delete
        const authUidsToDelete = new Set<string>();
        authUidsToDelete.add(id);
        if (storedUid) {
          authUidsToDelete.add(storedUid);
        }

        // Also look up the user in Firebase Auth by their email address to guarantee the email is freed from Firebase Auth
        if (studentEmail) {
          try {
            const userRecordByEmail = await (adminAuth as any).getUserByEmail(studentEmail);
            if (userRecordByEmail?.uid) {
              authUidsToDelete.add(userRecordByEmail.uid);
            }
          } catch (emailLookupErr: any) {
            if (emailLookupErr?.code !== "auth/user-not-found") {
              console.warn(`Firebase Auth email lookup warning for ${studentEmail}:`, emailLookupErr);
            }
          }
        }

        for (const uidToDelete of authUidsToDelete) {
          try {
            await (adminAuth as any).deleteUser(uidToDelete);
          } catch (authErr: any) {
            if (authErr?.code !== "auth/user-not-found") {
              console.warn(`Student Auth UID ${uidToDelete} deletion warning:`, authErr);
            }
          }
        }

        // Delete courseProgress subcollection documents if any exist
        try {
          const progSnap = await (adminDb as any)
            .collection("users")
            .doc(id)
            .collection("courseProgress")
            .get();
          await Promise.all(progSnap.docs.map((pDoc: any) => pDoc.ref.delete()));
        } catch {
          // ignore subcollection cleanup error
        }

        // Delete the Firestore user document
        try {
          await (adminDb as any).collection("users").doc(id).delete();
        } catch (dbErr) {
          console.warn(`Failed to delete student ${id} from Firestore`, dbErr);
        }
      })
    );

    return NextResponse.json(
      {
        success: true,
        deletedCount: targetIds.length,
        message:
          targetIds.length === 1
            ? "Student deleted successfully"
            : `${targetIds.length} students deleted successfully`,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("❌ Error deleting student:", error);
    return NextResponse.json(
      {
        error: "Failed to delete student",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
