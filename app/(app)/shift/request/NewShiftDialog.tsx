"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog, type DialogHandle } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";

type Props = {
  submit: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
};

export function NewShiftDialog({ submit }: Props) {
  const dialogRef = useRef<DialogHandle>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function open() {
    setError(null);
    formRef.current?.reset();
    dialogRef.current?.open();
  }

  function action(formData: FormData) {
    startTransition(async () => {
      const result = await submit(formData);
      if (result.ok) {
        dialogRef.current?.close();
      } else {
        setError(result.error ?? "送信に失敗しました");
      }
    });
  }

  return (
    <>
      <Button type="button" onClick={open}>
        ＋ 新規申請
      </Button>
      <Dialog ref={dialogRef} title="シフトを申請">
        <form ref={formRef} action={action} className="space-y-3">
          <Input label="希望日" name="date" type="date" required />
          <div className="grid grid-cols-2 gap-3">
            <Input label="開始" name="start_time" type="time" required />
            <Input label="終了" name="end_time" type="time" required />
          </div>
          {error && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => dialogRef.current?.close()}
            >
              キャンセル
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "送信中…" : "申請する"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
