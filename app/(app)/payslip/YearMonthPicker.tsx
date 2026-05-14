"use client";

import { useRouter } from "next/navigation";

export function YearMonthPicker({
  options,
  value,
}: {
  options: string[];
  value: string;
}) {
  const router = useRouter();
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">
        対象月
      </span>
      <select
        value={value}
        onChange={(e) => router.push(`/payslip?ym=${e.target.value}`)}
        className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base"
      >
        {options.map((ym) => (
          <option key={ym} value={ym}>
            {ym}
          </option>
        ))}
      </select>
    </label>
  );
}
