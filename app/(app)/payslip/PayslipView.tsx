"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { Payslip } from "@/lib/supabase/types";

export function PayslipView({
  payslip,
  userName,
}: {
  payslip: Payslip;
  userName: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);

  async function downloadPdf() {
    if (!ref.current) return;
    setBusy(true);
    try {
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);
      const canvas = await html2canvas(ref.current, {
        scale: 2,
        backgroundColor: "#ffffff",
      });
      const img = canvas.toDataURL("image/png");
      const pdf = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const ratio = canvas.height / canvas.width;
      const imgWidth = pageWidth - 40;
      const imgHeight = imgWidth * ratio;
      pdf.addImage(img, "PNG", 20, 20, imgWidth, imgHeight);
      pdf.save(`payslip_${payslip.year_month}.pdf`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div ref={ref}>
        <Card className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">給与明細</h2>
            <span className="text-sm text-slate-600">{payslip.year_month}</span>
          </div>
          <div className="text-sm text-slate-600">支給対象者: {userName}</div>

          <table className="w-full text-sm">
            <tbody>
              <Row label="基本給" value={payslip.base_salary} />
              <Row label="交通費" value={payslip.commute_total} />
              <Row label="控除" value={-payslip.deduction} />
              <tr className="border-t border-slate-300">
                <th className="py-2 text-left">差引支給額</th>
                <td className="py-2 text-right text-lg font-semibold">
                  ¥{payslip.net_amount.toLocaleString()}
                </td>
              </tr>
            </tbody>
          </table>
        </Card>
      </div>

      <Button
        type="button"
        onClick={downloadPdf}
        disabled={busy}
        className="mt-3 w-full"
      >
        {busy ? "生成中…" : "PDF をダウンロード"}
      </Button>
    </>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <tr className="border-b border-slate-100">
      <th className="py-2 text-left font-normal text-slate-700">{label}</th>
      <td className="py-2 text-right tabular-nums">
        ¥{value.toLocaleString()}
      </td>
    </tr>
  );
}
