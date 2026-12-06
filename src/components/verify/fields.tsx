"use client";

import { useId, useState, type ReactNode } from "react";
import { FileUp, X } from "lucide-react";
import { fa } from "@/src/lib/format";

const inputCls =
  "w-full rounded-2xl bg-tile px-4 py-3 text-sm font-bold text-ink outline-none ring-1 ring-line/10 transition placeholder:font-medium placeholder:text-silver/60 focus:ring-2 focus:ring-brand read-only:opacity-60";

type FieldShellProps = {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
};

export function Field({ label, required, hint, error, htmlFor, children }: FieldShellProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-right text-xs font-extrabold text-ink">
        {label}
        {required && <span className="mr-1 text-red-500">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-right text-[11px] font-bold text-red-500">{error}</p>
      ) : (
        hint && <p className="text-right text-[10.5px] text-silver">{hint}</p>
      )}
    </div>
  );
}

type TextFieldProps = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  hint?: string;
  error?: string;
  placeholder?: string;
  readOnly?: boolean;
  ltr?: boolean;
  inputMode?: "text" | "numeric" | "tel";
  maxLength?: number;
};

export function TextField({ label, value, onChange, ltr, inputMode, maxLength, readOnly, placeholder, ...shell }: TextFieldProps) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} {...shell}>
      <input
        id={id}
        value={value}
        readOnly={readOnly}
        inputMode={inputMode}
        maxLength={maxLength}
        placeholder={placeholder}
        dir={ltr ? "ltr" : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls} ${ltr ? "text-left tracking-widest" : ""}`}
      />
    </Field>
  );
}

export function TextAreaField({ label, value, onChange, placeholder, ...shell }: Omit<TextFieldProps, "ltr" | "inputMode" | "maxLength" | "readOnly">) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} {...shell}>
      <textarea
        id={id}
        rows={3}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls} scrollbar-hide resize-none leading-6`}
      />
    </Field>
  );
}

type FileFieldProps = {
  label: string;
  value: File | null;
  onChange: (f: File | null) => void;
  required?: boolean;
  hint?: string;
  error?: string;
  accept?: string;
  maxMB?: number;
};

export function FileField({
  label,
  value,
  onChange,
  accept = "image/*,application/pdf",
  maxMB = 10,
  hint,
  ...shell
}: FileFieldProps) {
  const id = useId();
  const [sizeError, setSizeError] = useState<string>();

  const handle = (file: File | undefined) => {
    if (!file) return;
    if (file.size > maxMB * 1024 * 1024) {
      setSizeError(`حجم فایل بیشتر از ${fa(maxMB)} مگابایت است.`);
      return;
    }
    setSizeError(undefined);
    onChange(file);
  };

  return (
    <Field
      label={label}
      htmlFor={id}
      hint={hint ?? `حداکثر حجم ${fa(maxMB)} مگابایت`}
      {...shell}
      error={sizeError ?? shell.error}
    >
      <input
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          handle(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {value ? (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-brand/10 px-4 py-3">
          <span dir="ltr" className="min-w-0 flex-1 truncate text-left text-xs font-bold text-ink">
            {value.name}
          </span>
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="حذف فایل"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-tile text-ink active:scale-95"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-silver/30 px-4 py-4 text-xs font-bold text-accent transition active:scale-[0.98]"
        >
          <FileUp size={18} />
          انتخاب فایل
        </label>
      )}
    </Field>
  );
}
