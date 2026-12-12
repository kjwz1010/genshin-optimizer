import {
  zodBoolean,
  zodEnumWithDefault,
} from '@genshin-optimizer/common/database'
import { HOUR_MS } from '@genshin-optimizer/common/util'
import { z } from 'zod'
import type { ArtCharDatabase } from '../ArtCharDatabase'
import { DataEntry } from '../DataEntry'

export const RESIN_MAX = 200
export const timeZones = {
  America: -5 * HOUR_MS,
  Europe: HOUR_MS,
  Asia: 8 * HOUR_MS,
  'TW, HK, MO': 8 * HOUR_MS,
}
const timeZoneKeys = Object.keys(timeZones) as [TimeZoneKey, ...TimeZoneKey[]]
export type TimeZoneKey = keyof typeof timeZones

const actionRuleEntrySchema = z.object({
  section: z.string(),
  key: z.string(),
  hits: z.number().min(1),
})
export type ActionRuleEntry = z.infer<typeof actionRuleEntrySchema>
export type ActionRulesByCharacter = Record<
  string,
  Record<string, Record<string, ActionRuleEntry[]>>
>

const actionSegments = z.record(z.string(), z.array(actionRuleEntrySchema))
const characterRules = z.object({
  A: actionSegments.default({}),
  Z: actionSegments.default({}),
  E: actionSegments.default({}),
  Q: actionSegments.default({}),
})
const actionPreset = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  rules: characterRules,
})

const displayToolSchema = z.object({
  resin: z
    .number()
    .int()
    .min(0)
    .catch(() => RESIN_MAX),
  resinDate: z
    .number()
    .int()
    .min(0)
    .catch(() => Date.now()),
  timeZoneKey: zodEnumWithDefault(timeZoneKeys, timeZoneKeys[0]),
  tcMode: zodBoolean().optional(),
  actionRules: z.record(z.string(), characterRules).default({}),
  defaultActionPresetNames: z
    .record(z.string(), z.string().trim().min(1))
    .default({}),
  actionPresets: z.record(z.string(), z.array(actionPreset)).default({}),
})
export type IDisplayToolEntry = z.infer<typeof displayToolSchema>

function initialState(): IDisplayToolEntry {
  return displayToolSchema.parse({})
}

export class DisplayToolEntry extends DataEntry<
  'display_tool',
  'display_tool',
  IDisplayToolEntry,
  IDisplayToolEntry
> {
  constructor(database: ArtCharDatabase) {
    super(database, 'display_tool', initialState, 'display_tool')
  }
  override validate(obj: unknown): IDisplayToolEntry | undefined {
    const result = displayToolSchema.safeParse(obj)
    return result.success ? result.data : undefined
  }
}
