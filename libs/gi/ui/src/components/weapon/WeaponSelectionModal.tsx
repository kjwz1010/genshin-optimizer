import {
  CardThemed,
  ImgIcon,
  ModalWrapper,
  StarsDisplay,
} from '@genshin-optimizer/common/ui'
import { catTotal } from '@genshin-optimizer/common/util'
import { imgAssets, weaponAsset } from '@genshin-optimizer/gi/assets'
import type { WeaponKey, WeaponTypeKey } from '@genshin-optimizer/gi/consts'
import {
  allRarityKeys,
  allWeaponKeys,
  allWeaponTypeKeys,
} from '@genshin-optimizer/gi/consts'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import type { WeaponSheet } from '@genshin-optimizer/gi/sheets'
import { getWeaponSheet } from '@genshin-optimizer/gi/sheets'
import { getWeaponStat } from '@genshin-optimizer/gi/stats'
import CloseIcon from '@mui/icons-material/Close'
import SearchIcon from '@mui/icons-material/Search'
import {
  Box,
  CardActionArea,
  CardContent,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from '@mui/material'
import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  listFilterContentStyles,
  selectionDialogStyles,
  selectionFiltersStyles,
  selectionResultsStyles,
} from '../../listToolbarStyles'
import { WeaponRarityToggle, WeaponToggle } from '../toggles'
import { WeaponName } from './WeaponTrans'

type WeaponSelectionModalProps = {
  show: boolean
  ascension?: number
  onHide: () => void
  onSelect: (wKey: WeaponKey) => void
  filter?: (sheet: WeaponSheet) => boolean
  weaponTypeFilter?: WeaponTypeKey | ''
}

export function WeaponSelectionModal({
  show,
  ascension = 0,
  onHide,
  onSelect,
  filter = () => true,
  weaponTypeFilter,
}: WeaponSelectionModalProps) {
  const { t } = useTranslation(['page_weapon', 'weaponNames_gen', 'ui'])
  const [weaponFilter, setWeaponfilter] = useState<WeaponTypeKey[]>(
    weaponTypeFilter ? [weaponTypeFilter] : [...allWeaponTypeKeys]
  )

  const database = useDatabase()
  const [state, setState] = useState(database.displayWeapon.get())
  useEffect(
    () => database.displayWeapon.follow((_r, dbMeta) => setState(dbMeta)),
    [database]
  )

  useEffect(() => {
    weaponTypeFilter && setWeaponfilter([weaponTypeFilter])
  }, [weaponTypeFilter])

  const [searchTerm, setSearchTerm] = useState('')
  const deferredSearchTerm = useDeferredValue(searchTerm)

  const { rarity } = state
  const weaponIdList = useMemo(
    () =>
      allWeaponKeys
        .filter((wKey) => filter(getWeaponSheet(wKey)))
        .filter((wKey) => weaponFilter.includes(getWeaponStat(wKey).weaponType))
        .filter(
          (wKey) =>
            !deferredSearchTerm ||
            t(`weaponNames_gen:${wKey}`)
              .toLowerCase()
              .includes(deferredSearchTerm.toLowerCase())
        )
        .filter((wKey) => rarity.includes(getWeaponStat(wKey).rarity))
        .sort((a, b) => getWeaponStat(b).rarity - getWeaponStat(a).rarity),
    [deferredSearchTerm, filter, rarity, t, weaponFilter]
  )

  const weaponTotals = useMemo(
    () =>
      catTotal(allWeaponTypeKeys, (ct) =>
        allWeaponKeys.forEach((wk) => {
          const wtk = getWeaponStat(wk).weaponType
          ct[wtk].total++
          if (weaponIdList.includes(wk)) ct[wtk].current++
        })
      ),
    [weaponIdList]
  )

  const weaponRarityTotals = useMemo(
    () =>
      catTotal(allRarityKeys, (ct) =>
        allWeaponKeys.forEach((wk) => {
          const wr = getWeaponStat(wk).rarity
          ct[wr].total++
          if (weaponIdList.includes(wk)) ct[wr].current++
        })
      ),
    [weaponIdList]
  )

  return (
    <ModalWrapper
      open={show}
      onClose={onHide}
      containerProps={{ maxWidth: 'lg', sx: { minHeight: '100dvh', py: 1 } }}
    >
      <CardThemed
        role="dialog"
        aria-modal="true"
        aria-label={t('ui:selectWeapon')}
        sx={selectionDialogStyles}
      >
        <CardContent sx={listFilterContentStyles}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <TextField
              autoFocus
              size="small"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              label={t('weaponName')}
              fullWidth
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <IconButton aria-label={t('ui:close')} onClick={onHide}>
              <CloseIcon />
            </IconButton>
          </Box>
          <Box sx={selectionFiltersStyles}>
            <WeaponToggle
              fullWidth
              value={weaponFilter}
              totals={weaponTotals}
              onChange={setWeaponfilter}
              disabled={!!weaponTypeFilter}
              size="small"
            />
            <WeaponRarityToggle
              fullWidth
              onChange={(rarity) => database.displayWeapon.set({ rarity })}
              value={rarity}
              totals={weaponRarityTotals}
              size="small"
            />
          </Box>
        </CardContent>
        <Divider />
        <CardContent sx={selectionResultsStyles}>
          <Grid container spacing={1}>
            {weaponIdList.map((weaponKey) => {
              const weaponStat = getWeaponStat(weaponKey)
              return (
                <Grid
                  key={weaponKey}
                  size={{
                    xs: 12,
                    sm: 6,
                    lg: 3,
                    md: 4,
                  }}
                >
                  <CardThemed
                    sx={{
                      height: '100%',
                      bgcolor: '#172235',
                      borderColor: '#344259',
                    }}
                  >
                    <CardActionArea
                      onClick={() => {
                        onHide()
                        onSelect(weaponKey)
                      }}
                      sx={{ display: 'flex', height: '100%' }}
                    >
                      <Box
                        component="img"
                        src={weaponAsset(weaponKey, ascension >= 2)}
                        sx={{ width: 84, height: 'auto', flexShrink: 0 }}
                        className={` grad-${weaponStat.rarity}star`}
                      />
                      <Box sx={{ flexGrow: 1, minWidth: 0, p: 1 }}>
                        <Typography
                          variant="subtitle2"
                          sx={{ overflowWrap: 'anywhere' }}
                        >
                          <WeaponName weaponKey={weaponKey} />
                        </Typography>
                        <Typography
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                          }}
                        >
                          <ImgIcon
                            size={1.5}
                            src={imgAssets.weaponTypes?.[weaponStat.weaponType]}
                          />
                          <StarsDisplay stars={weaponStat.rarity} colored />
                        </Typography>
                      </Box>
                    </CardActionArea>
                  </CardThemed>
                </Grid>
              )
            })}
          </Grid>
        </CardContent>
      </CardThemed>
    </ModalWrapper>
  )
}
