import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";

const checkApiKey = (request: NextRequest) => {
  const apiKey = request.headers.get("x-api-key");
  const validApiKey =
    process.env.INTERNAL_API_KEY || process.env.NEXT_PUBLIC_INTERNAL_API_KEY;

  if (!validApiKey) {
    return true;
  }
  return apiKey === validApiKey;
};

const toIsoString = (val: any): string => {
  if (!val) return new Date().toISOString();
  if (typeof val === "string") return val;
  if (typeof val?.toDate === "function") return val.toDate().toISOString();
  if (val instanceof Date) return val.toISOString();
  if (typeof val?._seconds === "number") return new Date(val._seconds * 1000).toISOString();
  return new Date().toISOString();
};

const generateRefNumber = (type: string) => {
  const suffix = Date.now().toString().slice(-6);
  if (type === "payroll") return `PAY-${suffix}`;
  if (type === "expense") return `EXP-${suffix}`;
  if (type === "refund") return `REF-${suffix}`;
  return `INV-${suffix}`;
};

export async function GET(request: NextRequest) {
  if (!checkApiKey(request)) {
    return NextResponse.json({ error: "Invalid API Key" }, { status: 401 });
  }

  try {
    if (!adminDb) {
      throw new Error("Firebase Admin not configured");
    }

    const searchParams = request.nextUrl.searchParams;
    const typeFilter = searchParams.get("type");
    const statusFilter = searchParams.get("status");
    const monthFilter = searchParams.get("month"); // YYYY-MM

    const snapshot = await (adminDb as any)
      .collection("finances")
      .orderBy("createdAt", "desc")
      .get();

    const allRecords = snapshot.docs.map((doc: any) => {
      const data = doc.data();
      const createdAtIso = toIsoString(data.createdAt);
      const effectiveDateIso = data.transactionDate
        ? toIsoString(data.transactionDate)
        : createdAtIso;
      return {
        id: doc.id,
        ...data,
        amount: Number(data.amount) || 0,
        discount: Number(data.discount) || 0,
        taxAmount: Number(data.taxAmount) || 0,
        category:
          data.category ||
          (data.type === "payroll"
            ? "Staff Payroll"
            : data.type === "expense"
            ? "Operating Expense"
            : data.type === "refund"
            ? "Student Refund"
            : "Course Fee"),
        createdAt: createdAtIso,
        transactionDate: effectiveDateIso,
      };
    });

    // Apply month filter before aggregations if specified
    const monthScopedRecords =
      monthFilter && monthFilter !== "all"
        ? allRecords.filter((r: any) =>
            String(r.transactionDate || r.createdAt).startsWith(monthFilter)
          )
        : allRecords;

    // Full LMS Accounting Aggregations
    let totalRevenue = 0;
    let pendingBalances = 0;
    let totalExpenses = 0;
    let pendingExpenses = 0;
    let totalPayroll = 0;
    let pendingPayroll = 0;
    let totalRefunds = 0;
    let totalTaxCollected = 0;
    let totalDiscounts = 0;

    const categoryBreakdown: Record<
      string,
      { category: string; type: string; amount: number; count: number }
    > = {};

    const monthlyMap: Record<
      string,
      {
        month: string;
        revenue: number;
        payroll: number;
        expenses: number;
        refunds: number;
        net: number;
      }
    > = {};

    monthScopedRecords.forEach((r: any) => {
      const amt = Number(r.amount) || 0;
      const status = String(r.status || "completed").toLowerCase();
      const type = String(r.type || "revenue").toLowerCase();
      const monthKey = String(r.transactionDate || r.createdAt).slice(0, 7);

      if (!monthlyMap[monthKey]) {
        monthlyMap[monthKey] = {
          month: monthKey,
          revenue: 0,
          payroll: 0,
          expenses: 0,
          refunds: 0,
          net: 0,
        };
      }

      if (type === "revenue") {
        if (status === "completed" || status === "paid") {
          totalRevenue += amt;
          totalTaxCollected += Number(r.taxAmount) || 0;
          totalDiscounts += Number(r.discount) || 0;
          monthlyMap[monthKey].revenue += amt;
        } else if (status === "pending") {
          pendingBalances += amt;
        } else if (status === "refunded") {
          totalRefunds += amt;
          monthlyMap[monthKey].refunds += amt;
        }
      } else if (type === "payroll") {
        if (status === "completed" || status === "paid") {
          totalPayroll += amt;
          monthlyMap[monthKey].payroll += amt;
        } else if (status === "pending") {
          pendingPayroll += amt;
        }
      } else if (type === "expense") {
        if (status === "completed" || status === "paid") {
          totalExpenses += amt;
          monthlyMap[monthKey].expenses += amt;
        } else if (status === "pending") {
          pendingExpenses += amt;
        }
      } else if (type === "refund") {
        if (status !== "cancelled") {
          totalRefunds += amt;
          monthlyMap[monthKey].refunds += amt;
        }
      }

      if (status === "completed" || status === "paid" || type === "refund") {
        const catKey = `${type}:${r.category}`;
        if (!categoryBreakdown[catKey]) {
          categoryBreakdown[catKey] = {
            category: r.category,
            type,
            amount: 0,
            count: 0,
          };
        }
        categoryBreakdown[catKey].amount += amt;
        categoryBreakdown[catKey].count += 1;
      }
    });

    Object.values(monthlyMap).forEach((m) => {
      m.net = m.revenue - m.refunds - m.payroll - m.expenses;
    });

    const monthlyTrend = Object.values(monthlyMap)
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);

    const grossIncome = totalRevenue - totalRefunds;
    const totalOutflows = totalPayroll + totalExpenses + totalRefunds;
    const netProfit = totalRevenue - totalOutflows;
    const profitMarginPercent =
      totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0;

    let filteredRecords = monthScopedRecords;
    if (typeFilter && typeFilter !== "all") {
      filteredRecords = filteredRecords.filter((r: any) => r.type === typeFilter);
    }
    if (statusFilter && statusFilter !== "all") {
      filteredRecords = filteredRecords.filter((r: any) => r.status === statusFilter);
    }

    return NextResponse.json({
      success: true,
      records: filteredRecords,
      summary: {
        totalRevenue,
        grossIncome,
        pendingBalances,
        totalPayroll,
        pendingPayroll,
        totalExpenses,
        pendingExpenses,
        totalRefunds,
        totalOutflows,
        totalTaxCollected,
        totalDiscounts,
        netProfit,
        profitMarginPercent,
        totalTransactions: filteredRecords.length,
        categoryBreakdown: Object.values(categoryBreakdown).sort(
          (a, b) => b.amount - a.amount
        ),
        monthlyTrend,
      },
    });
  } catch (error: any) {
    console.error("Error fetching finances:", error);
    return NextResponse.json(
      { error: "Failed to fetch financial data", details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!checkApiKey(request)) {
    return NextResponse.json({ error: "Invalid API Key" }, { status: 401 });
  }

  try {
    if (!adminDb) {
      throw new Error("Firebase Admin not configured");
    }

    const body = await request.json();
    const {
      type = "revenue",
      category,
      title,
      amount,
      discount = 0,
      taxAmount = 0,
      currency = "INR",
      studentId = null,
      studentName = null,
      studentEmail = null,
      studentLoginId = null,
      staffId = null,
      staffName = null,
      staffRole = null,
      payPeriod = null,
      courseId = null,
      courseTitle = null,
      status = "completed",
      paymentMethod = "UPI / Online",
      invoiceNumber,
      transactionDate,
      notes = "",
    } = body;

    if (!title || amount === undefined || amount === null) {
      return NextResponse.json(
        { error: "Title and amount are required" },
        { status: 400 }
      );
    }

    const resolvedCategory =
      category ||
      (type === "payroll"
        ? "Trainer Payroll"
        : type === "expense"
        ? "Operating Expense"
        : type === "refund"
        ? "Student Refund"
        : "Course Fee");

    const now = new Date();
    const parsedDate = transactionDate ? new Date(transactionDate) : now;
    const validDate = !isNaN(parsedDate.getTime()) ? parsedDate : now;

    const newRecord = {
      type,
      category: resolvedCategory,
      title: String(title).trim(),
      amount: Number(amount),
      discount: Number(discount) || 0,
      taxAmount: Number(taxAmount) || 0,
      currency,
      studentId,
      studentName,
      studentEmail,
      studentLoginId,
      staffId,
      staffName,
      staffRole,
      payPeriod,
      courseId,
      courseTitle,
      status,
      paymentMethod,
      invoiceNumber: invoiceNumber || generateRefNumber(type),
      notes: String(notes || "").trim(),
      transactionDate: validDate,
      createdAt: now,
    };

    const docRef = await (adminDb as any).collection("finances").add(newRecord);

    return NextResponse.json(
      {
        success: true,
        message: "Financial record added successfully",
        record: {
          id: docRef.id,
          ...newRecord,
          transactionDate: validDate.toISOString(),
          createdAt: now.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error creating financial record:", error);
    return NextResponse.json(
      { error: "Failed to save record", details: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!checkApiKey(request)) {
    return NextResponse.json({ error: "Invalid API Key" }, { status: 401 });
  }

  try {
    if (!adminDb) {
      throw new Error("Firebase Admin not configured");
    }

    const body = await request.json();
    const { id, status, amount, paymentMethod, notes, category, title } = body;

    if (!id) {
      return NextResponse.json({ error: "Record ID is required" }, { status: 400 });
    }

    const updateData: Record<string, any> = { updatedAt: new Date() };
    if (status) updateData.status = status;
    if (amount !== undefined) updateData.amount = Number(amount);
    if (paymentMethod) updateData.paymentMethod = paymentMethod;
    if (notes !== undefined) updateData.notes = notes;
    if (category) updateData.category = category;
    if (title) updateData.title = title;

    await (adminDb as any).collection("finances").doc(id).update(updateData);

    return NextResponse.json({
      success: true,
      message: "Financial record updated",
    });
  } catch (error: any) {
    console.error("Error updating financial record:", error);
    return NextResponse.json(
      { error: "Failed to update record", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!checkApiKey(request)) {
    return NextResponse.json({ error: "Invalid API Key" }, { status: 401 });
  }

  try {
    if (!adminDb) {
      throw new Error("Firebase Admin not configured");
    }

    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Record ID required" }, { status: 400 });
    }

    await (adminDb as any).collection("finances").doc(id).delete();

    return NextResponse.json({ success: true, message: "Record deleted" });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to delete record", details: error.message },
      { status: 500 }
    );
  }
}
