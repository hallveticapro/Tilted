import type { CardOutcome } from "../types";

type Cue = CardOutcome | "ready" | "count" | "start" | "tick" | "finish" | "finale" | "preview";
type Note = [pitch: number, at: number, length: number, level: number];

const phrases: Record<Cue, Note[]> = {
  ready: [[62, 0, .21, .13], [66, .08, .22, .14], [69, .16, .32, .16]],
  count: [[62, 0, .17, .16], [50, 0, .09, .11]],
  start: [[50, 0, .42, .14], [62, 0, .37, .12], [69, .025, .44, .11], [66, .045, .42, .085]],
  correct: [[74, 0, .23, .2], [81, .09, .35, .18], [78, .09, .27, .08]],
  pass: [[62, 0, .19, .17], [57, .09, .24, .16]],
  tick: [[74, 0, .085, .09], [62, 0, .06, .065]],
  finish: [
    [69, 0, .22, .14], [66, .115, .2, .13], [64, .23, .2, .12],
    [62, .35, .62, .18], [69, .35, .55, .12], [74, .35, .55, .1],
  ],
  finale: [
    [69, 0, .2, .16], [50, 0, .43, .15], [74, .09, .28, .14], [78, .21, .37, .105],
    [76, .36, .18, .1], [69, .44, .21, .14],
    [50, .59, .62, .13], [74, .59, .65, .135], [66, .6, .7, .115], [81, .64, .5, .065],
  ],
  preview: [[69, 0, .24, .13], [74, .12, .39, .16]],
};

let output: GainNode | undefined;
let volume = 75;

function fadeTo(bus: GainNode, target: number) {
  const now = bus.context.currentTime;
  const level = bus.gain.value;
  bus.gain.cancelScheduledValues(now);
  bus.gain.setValueAtTime(level, now);
  bus.gain.linearRampToValueAtTime(target, now + .018);
}

export function setVolume(next: number) {
  volume = Math.max(0, Math.min(100, next));
  if (!output) return;
  try {
    fadeTo(output, volume / 100);
  } catch {
    output.disconnect();
    output = undefined;
  }
}

export async function primeAudio(): Promise<boolean> {
  try {
    if (!output || output.context.state === "closed") {
      const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Audio) return false;
      const context = new Audio();
      try {
        const master = context.createGain();
        master.gain.value = volume / 100;
        master.connect(context.destination);
        output = master;
      } catch {
        await context.close();
        return false;
      }
    }
    const context = output.context as AudioContext;
    if (context.state !== "running") await context.resume();
    return context.state === "running";
  } catch {
    return false;
  }
}

function pluck(bus: GainNode, start: number, [pitch, at, length, level]: Note) {
  const context = bus.context;
  const time = start + at;
  const hz = 440 * 2 ** ((pitch - 69) / 12);
  const voice = (frequency: number, duration: number, peak: number) => {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.frequency.setValueAtTime(frequency * 1.018, time);
    oscillator.frequency.exponentialRampToValueAtTime(frequency, time + .024);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(peak, time + .005);
    envelope.gain.exponentialRampToValueAtTime(peak * .105, time + duration * .60);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
    envelope.gain.linearRampToValueAtTime(0, time + duration + .004);
    oscillator.connect(envelope);
    envelope.connect(bus);
    oscillator.start(time);
    oscillator.stop(time + duration + .005);
  };
  voice(hz, length, level * .92);
  voice(hz * 2.97, Math.min(length, .105), level * .235);
}

export function playCue(cue: Cue) {
  if (!output || output.context.state !== "running" || document.hidden || !volume) return;
  const start = output.context.currentTime;
  try {
    for (const note of phrases[cue]) pluck(output, start, note);
  } catch {
    return;
  }
}

export function pulseForOutcome(outcome: CardOutcome) {
  vibrate(outcome === "correct" ? 55 : [30, 35, 30]);
}

const bars = [
  [38, 57, 66, 69], [38, 57, 64, 66],
  [35, 54, 62, 66], [35, 54, 69, 66],
  [31, 50, 62, 59], [31, 50, 59, 62],
  [33, 52, 61, 64], [33, 52, 64, 69],
  [38, 57, 69, 66], [38, 57, 64, 62],
  [31, 50, 59, 62], [31, 50, 67, 66],
  [35, 54, 62, 66], [35, 54, 64, 62],
  [33, 52, 64, 61], [33, 52, 61, 69],
];

export function startMusic() {
  if (!output || output.context.state !== "running" || !volume || document.hidden) return;
  const context = output.context;
  let bus: GainNode;
  try {
    bus = context.createGain();
    bus.connect(output);
  } catch {
    return;
  }
  let bar = 0;
  let next = context.currentTime;
  let timeout: number;
  const stop = () => {
    clearTimeout(timeout);
    try {
      fadeTo(bus, 0);
      window.setTimeout(() => bus.disconnect(), 60);
    } catch {
      bus.disconnect();
    }
  };
  const schedule = () => {
    if (document.hidden || context.state !== "running") {
      stop();
      return;
    }
    next = Math.max(context.currentTime, next);
    const [root, fifth, first, second] = bars[bar];
    const answering = bar % 4 === 3;
    const notes: Note[] = [
      [root + 12, 0, .5, .052], [fifth, .325, .15, .03],
      [first, answering ? .47 : .62, .33, .026],
    ];
    if (bar % 4 !== 2) notes.push([second, answering ? .79 : .96, .32, .023]);
    try {
      for (const note of notes) pluck(bus, next, note);
    } catch {
      stop();
      return;
    }
    bar = (bar + 1) % bars.length;
    next += 1.2;
    timeout = window.setTimeout(schedule, (next - context.currentTime) * 1000 - 180);
  };
  schedule();
  return stop;
}

export function vibrate(pattern: number | number[]) {
  if (document.hidden) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    return;
  }
}
