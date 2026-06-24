import React, { createContext, useContext, useCallback, useEffect, useRef, useState } from "react";

interface TimerContextType {
  isRunning: boolean;
  elapsedSeconds: number;
  selectedTaskKey: string;
  sessionStartSecondsRef: React.MutableRefObject<number>;
  lastTickTimeRef: React.MutableRefObject<number>;
  startTimer: (taskKey: string) => void;
  stopTimer: (taskKey: string, onStop: (taskKey: string, deltaSeconds: number) => void) => void;
  resetTimer: () => void;
  setSelectedTask: (taskKey: string) => void;
  setElapsedSeconds: (seconds: number) => void;
}

const TimerContext = createContext<TimerContextType | null>(null);

const TIMER_STORAGE_KEY = "studymate_timer_state";

interface StoredTimerState {
  isRunning: boolean;
  elapsedSeconds: number;
  selectedTaskKey: string;
  lastUpdateTime: number;
}

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [selectedTaskKey, setSelectedTaskKey] = useState("");

  const sessionStartSecondsRef = useRef(0);
  const lastTickTimeRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pageHiddenRef = useRef(false);

  // Initialize from sessionStorage on mount
  useEffect(() => {
    const stored = sessionStorage.getItem(TIMER_STORAGE_KEY);
    if (stored) {
      try {
        const state: StoredTimerState = JSON.parse(stored);
        // Restore state
        setSelectedTaskKey(state.selectedTaskKey);
        
        // If timer was running, calculate elapsed time since last update
        if (state.isRunning) {
          const now = Date.now();
          const timeSinceLastUpdate = Math.floor((now - state.lastUpdateTime) / 1000);
          const restoredElapsed = state.elapsedSeconds + timeSinceLastUpdate;
          setElapsedSeconds(restoredElapsed);
          sessionStartSecondsRef.current = state.elapsedSeconds;
          setIsRunning(true);
          lastTickTimeRef.current = now;
        } else {
          setElapsedSeconds(state.elapsedSeconds);
          sessionStartSecondsRef.current = state.elapsedSeconds;
        }
      } catch (e) {
        console.error("Failed to restore timer state:", e);
        sessionStorage.removeItem(TIMER_STORAGE_KEY);
      }
    }
  }, []);

  // Handle page visibility
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        pageHiddenRef.current = true;
        // Save state when page becomes hidden
        saveTimerState();
        lastTickTimeRef.current = Date.now();
      } else {
        pageHiddenRef.current = false;
        // Catch up on time while page was hidden
        if (isRunning) {
          const now = Date.now();
          const hiddenDuration = Math.floor((now - lastTickTimeRef.current) / 1000);
          if (hiddenDuration > 0) {
            setElapsedSeconds((prev) => prev + hiddenDuration);
          }
          lastTickTimeRef.current = now;
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [isRunning]);

  // Timer interval
  useEffect(() => {
    if (isRunning) {
      lastTickTimeRef.current = Date.now();
      intervalRef.current = setInterval(() => {
        const now = Date.now();
        const deltaMs = now - lastTickTimeRef.current;
        const deltaSeconds = Math.floor(deltaMs / 1000);

        if (deltaSeconds > 0) {
          setElapsedSeconds((s) => {
            const newSeconds = s + deltaSeconds;
            // Save state periodically (every 5 seconds)
            if (newSeconds % 5 === 0 || deltaSeconds > 1) {
              saveTimerState();
            }
            return newSeconds;
          });
          lastTickTimeRef.current = now;
        }
      }, 500);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning]);

  const saveTimerState = useCallback(() => {
    const state: StoredTimerState = {
      isRunning,
      elapsedSeconds,
      selectedTaskKey,
      lastUpdateTime: Date.now(),
    };
    sessionStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state));
  }, [isRunning, elapsedSeconds, selectedTaskKey]);

  const startTimer = useCallback((taskKey: string) => {
    setSelectedTaskKey(taskKey);
    setElapsedSeconds(0);
    sessionStartSecondsRef.current = 0;
    lastTickTimeRef.current = Date.now();
    setIsRunning(true);
    saveTimerState();
  }, [saveTimerState]);

  const stopTimer = useCallback(
    (taskKey: string, onStop: (taskKey: string, deltaSeconds: number) => void) => {
      setIsRunning(false);
      const deltaSeconds = Math.max(0, elapsedSeconds - sessionStartSecondsRef.current);
      if (deltaSeconds > 0) {
        onStop(taskKey, deltaSeconds);
      }
      setElapsedSeconds(0);
      sessionStartSecondsRef.current = 0;
      saveTimerState();
    },
    [elapsedSeconds, saveTimerState]
  );

  const resetTimer = useCallback(() => {
    setIsRunning(false);
    setElapsedSeconds(0);
    sessionStartSecondsRef.current = 0;
    sessionStorage.removeItem(TIMER_STORAGE_KEY);
  }, []);

  const value: TimerContextType = {
    isRunning,
    elapsedSeconds,
    selectedTaskKey,
    sessionStartSecondsRef,
    lastTickTimeRef,
    startTimer,
    stopTimer,
    resetTimer,
    setSelectedTask: setSelectedTaskKey,
    setElapsedSeconds,
  };

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useTimer() {
  const context = useContext(TimerContext);
  if (!context) {
    throw new Error("useTimer must be used within TimerProvider");
  }
  return context;
}
