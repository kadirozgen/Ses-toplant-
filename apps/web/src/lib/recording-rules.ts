/** Kayıt süre kuralları */
export const MAX_RECORDING_MS = 2 * 3600_000;
export const RECORDING_KEEP_MS = 24 * 3600_000;

/** Kaydın silineceği an (kayıt bitmeden bilinmez) */
export const recordingExpiresAt = (endedAt: Date) => new Date(endedAt.getTime() + RECORDING_KEEP_MS);
