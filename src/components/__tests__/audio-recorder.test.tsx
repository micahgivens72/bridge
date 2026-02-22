import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { AudioRecorder } from "../audio-recorder";

describe("AudioRecorder", () => {
  it("renders start recording button in idle state", () => {
    render(
      <AudioRecorder
        bridgeId="test-bridge"
        onRecordingComplete={vi.fn()}
      />
    );
    expect(screen.getByText("Start recording")).toBeInTheDocument();
  });

  it("shows unavailable message when disabled", () => {
    render(
      <AudioRecorder
        bridgeId="test-bridge"
        onRecordingComplete={vi.fn()}
        disabled
      />
    );
    expect(
      screen.getByText("Audio recording unavailable")
    ).toBeInTheDocument();
  });

  it("does not show stop button in idle state", () => {
    render(
      <AudioRecorder
        bridgeId="test-bridge"
        onRecordingComplete={vi.fn()}
      />
    );
    expect(screen.queryByText("Stop")).not.toBeInTheDocument();
  });
});
