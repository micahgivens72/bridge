"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Mic, Square, RotateCcw } from "lucide-react";

interface AudioRecorderProps {
  onRecordingComplete: (audioFileUrl: string) => void;
  bridgeId: string;
  disabled?: boolean;
}

type RecorderState = "idle" | "recording" | "uploading" | "done";

export function AudioRecorder({
  onRecordingComplete,
  bridgeId,
  disabled = false,
}: AudioRecorderProps) {
  const [state, setState] = useState<RecorderState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Try webm first, fall back to mp4 for Safari
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        handleUpload(new Blob(chunksRef.current, { type: mimeType }));
      };

      recorder.start(1000); // Collect data every second
      setState("recording");
      setElapsed(0);

      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    } catch {
      setError("Microphone access denied");
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    setState("uploading");
  }, []);

  const handleUpload = useCallback(
    async (blob: Blob) => {
      try {
        const formData = new FormData();
        formData.append("file", blob, "recording.webm");
        formData.append("bridgeId", bridgeId);

        const res = await fetch("/api/upload/audio", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error ?? "Upload failed");
        }

        const { audioFileUrl } = await res.json();
        setState("done");
        onRecordingComplete(audioFileUrl);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
        setState("idle");
      }
    },
    [bridgeId, onRecordingComplete]
  );

  const reset = useCallback(() => {
    setState("idle");
    setElapsed(0);
    setError(null);
    chunksRef.current = [];
  }, []);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  if (disabled) {
    return (
      <div className="flex items-center gap-2 text-bridge-muted">
        <Mic className="w-4 h-4" />
        <span className="font-sans text-xs">Audio recording unavailable</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {state === "idle" && (
        <Button variant="outline" size="sm" onClick={startRecording}>
          <Mic className="w-3.5 h-3.5 mr-1.5" />
          Start recording
        </Button>
      )}

      {state === "recording" && (
        <>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-bridge-danger animate-pulse" />
            <span className="font-mono text-xs text-bridge-danger">
              {formatTime(elapsed)}
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={stopRecording}>
            <Square className="w-3 h-3 mr-1.5" />
            Stop
          </Button>
        </>
      )}

      {state === "uploading" && (
        <div className="flex items-center gap-2">
          <div className="w-3.5 h-3.5 border-2 border-bridge-accent border-t-transparent rounded-full animate-spin" />
          <span className="font-sans text-xs text-bridge-secondary">
            Uploading...
          </span>
        </div>
      )}

      {state === "done" && (
        <div className="flex items-center gap-3">
          <span className="font-sans text-xs text-bridge-green">
            Recorded {formatTime(elapsed)}
          </span>
          <Button variant="outline" size="sm" onClick={reset}>
            <RotateCcw className="w-3 h-3 mr-1.5" />
            Re-record
          </Button>
        </div>
      )}

      {error && (
        <span className="font-sans text-xs text-bridge-danger">{error}</span>
      )}
    </div>
  );
}
