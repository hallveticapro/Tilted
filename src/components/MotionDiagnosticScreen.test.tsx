import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { MotionDiagnosticScreen } from "./MotionDiagnosticScreen";
import { useMotionControls } from "../hooks/useMotionControls";

function Practice() {
  const motion = useMotionControls({ enabled: true, reverseTilt: true, publishSamples: true });
  return <MotionDiagnosticScreen
    settings={{ reverseTilt: true, tiltThreshold: 40, soundEnabled: false, vibrationEnabled: false }}
    permission={motion.permission} status={motion.status}
    sample={motion.currentSample} baseline={motion.baseline} action={motion.lastAction} error={motion.error}
    onEnable={motion.requestPermission} onStartCalibration={motion.startCalibration}
    onFinishCalibration={motion.finishCalibration} onReset={motion.resetCalibration} onBack={vi.fn()} />;
}

it("cancels calibration on reset and practices the selected directions", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("DeviceOrientationEvent", class {});
  try {
    render(<Practice />);
    expect(screen.getByText("Tilt down")).toHaveTextContent("Pass");
    expect(screen.getByText("Tilt up")).toHaveTextContent("Correct");
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Enable Motion" })); });
    const calibrate = screen.getByRole("button", { name: "Calibrate Neutral" });
    fireEvent.click(calibrate);
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByRole("status")).toHaveTextContent("Find your angle");
    expect(calibrate).toBeEnabled();
    fireEvent.click(calibrate);
    act(() => vi.advanceTimersByTime(500));
    expect(calibrate).toBeDisabled();
    act(() => {
      window.dispatchEvent(Object.assign(new Event("deviceorientation"), { beta: 90, gamma: 0 }));
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole("status")).toHaveTextContent("Try a tilt");
    expect(screen.queryByRole("alert")).toBeNull();
    act(() => {
      for (let i = 0; i < 24; i++) {
        window.dispatchEvent(Object.assign(new Event("deviceorientation"), { beta: 150, gamma: 0 }));
        vi.advanceTimersByTime(20);
      }
    });
    expect(screen.getByRole("status")).toHaveTextContent("Pass");
  } finally {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
