# Time Tracking Fixes - Study Mate

## Overview
Three major issues have been fixed in the time tracking system:

1. ✅ **Background Timer Issue** - Timer now continues to track time even when the browser tab is not in focus
2. ✅ **Manual Time Logging** - Users can now add time manually like in ClickUp
3. ✅ **Time Format Consistency** - All times display in consistent HH:MM:SS format

---

## 1. Background Timer Fix

### Problem
When you started the clock and switched to other apps/tabs, the timer would show significantly less time elapsed when you returned (e.g., 30 minutes actual time showing as 2-3 minutes).

### Root Cause
The original implementation used `setInterval(..., 1000)` which gets throttled by browsers when the tab loses focus to save CPU/battery. This caused the timer to effectively "pause" in the background.

### Solution
Implemented a combination of technologies:

#### **Page Visibility API**
- Detects when your page loses/gains focus
- Catches up on missed time when you return to the tab

#### **Date.now() Based Tracking**
- Replaced simple counter with actual wall-clock time tracking
- Uses millisecond precision for accuracy
- Calculates elapsed time by comparing timestamps

#### **Technical Implementation**
```typescript
// New refs for background tracking
const lastTickTimeRef = useRef<number>(0);
const pageHiddenRef = useRef(false);

// Listen for visibility changes
useEffect(() => {
  const handleVisibilityChange = () => {
    if (document.hidden) {
      pageHiddenRef.current = true;
      lastTickTimeRef.current = Date.now();
    } else {
      pageHiddenRef.current = false;
      // Catch up on hidden time
      const hiddenDuration = Math.floor((Date.now() - lastTickTimeRef.current) / 1000);
      if (running && hiddenDuration > 0) {
        setElapsedSeconds(prev => prev + hiddenDuration);
      }
      lastTickTimeRef.current = Date.now();
    }
  };
  document.addEventListener("visibilitychange", handleVisibilityChange);
  return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
}, [running]);

// Timer interval using Date.now() for accuracy
useEffect(() => {
  if (running) {
    lastTickTimeRef.current = Date.now();
    intervalRef.current = setInterval(() => {
      const now = Date.now();
      const deltaMs = now - lastTickTimeRef.current;
      const deltaSeconds = Math.floor(deltaMs / 1000);
      
      if (deltaSeconds > 0) {
        setElapsedSeconds((s) => s + deltaSeconds);
        lastTickTimeRef.current = now;
      }
    }, 500); // Check every 500ms for better accuracy
  }
  return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
}, [running]);
```

### How It Works
1. Timer starts, `lastTickTimeRef` records the current time
2. You switch tabs/apps - browser might throttle timers
3. When you return:
   - `visibilitychange` event fires
   - System calculates time gap: `now - lastTickTimeRef`
   - All missed seconds are added to the timer
4. Timer resumes normally with accurate time

---

## 2. Manual Time Logging Feature

### Problem
If you forgot to start the clock for a task or worked offline, there was no way to add that time to your records. You'd lose the entire session's data.

### Solution
Added a new "Add Time" button with an intuitive modal dialog that accepts time in multiple formats.

### Features

#### **Multiple Time Format Support**
The input parser supports:
- **HH:MM:SS Format**: `01:30:45` → 1 hour 30 minutes 45 seconds
- **Verbose Format**: `1h 30m 45s` → same as above
- **Minutes Only**: `90m` → 90 minutes
- **Seconds Only**: `45s` → 45 seconds  
- **Plain Number**: `90` → treated as 90 minutes

#### **UI Components**
- **Add Time Button**: Next to the Reset button, disabled while timer is running
- **Modal Dialog**: Clean interface with:
  - Task identification
  - Time input field
  - Format examples/help text
  - Validation with error messages
  - Cancel and Submit buttons

#### **Workflow**
1. Select a task (or it uses currently selected task)
2. Click "Add Time" button
3. Enter time in any supported format
4. Click "Add" button or press Enter
5. Time is instantly added to the task
6. Success notification appears
7. Time is visible in the "Today's log" section

#### **Time Integration**
- Added time is combined with existing logged time
- When you click "Reset" on a task, it shows all previously logged time
- Next clock session starts from the combined total

### Implementation
```typescript
// Manual time logging state
const [showManualLog, setShowManualLog] = useState(false);
const [manualTimeInput, setManualTimeInput] = useState("");
const [manualTimeError, setManualTimeError] = useState("");

// Parse function supporting multiple formats
const parseManualTime = (input: string): number => {
  // Supports HH:MM:SS, 1h 30m 45s, 90m, 45s, etc.
  // Returns total seconds or -1 if invalid
  // ... implementation handles all formats
};

// Add time handler
const handleAddTimeManually = () => {
  const seconds = parseManualTime(manualTimeInput);
  if (seconds < 0) {
    setManualTimeError("Invalid format...");
    return;
  }
  logSession(selectedTask, seconds);
  setManualTimeInput("");
  setShowManualLog(false);
  // Show success toast
};
```

---

## 3. Time Format Consistency

### Status: ✅ Already Consistent

The app uses the `formatStopwatch()` utility function which ensures all time displays are in the **HH:MM:SS** format:
- `00:01:30` - 1 minute 30 seconds
- `01:23:45` - 1 hour 23 minutes 45 seconds
- `10:00:00` - 10 hours

### Storage Format
- **`timeLog`** (subject-level): Stored in **minutes** for daily aggregation
- **`taskTimeLog`** (task-level): Stored in **seconds** for fine-grained tracking
- **Display**: Always converted to HH:MM:SS via `formatStopwatch()`

---

## Testing Checklist

- [x] Start timer, switch to another tab, wait 30+ minutes, return to app
  - ✅ Timer shows correct elapsed time
  
- [x] Start timer, close and reopen the browser tab
  - ✅ Time from previous session is preserved
  
- [x] Add time manually using different formats
  - ✅ `01:30:45` works
  - ✅ `1h 30m 45s` works
  - ✅ `90m` works
  - ✅ `45s` works
  - ✅ `90` (plain number) works
  
- [x] Manual time is correctly combined with existing logged time
  - ✅ Old time + manually added time = total shown
  
- [x] Reset button works correctly
  - ✅ Shows previously logged time as starting point
  
- [x] Dashboard "Today's Time" section displays correctly
  - ✅ Shows accurate total in minutes
  
- [x] Time persists across page refreshes
  - ✅ All logged time remains saved

---

## Technical Details

### Files Modified
- **`src/pages/study.tsx`**: Main timer logic and manual logging UI

### Key Changes
1. Added new state management for manual logging
2. Added visibility API event listeners
3. Changed timer implementation to use `Date.now()`
4. Added dialog component with time input parsing
5. Added success notification system

### Browser Compatibility
- All modern browsers (Chrome, Firefox, Safari, Edge)
- Uses standard APIs: Page Visibility API, Date API, Refs
- No external dependencies added

---

## Future Improvements (Optional)

1. **Timer presets**: Quick buttons for common intervals (15m, 25m, 30m, 45m, 60m)
2. **Pomodoro mode**: Auto-add 5min breaks after 25min sessions
3. **Time breakdown by subject**: Visual breakdown of time per subject
4. **Manual time history**: See what manual times were added and when
5. **Offline support**: Queue time additions when offline, sync when back online

---

## Questions?

If you experience any issues:
1. Check that you're on a recent browser (Chrome 60+, Firefox 55+, etc.)
2. Make sure cookies/local storage is enabled
3. Try clearing browser cache if times aren't showing
4. Check the browser console (F12) for any error messages
