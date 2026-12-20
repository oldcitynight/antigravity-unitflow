// SPDX-License-Identifier: GPL-3.0-only
import lines from './lines.json' with { type: 'json' }
import {
  COMPAT_FILENAMES,
  resolveClientLine,
  validateLineTable,
  buildSlotArtifactPlan,
} from './client-compat-engine.mjs'

export const CLIENT_TARGET = 'antigravity'
export const COMPAT_FILENAME = COMPAT_FILENAMES.antigravity

export function listLines() {
  return lines
}

export function compatibility(version, expectedSlot = undefined) {
  return resolveClientLine(lines, version, expectedSlot)
}

export function validateLines() {
  return validateLineTable(lines, CLIENT_TARGET)
}

export function buildSlotPlan(slot) {
  const line = lines.find(row => row.slot === slot)
  if (!line) throw new Error(`UNKNOWN_SLOT [antigravity]: ${slot}`)
  return buildSlotArtifactPlan(CLIENT_TARGET, line)
}
