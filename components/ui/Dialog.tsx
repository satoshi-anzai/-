"use client";

import {
  forwardRef,
  useImperativeHandle,
  useRef,
  type ReactNode,
} from "react";

export type DialogHandle = {
  open: () => void;
  close: () => void;
};

type DialogProps = {
  title: string;
  children: ReactNode;
  onClose?: () => void;
};

export const Dialog = forwardRef<DialogHandle, DialogProps>(
  ({ title, children, onClose }, ref) => {
    const dialogRef = useRef<HTMLDialogElement>(null);

    useImperativeHandle(
      ref,
      () => ({
        open: () => dialogRef.current?.showModal(),
        close: () => dialogRef.current?.close(),
      }),
      [],
    );

    return (
      <dialog
        ref={dialogRef}
        onClose={onClose}
        onClick={(e) => {
          // 背景クリックで閉じる
          if (e.target === dialogRef.current) dialogRef.current.close();
        }}
        className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-0 shadow-xl backdrop:bg-black/40"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="text-base font-semibold">{title}</h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="閉じる"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>
        <div className="p-4">{children}</div>
      </dialog>
    );
  },
);
Dialog.displayName = "Dialog";
