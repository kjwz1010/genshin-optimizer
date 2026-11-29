import { iconInlineProps } from '@genshin-optimizer/common/svgicons'
import { ColorText } from '@genshin-optimizer/common/ui'
import { getUnitStr } from '@genshin-optimizer/common/util'
import { Translate } from '@genshin-optimizer/gi/i18n'
import type { StatKey } from '@genshin-optimizer/gi/keymap'
import { KeyMap } from '@genshin-optimizer/gi/keymap'
import { StatIcon } from '@genshin-optimizer/gi/svgicons'
import { Box } from '@mui/material'
import type { ReactNode } from 'react'

const localizedStatKeys = new Set([
  'hp',
  'hp_',
  'atk',
  'atk_',
  'def',
  'def_',
  'eleMas',
  'enerRech_',
  'critRate_',
  'critDMG_',
  'heal_',
  'physical_dmg_',
  'anemo_dmg_',
  'geo_dmg_',
  'electro_dmg_',
  'hydro_dmg_',
  'pyro_dmg_',
  'cryo_dmg_',
  'dendro_dmg_',
])

const elementKeys = [
  'anemo',
  'geo',
  'electro',
  'hydro',
  'pyro',
  'cryo',
  'dendro',
  'physical',
]

const moveKeys = [
  'normal',
  'charged',
  'plunging',
  'plunging_collision',
  'plunging_impact',
  'elemental',
  'skill',
  'burst',
]

const reactionNames = new Set([
  'overloaded',
  'shattered',
  'electrocharged',
  'lunarcharged',
  'superconduct',
  'swirl',
  'burning',
  'bloom',
  'burgeon',
  'hyperbloom',
  'lunarbloom',
  'lunarcrystallize',
  'stellarconduct',
  'stellarswirl',
  'vaporize',
  'melt',
  'spread',
  'aggravate',
])

const baseStatLabelKeys = [
  'base',
  'dmg_',
  'dmgInc',
  'all_dmg_',
  'all_dmgInc',
  'weakspotDMG_',
  'incHeal_',
  'shield_',
  'cdRed_',
  'skillCDRed_',
  'burstCDRed_',
  'moveSPD_',
  'atkSPD_',
  'stamina',
  'staminaDec_',
  'staminaSprintDec_',
  'staminaGlidingDec_',
  'staminaChargedDec_',
  'dmgRed_',
  'normalEle_dmg_',
  'heal_multi',
  'healInc',
  'transformative_level_multi',
  'crystallize_level_multi_',
  'amplificative_dmg_',
  'transformative_dmg_',
  'crystallize_dmg_',
  'crystallize',
  'base_amplifying_multi_',
  'base_transformative_multi_',
  'base_crystallize_multi_',
  'enemyLevel',
  'enemyLevel_multi_',
  'enemyDef_multi_',
  'enemyDefRed_',
  'enemyDefIgn_',
  'infusionSelf',
  'infusionAura',
  'autoBoost',
  'skillBoost',
  'burstBoost',
  'base_atk',
  'base_hp',
  'base_def',
  'level',
  'ascension',
  'constellation',
  'auto',
  'skill',
  'burst',
]

const specialStatNameKeys: Record<string, string> = {
  stellarswirl_vortex1_hit: 'statNames.stellarswirlVortex1',
  stellarswirl_vortex2_hit: 'statNames.stellarswirlVortex2',
  stellarconduct_electro_critDMG_: 'statNames.stellarconductElectroCritDMG',
}

function tr(key: string): ReactNode {
  return <Translate ns="ui" key18={key} />
}

function elementLabel(element: string): ReactNode {
  return tr(`statTokens.elements.${element}`)
}

function moveLabel(move: string): ReactNode {
  return tr(`statTokens.moves.${move}`)
}

function suffixLabel(group: string, suffix: string): ReactNode {
  return tr(`${group}.${suffix}`)
}

export function StatDisplayName({ statKey }: { statKey: string }) {
  if (localizedStatKeys.has(statKey))
    return <Translate ns="statKey_gen" key18={statKey} />
  if (statKey in specialStatNameKeys)
    return tr(specialStatNameKeys[statKey])

  // Elemental damage/resistance/bonus stats
  for (const element of elementKeys) {
    if (statKey === `${element}_enemyRes_`)
      return (
        <>
          {tr('statTokens.enemy')}
          {elementLabel(element)}
          {suffixLabel('elementSuffix', 'res_')}
        </>
      )
    for (const suffix of ['res_', 'dmgInc', 'critRate_', 'critDMG_'])
      if (statKey === `${element}_${suffix}`)
        return (
          <>
            {elementLabel(element)}
            {suffixLabel('elementSuffix', suffix)}
          </>
        )
    if (statKey === `${element}_crystallize`)
      return (
        <>
          {elementLabel(element)}
          {suffixLabel('statSuffix', 'crystallize')}
        </>
      )
    if (statKey === `${element}_swirl_hit`)
      return (
        <>
          {elementLabel(element)}
          {suffixLabel('statSuffix', 'swirlHit')}
        </>
      )
  }

  // Hit move stats
  for (const move of moveKeys)
    for (const suffix of ['dmg_', 'dmgInc', 'critRate_', 'critDMG_'])
      if (statKey === `${move}_${suffix}`)
        return (
          <>
            {moveLabel(move)}
            {suffixLabel('moveSuffix', suffix)}
          </>
        )

  const reactionMatch = statKey.match(
    /^([a-z]+)_(hit|dmg_|dmgInc|multi_|mult_|critRate_|critDMG_|baseDmg_|specialDmg_|reactionDmgInc|directDmgInc)$/
  )
  if (reactionMatch && reactionNames.has(reactionMatch[1])) {
    return (
      <>
        {tr(`reactionNames.${reactionMatch[1]}`)}
        {suffixLabel('statSuffix', reactionMatch[2])}
      </>
    )
  }

  if (baseStatLabelKeys.includes(statKey)) return tr(`statLabels.${statKey}`)

  return <>{KeyMap.get(statKey as StatKey)}</>
}

export function StatWithUnit({
  statKey,
  disableIcon = false,
}: {
  statKey: StatKey
  disableIcon?: boolean
}) {
  return (
    <Box
      component="span"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
      }}
    >
      {!disableIcon && (
        <StatIcon statKey={statKey} iconProps={iconInlineProps} />
      )}
      <span>
        <StatDisplayName statKey={statKey} />
        {getUnitStr(statKey)}
      </span>
    </Box>
  )
}
export function StatColoredWithUnit({
  statKey,
  disableIcon = false,
}: {
  statKey: StatKey
  disableIcon?: boolean
}) {
  return (
    <ColorText color={KeyMap.getVariant(statKey)}>
      <StatWithUnit statKey={statKey} disableIcon={disableIcon} />
    </ColorText>
  )
}
