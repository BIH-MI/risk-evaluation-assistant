import { useState, useEffect, useRef } from "react";
import { useEntityLockApi } from "api/locks";

// Set when a closing page releases its lock. A reloaded page or another tab
// editing the same record then re-takes the lock shortly after, in case that
// release reaches the backend after their own acquire.
const RELEASE_MARKER_KEY = "rea-lock-released";
const RELEASE_MARKER_TTL_MS = 10 * 1000;
const RECHECK_AFTER_RELEASE_MS = 2 * 1000;

function wasReleasedRecently(lockKey) {
  try {
    const marker = localStorage.getItem(RELEASE_MARKER_KEY) || "";
    const releasedAt = Number(marker.slice(lockKey.length + 1));
    return (
      marker.startsWith(`${lockKey}:`) &&
      Date.now() - releasedAt < RELEASE_MARKER_TTL_MS
    );
  } catch {
    return false; // storage unavailable
  }
}

/**
 * Manages acquiring and releasing a lock for a specific entity.
 * NOW INCLUDES A HEARTBEAT to prevent locks from expiring while the user is active.
 * @param {string} entityType - E.g., "DATASET"
 * @param {string} entityId - The ID of the entity
 * @param {Function} onError - Callback (error, lockedBy) when the lock cannot be
 *   acquired or is lost; lockedBy is the current holder's username, if known
 * @returns {boolean} isLocked - True if we currently hold the lock
 */
export function useActiveLock(entityType, entityId, onError) {
  const { lock, unlock, who } = useEntityLockApi();
  const [isLocked, setIsLocked] = useState(false);

  // Use Refs to keep functions stable across renders
  const lockRef = useRef(lock);
  const unlockRef = useRef(unlock);
  const whoRef = useRef(who);
  const onErrorRef = useRef(onError);

  // Track internal lock state to avoid state updates if already locked
  const isLockedRef = useRef(false);

  // Update refs if the API hook returns new instances
  useEffect(() => {
    lockRef.current = lock;
    unlockRef.current = unlock;
    whoRef.current = who;
    onErrorRef.current = onError;
  }, [lock, unlock, who, onError]);

  useEffect(() => {
    setIsLocked(false);
    isLockedRef.current = false;

    if (!entityId) return;

    let active = true;
    let heartbeatInterval = null; // <-- Reference for the interval

    const acquire = async () => {
      try {
        // This will acquire the lock initially,
        // OR refresh the 30-minute timer if we already own it.
        await lockRef.current(entityType, entityId);

        if (active) {
          if (!isLockedRef.current) {
            setIsLocked(true);
            isLockedRef.current = true;
          }
        }
      } catch (err) {
        if (active) {
          setIsLocked(false);
          isLockedRef.current = false;
          // Tell the caller who holds the lock now, if anyone.
          const lockedBy = await whoRef
            .current(entityType, entityId)
            .catch(() => null);
          if (active && onErrorRef.current) onErrorRef.current(err, lockedBy);
        }
      }
    };

    // 1. Acquire Lock ONCE immediately on mount
    acquire();

    // 2. Start the Heartbeat
    // Run every 5 minutes (300,000 milliseconds)
    const HEARTBEAT_MS = 5 * 60 * 1000;

    heartbeatInterval = setInterval(() => {
      if (isLockedRef.current) {
        acquire(); // Pings the backend to trigger SCENARIO 1
      }
    }, HEARTBEAT_MS);

    // 3. Page teardown (tab close, reload, leaving the site) skips the React
    // cleanup below, so release the lock with a request that outlives the page.
    const lockKey = `${entityType}:${entityId}`;
    let recheckTimeout = null;
    const recheckSoon = () => {
      clearTimeout(recheckTimeout);
      recheckTimeout = setTimeout(() => {
        if (isLockedRef.current) acquire();
      }, RECHECK_AFTER_RELEASE_MS);
    };

    const handlePageHide = () => {
      if (!isLockedRef.current) return;
      isLockedRef.current = false;
      setIsLocked(false);
      try {
        localStorage.setItem(RELEASE_MARKER_KEY, `${lockKey}:${Date.now()}`);
      } catch {
        // storage unavailable: the release below still goes out
      }
      unlockRef
        .current(entityType, entityId, { keepalive: true })
        .catch(() => {});
    };
    // Restored from the back/forward cache: the lock was released on pagehide.
    const handlePageShow = (event) => {
      if (!event.persisted) return;
      acquire();
      recheckSoon();
    };
    // Another tab released this lock while closing.
    const handleStorage = (event) => {
      if (
        event.key === RELEASE_MARKER_KEY &&
        event.newValue?.startsWith(`${lockKey}:`)
      ) {
        recheckSoon();
      }
    };

    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("storage", handleStorage);

    // This tab may have just released the lock while reloading.
    if (wasReleasedRecently(lockKey)) recheckSoon();

    // 4. Cleanup: Release lock and stop heartbeat on unmount
    return () => {
      active = false;

      // Clear the interval so it stops pinging
      if (heartbeatInterval) {
        clearInterval(heartbeatInterval);
      }
      clearTimeout(recheckTimeout);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("storage", handleStorage);

      if (isLockedRef.current) {
        unlockRef.current(entityType, entityId).catch(() => {});
        isLockedRef.current = false;
      }
    };
  }, [entityType, entityId]);

  return isLocked;
}
