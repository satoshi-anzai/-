import { InputHTMLAttributes, forwardRef } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, id, className = "", ...props }, ref) => {
    return (
      <label className="block">
        {label && (
          <span className="mb-1 block text-sm font-medium text-slate-700">
            {label}
          </span>
        )}
        <input
          ref={ref}
          id={id}
          {...props}
          className={`block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base shadow-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand disabled:bg-slate-100 ${className}`}
        />
        {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      </label>
    );
  },
);
Input.displayName = "Input";
