"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Check, RefreshCw, Square, Video, VideoOff, X } from "lucide-react";
import { fa } from "@/src/lib/format";
import { useVideoRecorder } from "./useVideoRecorder";

type Props = {
  open: boolean;
  maxSeconds?: number;
  onClose: () => void;
  onSave: (file: File) => void;
  /** متنی که کاربر هنگام ضبط می‌خواند */
  children?: ReactNode;
};

const mmss = (s: number) =>
  fa(
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`,
  );

export function VideoRecorderModal({
  open,
  maxSeconds = 90,
  onClose,
  onSave,
  children,
}: Props) {
  const {
    status,
    error,
    elapsed,
    stream,
    result,
    openCamera,
    start,
    stop,
    retake,
    close,
  } = useVideoRecorder(maxSeconds);
  const liveRef = useRef<HTMLVideoElement>(null);

  // باز/بسته شدن مودال = روشن/خاموش شدن دوربین
  useEffect(() => {
    if (open) openCamera();
    return () => close();
  }, [open, openCamera, close]);

  // اتصال استریم زنده به تگ ویدیو
  useEffect(() => {
    if (liveRef.current) liveRef.current.srcObject = stream;
  }, [stream, status]);

  // قفل اسکرول صفحه + بستن با Escape
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSave = () => {
    if (!result) return;
    const type = result.blob.type.split(";")[0] || "video/webm";
    const ext = type.includes("mp4") ? "mp4" : "webm";
    onSave(new File([result.blob], `consent-video.${ext}`, { type }));
    onClose();
  };

  const recording = status === "recording";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ضبط ویدیو"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px]"
      onClick={recording ? undefined : onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[94dvh] w-full max-w-[430px] flex-col rounded-t-[30px] border-t border-line/10 bg-card px-5 pb-6 pt-3 shadow-2xl animate-in slide-in-from-bottom-8 duration-200"
      >
        <div className="mx-auto mb-4 h-1.5 w-12 shrink-0 rounded-full bg-line/20" />

        <div className="mb-3 flex shrink-0 items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-2xl bg-brand/10 text-brand">
              <Video size={18} />
            </span>
            <h3 className="text-base font-extrabold text-ink">
              ضبط ویدیوی تأیید
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="grid h-9 w-9 place-items-center rounded-full bg-tile text-ink transition-transform active:scale-95"
          >
            <X size={18} />
          </button>
        </div>

        {/* متن تعهد: قابل اسکرول، همیشه در دید */}
        {children && (
          <div className="scrollbar-hide mb-3 min-h-0 flex-1 overflow-y-auto rounded-2xl bg-tile p-3.5">
            {children}
          </div>
        )}

        {/* قاب ویدیو (کوچک) */}
        <div className="relative h-44 shrink-0 overflow-hidden rounded-2xl bg-black">
          {status === "recorded" && result ? (
            <video
              src={result.url}
              controls
              playsInline
              className="h-full w-full object-cover"
            />
          ) : status === "error" ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-white">
              <VideoOff size={36} className="opacity-70" />
              <p className="text-xs font-bold leading-6">{error}</p>
            </div>
          ) : (
            <>
              <video
                ref={liveRef}
                autoPlay
                muted
                playsInline
                className="h-full w-full -scale-x-100 object-cover"
              />
              {status === "requesting" && (
                <div className="absolute inset-0 grid place-items-center text-xs font-bold text-white">
                  در حال دسترسی به دوربین...
                </div>
              )}
            </>
          )}

          {recording && (
            <>
              <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-[11px] font-black text-white backdrop-blur-sm">
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                {mmss(elapsed)} / {mmss(maxSeconds)}
              </div>
              <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                <div
                  className="h-full bg-red-500 transition-[width] duration-300"
                  style={{
                    width: `${Math.min(100, (elapsed / maxSeconds) * 100)}%`,
                  }}
                />
              </div>
            </>
          )}
        </div>

        {/* کنترل‌ها */}
        <div className="mt-3 shrink-0 space-y-2">
          {status === "ready" && (
            <button
              type="button"
              onClick={start}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 text-sm font-black text-white transition active:scale-[0.98]"
            >
              <span className="h-3 w-3 rounded-full bg-red-500 ring-2 ring-white" />
              شروع ضبط
            </button>
          )}

          {recording && (
            <button
              type="button"
              onClick={stop}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-red-600 py-3.5 text-sm font-black text-white transition active:scale-[0.98]"
            >
              <Square size={14} fill="currentColor" />
              توقف ضبط
            </button>
          )}

          {status === "error" && (
            <button
              type="button"
              onClick={openCamera}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 text-sm font-black text-white transition active:scale-[0.98]"
            >
              <RefreshCw size={16} />
              تلاش دوباره
            </button>
          )}

          {status === "recorded" && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={retake}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-tile py-3.5 text-sm font-bold text-ink transition active:scale-[0.98]"
              >
                <RefreshCw size={16} />
                ضبط مجدد
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="flex flex-[1.4] items-center justify-center gap-1.5 rounded-2xl bg-brand py-3.5 text-sm font-black text-white transition active:scale-[0.98]"
              >
                <Check size={16} strokeWidth={3} />
                ذخیره ویدیو
              </button>
            </div>
          )}

          {(status === "ready" || recording) && (
            <p className="text-center text-[10.5px] text-silver">
              حداکثر زمان ضبط {fa(maxSeconds)} ثانیه است؛ متن را واضح و بلند
              بخوانید.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
