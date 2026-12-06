"use client";

import { useEffect, useMemo, useState } from "react";
import { Camera, CheckCircle2, RefreshCw, ScrollText } from "lucide-react";
import { VamButton } from "@/src/components/services/shared";
import { fa } from "@/src/lib/format";
import { ConsentText } from "./ConsentText";
import { VideoRecorderModal } from "./VideoRecorderModal";
import type { StepProps } from "./types";

const MAX_SECONDS = 90;

const formatSize = (bytes: number) =>
  `${fa((bytes / 1024 / 1024).toFixed(1))} مگابایت`;

export function ConsentVideoStep({ data, update, onNext }: StepProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [showError, setShowError] = useState(false);

  // آدرس پیش‌نمایش ویدیوی ذخیره‌شده
  const previewUrl = useMemo(
    () => (data.video ? URL.createObjectURL(data.video) : null),
    [data.video],
  );
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const handleNext = () => {
    if (!data.video) return setShowError(true);
    onNext();
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-2xl bg-brand/10 text-brand">
          <ScrollText size={18} />
        </span>
        <div>
          <h2 className="text-sm font-extrabold text-ink">ویدیوی تأیید هویت</h2>
          <p className="text-[11px] text-silver">
            متن زیر را واضح و بلند بخوانید و ضبط کنید.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border-r-4 border-brand bg-brand/5 px-3.5 py-2.5 text-xs text-ink">
        ابتدا <span className="font-extrabold text-brand">قوانین و مقررات</span>{" "}
        وامگرد را کامل مطالعه کنید.
      </div>

      <div className="surface rounded-3xl p-4">
        <div className="mb-2 text-xs font-extrabold text-ink">
          متن زیر را بخوانید:
        </div>
        <ConsentText />
      </div>

      <p className="text-center text-[10.5px] leading-5 text-accent">
        توجه: هنگام خواندن متن، به‌جای کلمات داخل [ ] اطلاعات خود را به صورت
        شفاهی بیان کنید.
      </p>

      {previewUrl && data.video ? (
        <div className="space-y-2">
          <video
            src={previewUrl}
            controls
            playsInline
            className="aspect-[3/4] w-full rounded-3xl bg-black object-cover"
          />
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="flex items-center gap-1 font-bold text-emerald-500">
              <CheckCircle2 size={14} />
              ویدیو ذخیره شد ({formatSize(data.video.size)})
            </span>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-1 font-bold text-accent"
            >
              <RefreshCw size={13} />
              ضبط مجدد
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 text-sm font-black text-white transition active:scale-[0.98]"
        >
          <Camera size={18} />
          شروع ضبط ویدیو
        </button>
      )}

      {showError && !data.video && (
        <p className="text-center text-[11px] font-bold text-red-500">
          ابتدا ویدیو را ضبط و ذخیره کنید.
        </p>
      )}

      <VamButton onClick={handleNext}>ادامه</VamButton>

      <VideoRecorderModal
        open={modalOpen}
        maxSeconds={MAX_SECONDS}
        onClose={() => setModalOpen(false)}
        onSave={(file) => {
          update({ video: file });
          setShowError(false);
        }}
      >
        <ConsentText />
      </VideoRecorderModal>
    </section>
  );
}
