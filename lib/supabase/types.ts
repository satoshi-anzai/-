export type UserRole = "user" | "admin";
export type RequestStatus = "pending" | "approved" | "rejected";
export type ShiftStatus = RequestStatus | "cancel_pending" | "cancelled";
export type PayslipStatus = "unpaid" | "paid";

export type Profile = {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  base_salary: number;
  created_at: string;
};

export type TimeRecord = {
  id: string;
  user_id: string;
  clock_in: string | null;
  clock_out: string | null;
  date: string;
  created_at: string;
};

export type CommuteRoute = {
  id: string;
  user_id: string;
  name: string;
  round_trip_fare: number;
  is_active: boolean;
};

export type ShiftRequest = {
  id: string;
  user_id: string;
  date: string;
  start_time: string;
  end_time: string;
  status: ShiftStatus;
  created_at: string;
};

export type LeaveRequest = {
  id: string;
  user_id: string;
  date: string;
  reason: string;
  status: RequestStatus;
  created_at: string;
};

export type Payslip = {
  id: string;
  user_id: string;
  year_month: string;
  base_salary: number;
  commute_total: number;
  deduction: number;
  net_amount: number;
  status: PayslipStatus;
  paid_at: string | null;
  created_at: string;
};
