"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "focus-timer:cyberpunk:v1";

interface PersistedState {
  durationMs: number;
  targetEndTime: number;
  isPaused: boolean;
  pausedRemainingMs: number;
}

function formatRemaining(ms: number, isIdle: boolean): string {
  if (isIdle) return "00:XX";
  if (ms <= 0) return "00:00";
  const totalSec = Math.ceil(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  // If > 1 minute: show MM:XX, if < 1 minute: show 00:SS
  if (min >= 1) {
    return `${String(min).padStart(2, "0")}:XX`;
  }
  return `00:${String(sec).padStart(2, "0")}`;
}

export default function Home() {
  // Timer state
  const [durationMs, setDurationMs] = useState<number>(0);
  const [targetEndTime, setTargetEndTime] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(true);
  const [pausedRemainingMs, setPausedRemainingMs] = useState<number>(0);
  const [remainingMs, setRemainingMs] = useState<number>(0);
  const [isHydrated, setIsHydrated] = useState(false);

  // Mission input
  const [mission, setMission] = useState("");

  // Realtime clock
  const [clock, setClock] = useState("");

  // Persist helper
  const persist = useCallback((next: PersistedState) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const clearPersisted = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  // Start a preset (immediately)
  const startPreset = useCallback(
    (minutes: number) => {
      const dur = minutes * 60 * 1000;
      const end = Date.now() + dur;
      setDurationMs(dur);
      setTargetEndTime(end);
      setIsPaused(false);
      setPausedRemainingMs(0);
      setRemainingMs(dur);
      persist({ durationMs: dur, targetEndTime: end, isPaused: false, pausedRemainingMs: 0 });
    },
    [persist]
  );

  // Toggle pause/resume
  const togglePause = useCallback(() => {
    if (durationMs === 0) return; // No timer running
    if (!isPaused) {
      // Pause: capture remaining
      const rem = Math.max(0, targetEndTime - Date.now());
      setIsPaused(true);
      setPausedRemainingMs(rem);
      persist({ durationMs, targetEndTime, isPaused: true, pausedRemainingMs: rem });
    } else {
      // Resume: new end time
      const newEnd = Date.now() + pausedRemainingMs;
      setTargetEndTime(newEnd);
      setIsPaused(false);
      persist({ durationMs, targetEndTime: newEnd, isPaused: false, pausedRemainingMs: 0 });
    }
  }, [durationMs, isPaused, pausedRemainingMs, targetEndTime, persist]);

  // Hydrate from localStorage on mount
  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const saved: PersistedState = JSON.parse(raw);
        setDurationMs(saved.durationMs);
        setTargetEndTime(saved.targetEndTime);
        setIsPaused(saved.isPaused);
        setPausedRemainingMs(saved.pausedRemainingMs);
        if (saved.isPaused) {
          setRemainingMs(saved.pausedRemainingMs);
        } else {
          setRemainingMs(Math.max(0, saved.targetEndTime - Date.now()));
        }
      } catch {
        // ignore
      }
    }
    setIsHydrated(true);
  }, []);

  // Tick interval for countdown
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (!isHydrated) return;
    tickRef.current = setInterval(() => {
      if (isPaused) {
        setRemainingMs(pausedRemainingMs);
      } else if (targetEndTime > 0) {
        setRemainingMs(Math.max(0, targetEndTime - Date.now()));
      }
    }, 250);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [isHydrated, isPaused, pausedRemainingMs, targetEndTime]);

  // Clock interval
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClock(
        `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
      );
    };
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, []);

  // Idle state (no timer set)
  const isIdle = durationMs === 0;

  // Update document title
  const display = formatRemaining(remainingMs, isIdle);
  useEffect(() => {
    if (durationMs > 0) {
      document.title = `${display} — Focus`;
    } else {
      document.title = "Focus Timer";
    }
  }, [display, durationMs]);

  // Completion: when timer hits 0
  useEffect(() => {
    if (isHydrated && !isPaused && remainingMs === 0 && durationMs > 0) {
      clearPersisted();
    }
  }, [isHydrated, isPaused, remainingMs, durationMs, clearPersisted]);

  // Progress (shrinks as time elapses)
  const progress = durationMs > 0 ? remainingMs / durationMs : 0;

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center text-white font-[family-name:var(--font-jetbrains-mono)]" style={{ backgroundColor: '#09090B' }}>
      {/* Progress bar - positioned below top with horizontal padding */}
      <div className="fixed top-10 left-8 right-8 h-px bg-neutral-800">
        <div
          className="h-px transition-all duration-200"
          style={{ width: `${progress * 100}%`, backgroundColor: '#FFFF00' }}
        />
      </div>

      {/* Center content */}
      <div className="flex flex-col items-center gap-4">
        {/* Timer display */}
        <button
          type="button"
          onClick={togglePause}
          disabled={isIdle}
          className={`select-none text-center leading-none tracking-wide transition-opacity font-thin ${
            isPaused && !isIdle ? "opacity-50" : "opacity-100"
          } ${isIdle ? "cursor-default" : "cursor-pointer"} text-[18vw] md:text-[12vw] text-white`}
        >
          {display}
        </button>

        {/* Mission input */}
        <div className="flex justify-center text-base md:text-lg">
          <span className="text-neutral-400">&gt;_</span>
          <input
            type="text"
            value={mission}
            onChange={(e) => setMission(e.target.value)}
            placeholder="Example Task"
            style={{ width: `${Math.max(mission.length || 12, 12)}ch` }}
            className="bg-transparent text-neutral-400 placeholder-neutral-500 outline-none transition-all duration-100"
          />
        </div>
      </div>

      {/* Footer */}
      <footer className="fixed bottom-6 left-0 right-0 flex items-center justify-between px-8 text-neutral-500 text-base md:text-lg">
        {/* Presets */}
        <div className="flex">
          {[25, 45, 90].map((min) => (
            <button
              key={min}
              type="button"
              onClick={() => startPreset(min)}
              className="hover:text-neutral-300 transition-colors"
            >
              [{min}]
            </button>
          ))}
        </div>

        {/* Clock */}
        <div>{clock}</div>
      </footer>
    </main>
  );
}
