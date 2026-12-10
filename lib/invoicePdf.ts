import { jsPDF } from "jspdf";

export interface InvoicePdfInput {
  invoiceNumber: string;
  studentName: string;
  studentEmail?: string | null;
  studentLoginId?: string | null;
  studentPhone?: string | null;
  courseTitle?: string | null;
  title?: string | null;
  amount: number;
  currency?: string;
  paymentMethod?: string | null;
  status?: string | null;
  createdAt?: string | Date | null;
  notes?: string | null;
}

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch("/logo.png");
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function downloadInvoicePdf(data: InvoicePdfInput) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Brand colors matching Ancraze Academy
  const BRAND_DARK: [number, number, number] = [24, 0, 54]; // #180036
  const BRAND_PURPLE: [number, number, number] = [42, 0, 102]; // #2A0066
  const BRAND_AMBER: [number, number, number] = [245, 158, 11]; // #F59E0B
  const SLATE_900: [number, number, number] = [15, 23, 42];
  const SLATE_500: [number, number, number] = [100, 116, 139];
  const SLATE_200: [number, number, number] = [226, 232, 240];
  const BG_SOFT: [number, number, number] = [248, 247, 252];

  // Top Header Banner
  doc.setFillColor(...BRAND_PURPLE);
  doc.rect(0, 0, pageWidth, 132, "F");

  // Amber accent strip
  doc.setFillColor(...BRAND_AMBER);
  doc.rect(0, 132, pageWidth, 4, "F");

  // Logo in white rounded badge
  const logoDataUrl = await loadLogoDataUrl();
  if (logoDataUrl) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(40, 28, 64, 64, 12, 12, "F");
    try {
      doc.addImage(logoDataUrl, "PNG", 46, 34, 52, 52);
    } catch {
      // Fallback if image format differs
    }
  }

  const titleX = logoDataUrl ? 120 : 40;
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("ANCRAZE ENGLISH ACADEMY", titleX, 54);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(221, 214, 254);
  doc.text("Precision English Learning Platform", titleX, 72);
  doc.setFontSize(8.5);
  doc.text("Abedin Arcade, Tiljala Rd, 3D, Gobra, Kolkata, WB 700046", titleX, 88);
  doc.text("Email: Ancrazeenglishacademy@gmail.com  |  Tel: +91 93824 52699", titleX, 102);

  // Invoice Label on Right
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("INVOICE", pageWidth - 40, 56, { align: "right" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(253, 224, 71);
  doc.text(data.invoiceNumber || "INV-000001", pageWidth - 40, 76, { align: "right" });

  const dateObj = data.createdAt ? new Date(data.createdAt) : new Date();
  const formattedDate = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : new Date().toLocaleDateString("en-IN");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(226, 232, 240);
  doc.text(`Date: ${formattedDate}`, pageWidth - 40, 94, { align: "right" });

  // Billed To & Payment Summary Cards
  const cardTop = 162;
  doc.setFillColor(...BG_SOFT);
  doc.setDrawColor(...SLATE_200);
  doc.roundedRect(40, cardTop, 290, 108, 10, 10, "FD");
  doc.roundedRect(346, cardTop, pageWidth - 386, 108, 10, 10, "FD");

  // Left card: Billed To
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...BRAND_PURPLE);
  doc.text("BILLED TO (STUDENT)", 56, cardTop + 22);

  doc.setFontSize(13);
  doc.setTextColor(...SLATE_900);
  doc.text(data.studentName || "Student", 56, cardTop + 42);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...SLATE_500);
  let infoY = cardTop + 58;
  if (data.studentEmail) {
    doc.text(`Email: ${data.studentEmail}`, 56, infoY);
    infoY += 15;
  }
  if (data.studentLoginId) {
    doc.text(`Student ID: ${data.studentLoginId}`, 56, infoY);
    infoY += 15;
  }
  if (data.studentPhone) {
    doc.text(`Phone: ${data.studentPhone}`, 56, infoY);
  }

  // Right card: Payment Info
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...BRAND_PURPLE);
  doc.text("PAYMENT DETAILS", 362, cardTop + 22);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...SLATE_500);
  doc.text("Method:", 362, cardTop + 44);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...SLATE_900);
  doc.text(data.paymentMethod || "UPI / Online", pageWidth - 56, cardTop + 44, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setTextColor(...SLATE_500);
  doc.text("Status:", 362, cardTop + 66);

  const normalizedStatus = String(data.status || "completed").toLowerCase();
  const isPaid = normalizedStatus === "completed" || normalizedStatus === "paid";
  if (isPaid) {
    doc.setFillColor(209, 250, 229);
    doc.setTextColor(6, 95, 70);
  } else {
    doc.setFillColor(254, 243, 199);
    doc.setTextColor(146, 64, 14);
  }
  const statusLabel = isPaid ? "PAID" : normalizedStatus.toUpperCase();
  doc.roundedRect(pageWidth - 118, cardTop + 53, 62, 18, 9, 9, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(statusLabel, pageWidth - 87, cardTop + 65, { align: "center" });

  // Line Items Table
  const tableTop = 298;
  doc.setFillColor(...BRAND_DARK);
  doc.roundedRect(40, tableTop, pageWidth - 80, 32, 6, 6, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text("DESCRIPTION / ENROLLED COURSE", 56, tableTop + 20);
  doc.text("AMOUNT", pageWidth - 56, tableTop + 20, { align: "right" });

  // Row 1
  const rowTop = tableTop + 32;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...SLATE_200);
  doc.rect(40, rowTop, pageWidth - 80, 64, "FD");

  const itemTitle = data.title || `Course Admission Fee`;
  const itemSubtitle = data.courseTitle ? `Program: ${data.courseTitle}` : "Ancraze Academy Program Enrollment";
  const currencyPrefix = data.currency === "USD" ? "$" : "INR ";
  const formattedAmt = `${currencyPrefix}${Number(data.amount || 0).toLocaleString("en-IN")}.00`;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...SLATE_900);
  doc.text(itemTitle, 56, rowTop + 24);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...SLATE_500);
  doc.text(itemSubtitle, 56, rowTop + 42);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(...SLATE_900);
  doc.text(formattedAmt, pageWidth - 56, rowTop + 34, { align: "right" });

  // Total Box
  const totalTop = rowTop + 82;
  doc.setFillColor(...BRAND_PURPLE);
  doc.roundedRect(pageWidth - 260, totalTop, 220, 48, 8, 8, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(221, 214, 254);
  doc.text("TOTAL AMOUNT", pageWidth - 244, totalTop + 20);

  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text(formattedAmt, pageWidth - 56, totalTop + 36, { align: "right" });

  if (data.notes) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(...SLATE_500);
    doc.text(`Note: ${data.notes}`, 40, totalTop + 24, { maxWidth: 260 });
  }

  // Footer
  doc.setDrawColor(...SLATE_200);
  doc.line(40, pageHeight - 76, pageWidth - 40, pageHeight - 76);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...BRAND_PURPLE);
  doc.text("Thank you for choosing Ancraze English Academy!", 40, pageHeight - 54);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...SLATE_500);
  doc.text(
    "This is a computer-generated official fee receipt and does not require a physical signature.",
    40,
    pageHeight - 38
  );

  doc.save(`Ancraze-Invoice-${data.invoiceNumber || "Receipt"}.pdf`);
}
