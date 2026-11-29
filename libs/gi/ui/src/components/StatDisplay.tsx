import { iconInlineProps } from '@genshin-optimizer/common/svgicons'
import { ColorText } from '@genshin-optimizer/common/ui'
import { getUnitStr } from '@genshin-optimizer/common/util'
import { Translate } from '@genshin-optimizer/gi/i18n'
import type { StatKey } from '@genshin-optimizer/gi/keymap'
import { KeyMap } from '@genshin-optimizer/gi/keymap'
import { StatIcon } from '@genshin-optimizer/gi/svgicons'
import { Box } from '@mui/material'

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

export function StatDisplayName({ statKey }: { statKey: string }) {
  if (localizedStatKeys.has(statKey))
    return <Translate ns="statKey_gen" key18={statKey} />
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
