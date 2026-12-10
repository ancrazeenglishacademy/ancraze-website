"use client";

import { useState, useEffect, useMemo } from "react";
import {
  IndianRupee,
  TrendingUp,
  TrendingDown,
  Clock,
  Plus,
  Search,
  Filter,
  Loader,
  X,
  Download,
  CheckCircle2,
  Trash2,
  Users,
  Wallet,
  RotateCcw,
  FileSpreadsheet,
  Calendar,
  BarChart3,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { downloadInvoicePdf } from "@/lib/invoicePdf";

type EntryType = "revenue" | "payroll" | "expense" | "refund";

interface FinanceRecord {
  id: string;
  type: EntryType;
  category: string;
  title: string;
  amount: number;
  discount?: number;
  taxAmount?: number;
  currency: string;
  studentId?: string | null;
  studentName?: string | null;
  studentEmail?: string | null;
  studentLoginId?: string | null;
  staffId?: string | null;
  staffName?: string | null;
  staffRole?: string | null;
  payPeriod?: string | null;
  courseTitle?: string | null;
  status: "completed" | "pending" | "refunded" | "cancelled";
  paymentMethod: string;
  invoiceNumber: string;
  notes?: string;
  transactionDate?: string;
  createdAt: string;
}

interface StaffOption {
  id: string;
  fullName: string;
  role: string;
  email: string;
}

const CATEGORY_OPTIONS: Record<EntryType, string[]> = {
  revenue: [
    "Admission Fee",
    "Course Installment",
    "Course Renewal",
    "Workshop / Live Batch",
    "Other Income",
  ],
  payroll: [
    "Trainer Salary",
    "Trainer Commission",
    "Admin / Staff Salary",
    "Performance Bonus",
    "Faculty Payout",
  ],
  expense: [
    "Video Hosting (Mux)",
    "Cloud & Server Hosting",
    "Marketing & Ads",
    "Software & Subscriptions",
    "Office & Utilities",
    "Content Production",
    "Other Operating Expense",
  ],
  refund: [
    "Student Refund",
    "Partial Fee Adjustment",
    "Duplicate Payment Reversal",
  ],
};

export default function AccountingConsole({
  title = "Academy Accounting & Financial Ledger",
  subtitle = "Complete LMS accounting for course income, trainer & staff payroll, operating expenses, refunds, and branded PDF invoices",
}: {
  title?: string;
  subtitle?: string;
}) {
  const [records, setRecords] = useState<FinanceRecord[]>([]);
  const [staffList, setStaffList] = useState<StaffOption[]>([]);
  const [summary, setSummary] = useState({
    totalRevenue: 0,
    grossIncome: 0,
    pendingBalances: 0,
    totalPayroll: 0,
    pendingPayroll: 0,
    totalExpenses: 0,
    pendingExpenses: 0,
    totalRefunds: 0,
    totalOutflows: 0,
    totalTaxCollected: 0,
    totalDiscounts: 0,
    netProfit: 0,
    profitMarginPercent: 0,
    totalTransactions: 0,
    categoryBreakdown: [] as { category: string; type: string; amount: number; count: number }[],
    monthlyTrend: [] as {
      month: string;
      revenue: number;
      payroll: number;
      expenses: number;
      refunds: number;
      net: number;
    }[],
  });

  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [monthFilter, setMonthFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Add Entry Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [formType, setFormType] = useState<EntryType>("revenue");
  const [category, setCategory] = useState(CATEGORY_OPTIONS.revenue[0]);
  const [entryTitle, setEntryTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [discount, setDiscount] = useState("");
  const [taxAmount, setTaxAmount] = useState("");
  const [studentName, setStudentName] = useState("");
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [payPeriod, setPayPeriod] = useState(() => {
    const d = new Date();
    return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  });
  const [paymentMethod, setPaymentMethod] = useState("UPI / Online");
  const [status, setStatus] = useState<"completed" | "pending">("completed");
  const [transactionDate, setTransactionDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState("");

  useEffect(() => {
    fetchFinances();
  }, [filterType, filterStatus, monthFilter]);

  useEffect(() => {
    fetchStaff();
  }, []);

  const fetchStaff = async () => {
    try {
      const res = await fetch("/api/users", {
        headers: {
          "x-api-key": process.env.NEXT_PUBLIC_INTERNAL_API_KEY || "",
        },
      });
      if (res.ok) {
        const data = await res.json();
        const staff = (data.users || []).filter(
          (u: any) => u.role === "trainer" || u.role === "admin" || u.role === "superadmin"
        );
        setStaffList(staff);
      }
    } catch (err) {
      console.error("Failed to fetch staff for payroll:", err);
    }
  };

  const fetchFinances = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filterType !== "all") params.set("type", filterType);
      if (filterStatus !== "all") params.set("status", filterStatus);
      if (monthFilter !== "all") params.set("month", monthFilter);

      const res = await fetch(`/api/finances?${params.toString()}`, {
        headers: {
          "x-api-key": process.env.NEXT_PUBLIC_INTERNAL_API_KEY || "",
        },
      });

      if (!res.ok) throw new Error("Failed to fetch finances");
      const data = await res.json();
      setRecords(data.records || []);
      if (data.summary) setSummary(data.summary);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleTypeSwitch = (nextType: EntryType) => {
    setFormType(nextType);
    setCategory(CATEGORY_OPTIONS[nextType][0]);
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryTitle || !amount) return;

    const chosenStaff = staffList.find((s) => s.id === selectedStaffId);

    try {
      setModalLoading(true);
      const res = await fetch("/api/finances", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.NEXT_PUBLIC_INTERNAL_API_KEY || "",
        },
        body: JSON.stringify({
          type: formType,
          category,
          title: entryTitle,
          amount: Number(amount),
          discount: discount ? Number(discount) : 0,
          taxAmount: taxAmount ? Number(taxAmount) : 0,
          studentName: formType === "revenue" || formType === "refund" ? studentName || null : null,
          staffId: formType === "payroll" ? chosenStaff?.id || null : null,
          staffName: formType === "payroll" ? chosenStaff?.fullName || null : null,
          staffRole: formType === "payroll" ? chosenStaff?.role || null : null,
          payPeriod: formType === "payroll" ? payPeriod || null : null,
          paymentMethod,
          status,
          transactionDate,
          notes,
        }),
      });

      if (!res.ok) throw new Error("Failed to add accounting entry");

      setShowAddModal(false);
      setEntryTitle("");
      setAmount("");
      setDiscount("");
      setTaxAmount("");
      setStudentName("");
      setSelectedStaffId("");
      setNotes("");
      await fetchFinances();
    } catch (err: any) {
      alert(err.message || "Failed to save accounting entry");
    } finally {
      setModalLoading(false);
    }
  };

  const handleMarkCompleted = async (id: string) => {
    try {
      setUpdatingId(id);
      const res = await fetch("/api/finances", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.NEXT_PUBLIC_INTERNAL_API_KEY || "",
        },
        body: JSON.stringify({ id, status: "completed" }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      await fetchFinances();
    } catch (err: any) {
      alert(err.message || "Error updating status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteRecord = async (id: string, recordTitle: string) => {
    if (!confirm(`Delete "${recordTitle}" from the ledger?`)) return;
    try {
      setUpdatingId(id);
      const res = await fetch(`/api/finances?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: {
          "x-api-key": process.env.NEXT_PUBLIC_INTERNAL_API_KEY || "",
        },
      });
      if (!res.ok) throw new Error("Failed to delete entry");
      await fetchFinances();
    } catch (err: any) {
      alert(err.message || "Error deleting entry");
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.title?.toLowerCase().includes(q) ||
        r.category?.toLowerCase().includes(q) ||
        r.studentName?.toLowerCase().includes(q) ||
        r.staffName?.toLowerCase().includes(q) ||
        r.invoiceNumber?.toLowerCase().includes(q)
    );
  }, [records, searchQuery]);

  const handleExportCsv = () => {
    const headers = [
      "Date",
      "Reference",
      "Type",
      "Category",
      "Title",
      "Party (Student/Staff)",
      "Amount (INR)",
      "Status",
      "Payment Method",
      "Notes",
    ];
    const rows = filteredRecords.map((r) => [
      new Date(r.transactionDate || r.createdAt).toLocaleDateString("en-IN"),
      r.invoiceNumber || "",
      r.type,
      r.category || "",
      `"${String(r.title || "").replace(/"/g, '""')}"`,
      `"${String(r.studentName || r.staffName || "").replace(/"/g, '""')}"`,
      r.type === "revenue" ? r.amount : -r.amount,
      r.status,
      r.paymentMethod || "",
      `"${String(r.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Ancraze-Accounting-Ledger-${monthFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">{title}</h1>
          <p className="text-xs text-slate-500 font-medium">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm">
            <Calendar size={14} className="text-slate-400" />
            <input
              type="month"
              value={monthFilter === "all" ? "" : monthFilter}
              onChange={(e) => setMonthFilter(e.target.value || "all")}
              className="text-xs font-bold text-slate-700 outline-none bg-transparent"
            />
            {monthFilter !== "all" && (
              <button
                type="button"
                onClick={() => setMonthFilter("all")}
                className="text-[10px] font-black text-[#2A0066] hover:underline"
              >
                All
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition shadow-sm flex items-center gap-1.5"
          >
            <FileSpreadsheet size={15} className="text-emerald-600" /> Export CSV
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 bg-[#2A0066] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-[#2A0066]/20 hover:opacity-95 transition flex items-center gap-2"
          >
            <Plus size={16} /> Record Entry
          </button>
        </div>
      </div>

      {/* 5 Accounting KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="p-5 bg-white rounded-3xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Total Income
            </span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <TrendingUp size={17} />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">
            ₹{summary.totalRevenue.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-emerald-700 font-bold mt-1">
            Net of Refunds: ₹{summary.grossIncome.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="p-5 bg-white rounded-3xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Net Profit
            </span>
            <div className="p-2 bg-[#2A0066]/10 text-[#2A0066] rounded-xl">
              <IndianRupee size={17} />
            </div>
          </div>
          <p
            className={`text-2xl font-black ${
              summary.netProfit >= 0 ? "text-[#2A0066]" : "text-rose-600"
            }`}
          >
            ₹{summary.netProfit.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-slate-500 font-bold mt-1">
            Margin: {summary.profitMarginPercent}%
          </p>
        </div>

        <div className="p-5 bg-white rounded-3xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Staff & Trainer Payroll
            </span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Users size={17} />
            </div>
          </div>
          <p className="text-2xl font-black text-indigo-700">
            ₹{summary.totalPayroll.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-slate-400 font-bold mt-1">
            Pending Payroll: ₹{summary.pendingPayroll.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="p-5 bg-white rounded-3xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Operating Expenses
            </span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <Wallet size={17} />
            </div>
          </div>
          <p className="text-2xl font-black text-rose-600">
            ₹{summary.totalExpenses.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-slate-400 font-bold mt-1">
            Pending Bills: ₹{summary.pendingExpenses.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="p-5 bg-white rounded-3xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Pending & Refunds
            </span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <RotateCcw size={17} />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-600">
            ₹{summary.pendingBalances.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-rose-600 font-bold mt-1">
            Refunds Issued: ₹{summary.totalRefunds.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Monthly Cashflow & Category Breakdown */}
      {(summary.monthlyTrend.length > 0 || summary.categoryBreakdown.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <BarChart3 size={16} className="text-[#2A0066]" /> Monthly Cashflow Summary
              </h2>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Last 6 Months</span>
            </div>
            <div className="space-y-2.5">
              {summary.monthlyTrend.map((m) => (
                <div key={m.month} className="p-3 bg-slate-50 rounded-2xl flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-slate-700">{m.month}</span>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
                    <span className="text-emerald-700">+₹{m.revenue.toLocaleString("en-IN")}</span>
                    <span className="text-indigo-700">Pay: -₹{m.payroll.toLocaleString("en-IN")}</span>
                    <span className="text-rose-600">
                      Exp/Ref: -₹{(m.expenses + m.refunds).toLocaleString("en-IN")}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-lg font-black ${
                        m.net >= 0 ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      Net: ₹{m.net.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-3">
            <h2 className="text-sm font-black text-slate-900">Category Breakdown</h2>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {summary.categoryBreakdown.map((c) => (
                <div
                  key={`${c.type}-${c.category}`}
                  className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                        c.type === "revenue"
                          ? "bg-emerald-100 text-emerald-800"
                          : c.type === "payroll"
                          ? "bg-indigo-100 text-indigo-800"
                          : c.type === "refund"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {c.type}
                    </span>
                    <span className="font-bold text-slate-800">{c.category}</span>
                    <span className="text-[11px] text-slate-400">({c.count})</span>
                  </div>
                  <span className="font-black text-slate-900">
                    ₹{c.amount.toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search invoice #, student, staff, category, or title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none focus:border-[#2A0066] transition text-slate-900"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <Filter size={15} className="text-slate-400" />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer"
          >
            <option value="all">All Types</option>
            <option value="revenue">Income / Fees</option>
            <option value="payroll">Staff & Trainer Payroll</option>
            <option value="expense">Operating Expenses</option>
            <option value="refund">Student Refunds</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="completed">Completed / Paid</option>
            <option value="pending">Pending</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      </div>

      {/* Accounting Ledger Table */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center flex flex-col items-center justify-center gap-2">
            <Loader size={24} className="animate-spin text-[#2A0066]" />
            <p className="text-xs font-bold text-slate-400">Loading accounting ledger...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="py-20 text-center text-slate-400 text-xs font-bold">
            No accounting entries found for this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4">Entry & Party</th>
                  <th className="px-4 py-4">Category</th>
                  <th className="px-4 py-4">Ref / Invoice #</th>
                  <th className="px-4 py-4">Type</th>
                  <th className="px-4 py-4">Amount</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-4 py-4">Date</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60 transition">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-bold text-slate-900 text-xs sm:text-sm">{r.title}</p>
                        {(r.studentName || r.staffName) && (
                          <p className="text-[11px] text-slate-500 font-medium">
                            {r.staffName
                              ? `Staff: ${r.staffName}${r.payPeriod ? ` (${r.payPeriod})` : ""}`
                              : `Student: ${r.studentName}`}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-xs font-bold text-slate-600">{r.category}</td>
                    <td className="px-4 py-4">
                      <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200">
                        {r.invoiceNumber}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`capitalize px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          r.type === "revenue"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                            : r.type === "payroll"
                            ? "bg-indigo-50 text-indigo-700 border border-indigo-100"
                            : r.type === "expense"
                            ? "bg-slate-100 text-slate-700 border border-slate-200"
                            : "bg-rose-50 text-rose-700 border border-rose-100"
                        }`}
                      >
                        {r.type}
                      </span>
                    </td>
                    <td
                      className={`px-4 py-4 font-black text-sm ${
                        r.type === "revenue" ? "text-emerald-700" : "text-slate-900"
                      }`}
                    >
                      {r.type === "revenue" ? "+" : "-"}₹{Number(r.amount || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          r.status === "completed"
                            ? "bg-emerald-100 text-emerald-800"
                            : r.status === "pending"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-400 font-medium">
                      {new Date(r.transactionDate || r.createdAt).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {r.status === "pending" && (
                          <button
                            type="button"
                            disabled={updatingId === r.id}
                            onClick={() => handleMarkCompleted(r.id)}
                            className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white rounded-xl text-[11px] font-bold transition inline-flex items-center gap-1"
                            title="Mark as Paid / Completed"
                          >
                            <CheckCircle2 size={13} /> Mark Paid
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            downloadInvoicePdf({
                              invoiceNumber:
                                r.invoiceNumber || `INV-${r.id.slice(0, 6).toUpperCase()}`,
                              studentName: r.studentName || r.staffName || "Account Holder",
                              studentEmail: r.studentEmail || null,
                              studentLoginId: r.studentLoginId || null,
                              courseTitle: r.courseTitle || r.category || null,
                              title: r.title,
                              amount: r.amount,
                              currency: r.currency,
                              paymentMethod: r.paymentMethod,
                              status: r.status,
                              createdAt: r.transactionDate || r.createdAt,
                              notes: r.notes || null,
                            })
                          }
                          className="px-2.5 py-1.5 bg-[#2A0066]/10 hover:bg-[#2A0066] text-[#2A0066] hover:text-white rounded-xl text-[11px] font-bold transition inline-flex items-center gap-1"
                          title="Download Branded PDF"
                        >
                          <Download size={13} /> PDF
                        </button>
                        <button
                          type="button"
                          disabled={updatingId === r.id}
                          onClick={() => handleDeleteRecord(r.id, r.title)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition"
                          title="Delete Entry"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Entry Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100 space-y-5 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-lg font-black text-slate-900 tracking-tight">
                    Record Accounting Entry
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    Log student income, trainer/staff payroll, expense, or refund
                  </p>
                </div>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-xl bg-slate-50"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleAddTransaction} className="space-y-4">
                <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-2xl">
                  {(
                    [
                      { id: "revenue", label: "Income" },
                      { id: "payroll", label: "Payroll" },
                      { id: "expense", label: "Expense" },
                      { id: "refund", label: "Refund" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleTypeSwitch(t.id)}
                      className={`py-2 text-xs font-black rounded-xl transition ${
                        formType === t.id
                          ? "bg-white text-[#2A0066] shadow-sm"
                          : "text-slate-500"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Category *
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none"
                    >
                      {CATEGORY_OPTIONS[formType].map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      value={transactionDate}
                      onChange={(e) => setTransactionDate(e.target.value)}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Title / Description *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={
                      formType === "payroll"
                        ? "e.g. December Salary - Trainer Shafeeq"
                        : formType === "refund"
                        ? "e.g. Course Refund - Student Name"
                        : formType === "expense"
                        ? "e.g. Mux Video Streaming Bill"
                        : "e.g. Course Fee Installment - Student Name"
                    }
                    value={entryTitle}
                    onChange={(e) => setEntryTitle(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-[#2A0066]"
                  />
                </div>

                {formType === "payroll" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Staff / Trainer
                      </label>
                      <select
                        value={selectedStaffId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setSelectedStaffId(id);
                          const st = staffList.find((x) => x.id === id);
                          if (st && !entryTitle) {
                            setEntryTitle(`${payPeriod} Payroll - ${st.fullName}`);
                          }
                        }}
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none"
                      >
                        <option value="">Select Trainer / Staff...</option>
                        {staffList.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.fullName} ({s.role})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Pay Period
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. December 2026"
                        value={payPeriod}
                        onChange={(e) => setPayPeriod(e.target.value)}
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none"
                      />
                    </div>
                  </div>
                )}

                {(formType === "revenue" || formType === "refund") && (
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Student Name (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Sarah Smith"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-[#2A0066]"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Amount (₹) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="5000"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-[#2A0066]"
                    />
                  </div>

                  {formType === "revenue" && (
                    <>
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                          Discount (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          value={discount}
                          onChange={(e) => setDiscount(e.target.value)}
                          className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                          GST / Tax (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          value={taxAmount}
                          onChange={(e) => setTaxAmount(e.target.value)}
                          className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Status
                    </label>
                    <select
                      value={status}
                      onChange={(e: any) => setStatus(e.target.value)}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="completed">Completed / Paid</option>
                      <option value="pending">Pending</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none"
                  >
                    <option value="UPI / Online">UPI / Online</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card">Credit / Debit Card</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Notes (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Reference ID, remarks..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 outline-none"
                  />
                </div>

                <div className="flex gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-200 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="flex-1 py-3 bg-[#2A0066] text-white rounded-xl text-xs font-bold shadow-md hover:opacity-95 transition flex items-center justify-center gap-2"
                  >
                    {modalLoading ? (
                      <Loader size={16} className="animate-spin" />
                    ) : (
                      "Save Entry"
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
