import { useDataManagerKeys } from '@genshin-optimizer/common/database-ui'
import type { GeneralAutocompleteOption } from '@genshin-optimizer/common/ui'
import { GeneralAutocompleteMulti } from '@genshin-optimizer/common/ui'
import type {
  LocationCharacterKey,
  WeaponTypeKey,
} from '@genshin-optimizer/gi/consts'
import {
  allLocationCharacterKeys,
  allTravelerKeys,
  charKeyToLocCharKey,
  charKeyToLocGenderedCharKey,
} from '@genshin-optimizer/gi/consts'
import { useDatabase, useDBMeta } from '@genshin-optimizer/gi/db-ui'
import { getCharStat } from '@genshin-optimizer/gi/stats'
import type { Variant } from '@genshin-optimizer/gi/wr'
import CheckIcon from '@mui/icons-material/Check'
import { Box, Skeleton } from '@mui/material'
import { Suspense, useCallback, useContext, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { SillyContext } from '../../context'
import { CharIconSide } from './CharIconSideElement'

export function LocationAutocomplete({
  locations,
  setLocations,
  disabled,
  weaponType,
}: {
  locations: LocationCharacterKey[]
  setLocations: (locations: LocationCharacterKey[]) => void
  disabled?: boolean
  weaponType?: WeaponTypeKey
}) {
  const { t } = useTranslation([
    'ui',
    'artifact',
    'sillyWisher_charNames',
    'charNames_gen',
  ])
  const { silly } = useContext(SillyContext)
  const database = useDatabase()
  const { gender } = useDBMeta()
  const toText = useCallback(
    (silly: boolean) =>
      (key: LocationCharacterKey): string =>
        t(
          `${
            silly ? 'sillyWisher_charNames' : 'charNames_gen'
          }:${charKeyToLocGenderedCharKey(
            database.chars.LocationToCharacterKey(key),
            gender
          )}`
        ),
    [database, gender, t]
  )

  const charKeys = useDataManagerKeys(database.chars)
  const charInDb = useMemo(
    () => charKeys.map((c) => charKeyToLocCharKey(c)),
    [charKeys]
  )

  const toImg = useCallback(
    (key: LocationCharacterKey) => (
      <Box sx={{ opacity: charInDb.includes(key) ? undefined : 0.7 }}>
        <CharIconSide
          characterKey={database.chars.LocationToCharacterKey(key)}
        />
      </Box>
    ),
    [database, charInDb]
  )
  const isFavorite = useCallback(
    (key: LocationCharacterKey) =>
      key === 'Traveler'
        ? allTravelerKeys.some((key) => database.charMeta.get(key).favorite)
        : database.charMeta.get(key).favorite,
    [database]
  )

  const options = useMemo(
    () =>
      Array.from(
        new Set(
          allLocationCharacterKeys.filter(
            (key) =>
              !weaponType ||
              getCharStat(database.chars.LocationToCharacterKey(key))
                .weaponType === weaponType
          )
        )
      )
        .map(
          (v): GeneralAutocompleteOption<LocationCharacterKey> => ({
            key: v,
            label: toText(silly)(v),
            favorite: isFavorite(v),
            alternateNames: silly ? [toText(!silly)(v)] : undefined,
            color: charInDb.includes(v) ? undefined : ('secondary' as Variant),
          })
        )
        .sort((a, b) => {
          if (a.favorite && !b.favorite) return -1
          if (!a.favorite && b.favorite) return 1
          if (!a.color && b.color) return -1
          if (a.color && !b.color) return 1
          return a.label.localeCompare(b.label)
        }),
    [database, charInDb, weaponType, toText, silly, isFavorite]
  )
  return (
    <Suspense fallback={<Skeleton variant="text" width={100} />}>
      <GeneralAutocompleteMulti<LocationCharacterKey>
        size="small"
        options={options}
        valueKeys={locations}
        onChange={setLocations}
        toImg={toImg}
        toExItemLabel={(key) =>
          locations.includes(key) && <CheckIcon fontSize="small" />
        }
        label={
          locations.length ? undefined : t('artifact:filterLocation.inventory')
        }
        disabled={disabled}
        limitTags={2}
        sx={{
          // Keep the search field focusable without reserving a row below long tags.
          '&:not(.Mui-focused) .MuiAutocomplete-inputRoot .MuiAutocomplete-input':
            locations.length
              ? { position: 'absolute', width: 0, minWidth: 0, padding: 0 }
              : {},
        }}
        chipProps={{ variant: 'outlined', size: 'small' }}
      />
    </Suspense>
  )
}
