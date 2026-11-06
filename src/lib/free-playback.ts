export interface FreePlaybackProgress {
  watchedSeconds: number;
  reachedLimit: boolean;
  stopAt: number | null;
}

export const advanceFreePlayback = (
  currentPosition: number,
  previousPosition: number,
  watchedSeconds: number,
  limitSeconds: number,
  playbackRate = 1,
): FreePlaybackProgress => {
  const rate = Number.isFinite(playbackRate) && playbackRate > 0 ? playbackRate : 1;
  const positionDelta = Math.max(0, currentPosition - previousPosition);
  const delta = positionDelta / rate;
  const remaining = Math.max(0, limitSeconds - watchedSeconds);
  if (remaining === 0) {
    return { watchedSeconds: limitSeconds, reachedLimit: true, stopAt: previousPosition };
  }
  if (delta >= remaining) {
    return {
      watchedSeconds: limitSeconds,
      reachedLimit: true,
      stopAt: previousPosition + remaining * rate,
    };
  }
  return {
    watchedSeconds: Math.min(limitSeconds, watchedSeconds + delta),
    reachedLimit: false,
    stopAt: null,
  };
};
