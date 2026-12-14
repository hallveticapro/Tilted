import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { MotionDiagnosticScreen } from "./MotionDiagnosticScreen";

it("cancels the pending calibration when the player resets diagnostics", () => {
  vi.useFakeTimers();
  try {
    const finish = vi.fn(() => true);
    const reset = vi.fn();
    render(<MotionDiagnosticScreen permission="granted" status="waiting-for-sample"
      sample={null} baseline={null} action={null} error={null}
      onEnable={vi.fn()} onStartCalibration={vi.fn()} onFinishCalibration={finish}
      onReset={reset} onBack={vi.fn()} />);
    const calibrate = screen.getByRole("button", { name: "Calibrate Neutral" });
    fireEvent.click(calibrate);
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(reset).toHaveBeenCalledOnce();
    expect(calibrate).toBeEnabled();
    fireEvent.click(calibrate);
    act(() => vi.advanceTimersByTime(500));
    expect(finish).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1000));
    expect(finish).toHaveBeenCalledOnce();
  } finally {
    vi.useRealTimers();
  }
});
