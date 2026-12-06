"use client";

import { useCallback, useRef, useState } from "react";

export type RecorderStatus = "idle" | "requesting" | "ready" | "recording" | "recorded" | "error";
export type RecordedVideo = { blob: Blob; url: string; duration: number };

const MIME_CANDIDATES = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
  "video/mp4",
];

const pickMime = () =>
  typeof MediaRecorder === "undefined"
    ? ""
    : (MIME_CANDIDATES.find((t) => MediaRecorder.isTypeSupported(t)) ?? "");

export function useVideoRecorder(maxSeconds = 90) {
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [result, setResult] = useState<RecordedVideo | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const urlRef = useRef<string | null>(null);
  const startedAtRef = useRef(0);
  const sessionRef = useRef(0); // برای جلوگیری از نشتی استریم وقتی وسط درخواست بسته می‌شود

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStream(null);
  }, []);

  const revokeUrl = useCallback(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  }, []);

  const openCamera = useCallback(async () => {
    const id = ++sessionRef.current;
    setError(null);
    setElapsed(0);
    setStatus("requesting");

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("مرورگر شما از ضبط ویدیو پشتیبانی نمی‌کند.");
      setStatus("error");
      return;
    }

    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });
      if (id !== sessionRef.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = s;
      setStream(s);
      setStatus("ready");
    } catch (e) {
      if (id !== sessionRef.current) return;
      const denied = e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");
      setError(
        denied
          ? "دسترسی به دوربین و میکروفون داده نشد. از تنظیمات مرورگر اجازه بدهید و دوباره تلاش کنید."
          : "دوربین یا میکروفون پیدا نشد.",
      );
      setStatus("error");
    }
  }, []);

  const stop = useCallback(() => {
    const r = recorderRef.current;
    if (r && r.state !== "inactive") r.stop();
  }, []);

  const start = useCallback(() => {
    const s = streamRef.current;
    if (!s) return;

    const mime = pickMime();
    chunksRef.current = [];

    const recorder = new MediaRecorder(s, {
      ...(mime ? { mimeType: mime } : {}),
      videoBitsPerSecond: 1_000_000,
      audioBitsPerSecond: 64_000,
    });

    recorder.ondataavailable = (e) => {
      if (e.data.size) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      clearTimer();
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || mime || "video/webm" });
      revokeUrl();
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setResult({ blob, url, duration: Math.round((Date.now() - startedAtRef.current) / 1000) });
      setStatus("recorded");
      stopStream();
    };

    recorderRef.current = recorder;
    recorder.start(1000);
    startedAtRef.current = Date.now();
    setElapsed(0);
    setStatus("recording");

    timerRef.current = setInterval(() => {
      const sec = (Date.now() - startedAtRef.current) / 1000;
      setElapsed(Math.floor(sec));
      if (sec >= maxSeconds) stop();
    }, 250);
  }, [clearTimer, maxSeconds, revokeUrl, stop, stopStream]);

  /** ضبط مجدد: ویدیوی قبلی دور ریخته می‌شود و دوربین دوباره باز می‌شود */
  const retake = useCallback(() => {
    revokeUrl();
    setResult(null);
    return openCamera();
  }, [openCamera, revokeUrl]);

  /** پاک‌سازی کامل (بستن مودال / unmount) */
  const close = useCallback(() => {
    sessionRef.current++;
    clearTimer();
    const r = recorderRef.current;
    if (r) {
      r.onstop = null;
      if (r.state !== "inactive") r.stop();
    }
    recorderRef.current = null;
    stopStream();
    revokeUrl();
    setResult(null);
    setElapsed(0);
    setError(null);
    setStatus("idle");
  }, [clearTimer, revokeUrl, stopStream]);

  return { status, error, elapsed, stream, result, openCamera, start, stop, retake, close };
}
