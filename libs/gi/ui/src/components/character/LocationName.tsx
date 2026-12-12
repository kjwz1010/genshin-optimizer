import type {
  CharacterKey,
  LocationCharacterKey,
  LocationKey,
} from '@genshin-optimizer/gi/consts'
import { useDatabase, useDBMeta } from '@genshin-optimizer/gi/db-ui'
import BusinessCenterIcon from '@mui/icons-material/BusinessCenter'
import GroupIcon from '@mui/icons-material/Group'
import type { TypographyProps } from '@mui/material'
import { Box, Chip, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { CharIconSide } from './CharIconSideElement'
import { CharacterName } from './Trans'

export function LocationName({
  location,
  ...props
}: { location: LocationKey } & TypographyProps) {
  const { t } = useTranslation('ui')
  const database = useDatabase()
  const { gender } = useDBMeta()

  const characterKey =
    location &&
    (database?.chars.LocationToCharacterKey(location) ??
      (location as unknown as CharacterKey))
  return (
    <Typography component="span" {...props}>
      {characterKey ? (
        <Box>
          <CharIconSide characterKey={characterKey} />
          <Box sx={{ pl: 1 }} component="span">
            <CharacterName characterKey={characterKey} gender={gender} />
          </Box>
        </Box>
      ) : (
        <span>
          <BusinessCenterIcon sx={{ verticalAlign: 'text-bottom' }} />{' '}
          {t('inventory')}
        </span>
      )}
    </Typography>
  )
}

export function LocationChip({
  locations,
}: {
  locations: LocationCharacterKey[]
}) {
  const database = useDatabase()
  const [location] = locations
  return (
    <Chip
      size="small"
      label={
        locations.length > 1 ? (
          <Box
            component="span"
            sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
          >
            <GroupIcon fontSize="small" />
            {locations.length}
          </Box>
        ) : location ? (
          <CharIconSide
            characterKey={database.chars.LocationToCharacterKey(location)}
          />
        ) : (
          <BusinessCenterIcon />
        )
      }
      color="secondary"
      sx={{
        overflow: 'visible',
        '.MuiChip-label': { overflow: 'visible' },
      }}
    />
  )
}
