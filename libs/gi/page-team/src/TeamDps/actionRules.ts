import type { CharacterKey } from '@genshin-optimizer/gi/consts'

export type TeamDpsRuleEntry = {
  section: string
  key: string
  hits: number
}
export type TeamDpsKind = 'A' | 'Z' | 'E' | 'Q'
export type TeamDpsCharacterRules = Record<
  TeamDpsKind,
  Record<string, TeamDpsRuleEntry[]>
>

export const teamDpsKinds: TeamDpsKind[] = ['A', 'Z', 'E', 'Q']
export const teamDpsKindTokens: Record<TeamDpsKind, string> = {
  A: 'A',
  Z: 'Z',
  E: 'E',
  Q: 'Q',
}

export function emptyCharacterRules(): TeamDpsCharacterRules {
  return { A: {}, Z: {}, E: {}, Q: {} }
}

export const recommendedTeamDpsRules: Partial<
  Record<CharacterKey, TeamDpsCharacterRules>
> = {
  Vesna: {
    A: {
      '1': [
        { section: 'normal', key: '0', hits: 1 },
        { section: 'skill', key: 'windPinionDmg', hits: 1 },
      ],
    },
    Z: {
      '1': [
        { section: 'charged', key: 'dmg', hits: 1 },
        { section: 'skill', key: 'windPinionDmg', hits: 1 },
      ],
    },
    E: {
      '1': [{ section: 'skill', key: 'skillDmg', hits: 1 }],
      '2': [
        { section: 'skill', key: 'sword1Dmg', hits: 1 },
        { section: 'reaction', key: 'stellarswirl', hits: 1 },
      ],
      '3': [
        { section: 'skill', key: 'sword2Dmg', hits: 1 },
        { section: 'skill', key: 'sword2SpiritStellarswirlDmg', hits: 1 },
        { section: 'reaction', key: 'stellarswirl', hits: 1 },
      ],
      '4': [
        { section: 'skill', key: 'sword3SpiritStellarswirlDmg', hits: 4 },
        {
          section: 'skill',
          key: 'sword3SpiritFinalStellarswirlDmg',
          hits: 1,
        },
      ],
    },
    Q: {
      '1': [{ section: 'burst', key: 'spiritStellarswirlDmg', hits: 1 }],
    },
  },
  AnastasiaBeta: {
    A: {
      '1': [{ section: 'normal', key: '0', hits: 1 }],
    },
    Z: {
      '1': [{ section: 'charged', key: 'aimedCharged', hits: 1 }],
    },
    E: {
      '1': [
        { section: 'skill', key: 'skillDmg', hits: 1 },
        { section: 'skill', key: 'coronaDmg', hits: 10 },
      ],
      '2': [{ section: 'burst', key: 'triumphStellarswirlDmg', hits: 1 }],
    },
    Q: {
      '1': [
        { section: 'burst', key: 'burstDmg', hits: 1 },
        { section: 'skill', key: 'coronaStellarswirlDmg', hits: 10 },
        {
          section: 'burst',
          key: 'coronaExtraStellarswirlDmg',
          hits: 10,
        },
      ],
    },
  },
  Odette: {
    A: {},
    Z: {},
    E: {
      '1': [{ section: 'skill', key: 'skillDmg', hits: 1 }],
      '2': [
        { section: 'skill', key: 'codaDotDmg', hits: 5 },
        { section: 'skill', key: 'codaStellarswirlDmg', hits: 1 },
        { section: 'constellation1', key: 'stellarswirl_dmg', hits: 1 },
        { section: 'skill', key: 'plumeStellarswirlDmg', hits: 5 },
        { section: 'skill', key: 'wingStellarswirlDmg', hits: 4 },
      ],
    },
    Q: {},
  },
  Vodyanitsa: {
    A: {},
    Z: {},
    E: {
      '1': [
        { section: 'skill', key: 'skillDmg', hits: 1 },
        { section: 'skill', key: 'hornDmg', hits: 6 },
      ],
    },
    Q: {
      '1': [{ section: 'burst', key: 'skillDmg', hits: 1 }],
    },
  },
  Faruzan: {
    A: {},
    Z: {},
    E: {},
    Q: {
      '1': [{ section: 'burst', key: 'dmg', hits: 1 }],
    },
  },
}

export type ActionRulesStore = Record<string, TeamDpsCharacterRules>

export function savedCharacterRules(
  store: ActionRulesStore | undefined,
  key: CharacterKey
): TeamDpsCharacterRules | undefined {
  return store?.[key]
}

export function effectiveCharacterRules(
  store: ActionRulesStore | undefined,
  key: CharacterKey
): TeamDpsCharacterRules | undefined {
  const saved = store?.[key]
  if (saved) return saved
  const recommended = recommendedTeamDpsRules[key]
  return recommended
    ? (JSON.parse(JSON.stringify(recommended)) as TeamDpsCharacterRules)
    : undefined
}

export function nextActionRulesStore(
  store: ActionRulesStore | undefined,
  key: CharacterKey,
  rules: TeamDpsCharacterRules
): ActionRulesStore {
  const next: ActionRulesStore = { ...(store ?? {}) }
  const empty = teamDpsKinds.every((k) => !segmentsOf(rules, k).length)
  if (empty) delete next[key]
  else next[key] = rules
  return next
}

/** Parse a rotation token like `A1`, `Z2`, `E3`, `Q1`; bare aliases map to segment 1. */
export function parseActionToken(
  token: string
): { kind: TeamDpsKind; segment: string } | undefined {
  const normalized = token.trim()
  const alias: Record<string, string> = {
    A: 'A1',
    E: 'E1',
    Q: 'Q1',
    普攻: 'A1',
    重击: 'Z1',
  }
  const full = alias[normalized] ?? normalized.toUpperCase()
  const match = full.match(/^([AZEQ])(\d{1,2})$/)
  if (!match) return undefined
  return { kind: match[1] as TeamDpsKind, segment: String(Number(match[2])) }
}

export function segmentsOf(
  rules: TeamDpsCharacterRules | undefined,
  kind: TeamDpsKind
): string[] {
  if (!rules) return []
  return Object.keys(rules[kind] ?? {}).sort((a, b) => Number(a) - Number(b))
}
