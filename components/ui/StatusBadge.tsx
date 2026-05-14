import type {
  PayslipStatus,
  RequestStatus,
  ShiftStatus,
} from "@/lib/supabase/types";

type Status = RequestStatus | ShiftStatus | PayslipStatus;

const label: Record<Status, string> = {
  pending: "申請中",
  approved: "承認",
  rejected: "却下",
  cancel_pending: "取消申請中",
  cancelled: "取消済",
  unpaid: "未払い",
  paid: "支払い済",
};

const color: Record<Status, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  cancel_pending: "bg-orange-100 text-orange-800",
  cancelled: "bg-slate-200 text-slate-600",
  unpaid: "bg-slate-200 text-slate-700",
  paid: "bg-green-100 text-green-800",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${color[status]}`}
    >
      {label[status]}
    </span>
  );
}
