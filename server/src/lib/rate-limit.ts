import { createHmac } from 'node:crypto'
import { config } from '../config.ts'

/** Visitor IPs are never stored as-is; only a keyed hash is kept. */
export function hashIp(ip: string): string {
  return createHmac('sha256', config.ipHashSecret).update(ip).digest('hex').slice(0, 32)
}

const HOUR = 60 * 60 * 1000
const recent = new Map<string, number[]>()

/** Sliding one-hour window of accepted enquiries per visitor. */
export function underHourlyLimit(ipHash: string): boolean {
  const now = Date.now()
  const times = (recent.get(ipHash) ?? []).filter((t) => now - t < HOUR)
  recent.set(ipHash, times)
  return times.length < config.limits.perHour
}

export function recordSubmission(ipHash: string): void {
  const times = recent.get(ipHash) ?? []
  times.push(Date.now())
  recent.set(ipHash, times)
}

// Drop idle entries so the map cannot grow without bound.
setInterval(() => {
  const now = Date.now()
  for (const [key, times] of recent) {
    if (!times.some((t) => now - t < HOUR)) recent.delete(key)
  }
}, HOUR).unref()
