import {
  BootstrapTooltip,
  CardThemed,
  SolidToggleButtonGroup,
  SqBadge,
} from '@genshin-optimizer/common/ui'
import {
  bulkCatTotal,
  catTotal,
  handleMultiSelect,
} from '@genshin-optimizer/common/util'
import {
  allLocationCharacterKeys,
  allRarityKeys,
  allWeaponTypeKeys,
} from '@genshin-optimizer/gi/consts'
import type { ICachedWeapon } from '@genshin-optimizer/gi/db'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import { getWeaponStat } from '@genshin-optimizer/gi/stats'
import {
  LocationFilterMultiAutocomplete,
  WeaponRarityToggle,
  WeaponToggle,
} from '@genshin-optimizer/gi/ui'
import { getWeaponLocations } from '@genshin-optimizer/gi/util'
import BusinessCenterIcon from '@mui/icons-material/BusinessCenter'
import DeleteForeverIcon from '@mui/icons-material/DeleteForever'
import LockIcon from '@mui/icons-material/Lock'
import LockOpenIcon from '@mui/icons-material/LockOpen'
import PersonSearchIcon from '@mui/icons-material/PersonSearch'
import ReplayIcon from '@mui/icons-material/Replay'
import {
  Box,
  Button,
  CardContent,
  Chip,
  Grid,
  Stack,
  ToggleButton,
  Typography,
} from '@mui/material'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'

const lockedValues = ['locked', 'unlocked'] as const

const lockedHandler = handleMultiSelect([...lockedValues])
const locationModeHandler = handleMultiSelect(['inventory', 'equipped'])

function WeaponFilter({
  numShowing,
  total,
  weaponIds,
}: {
  numShowing: number
  total: number
  weaponIds: string[]
}) {
  const { t } = useTranslation(['page_weapon', 'ui'])
  const database = useDatabase()
  const [state, setState] = useState(database.displayWeapon.get())

  useEffect(() => {
    database.displayWeapon.follow((_r, dbMeta) => setState(dbMeta))
  }, [database])

  const { weaponType, rarity, locked, showEquipped, showInventory, locations } =
    state
  const locationModes = [
    ...(showInventory ? ['inventory'] : []),
    ...(showEquipped ? ['equipped'] : []),
  ]
  const toggleLocationMode = (mode: 'inventory' | 'equipped') => {
    const next = locationModeHandler(locationModes, mode)
    database.displayWeapon.set({
      showInventory: next.includes('inventory'),
      showEquipped: next.includes('equipped'),
    })
  }

  const weaponTotals = useMemo(
    () =>
      catTotal(allWeaponTypeKeys, (ct) =>
        database.weapons.entries.forEach(([id, weapon]) => {
          const wtk = getWeaponStat(weapon.key).weaponType
          ct[wtk].total++
          if (weaponIds.includes(id)) ct[wtk].current++
        })
      ),
    [database, weaponIds]
  )

  const weaponRarityTotals = useMemo(
    () =>
      catTotal(allRarityKeys, (ct) =>
        database.weapons.entries.forEach(([id, weapon]) => {
          const wr = getWeaponStat(weapon.key).rarity
          ct[wr].total++
          if (weaponIds.includes(id)) ct[wr].current++
        })
      ),
    [database, weaponIds]
  )

  const { lockedTotal, equippedTotal, locationTotal } = useMemo(() => {
    const catKeys = {
      lockedTotal: ['locked', 'unlocked'],
      equippedTotal: ['equipped', 'unequipped'],
      locationTotal: allLocationCharacterKeys,
    } as const
    return bulkCatTotal(catKeys, (ctMap) =>
      database.weapons.entries.forEach(([id, weapon]) => {
        const equippedLocations = getWeaponLocations(weapon)
        const lock = weapon.lock ? 'locked' : 'unlocked'
        const equipped = equippedLocations.length ? 'equipped' : 'unequipped'
        ctMap['lockedTotal'][lock].total++
        ctMap['equippedTotal'][equipped].total++
        for (const owner of equippedLocations)
          ctMap['locationTotal'][owner].total++
        if (weaponIds.includes(id)) {
          ctMap['lockedTotal'][lock].current++
          ctMap['equippedTotal'][equipped].current++
          for (const owner of equippedLocations)
            ctMap['locationTotal'][owner].current++
        }
      })
    )
  }, [database, weaponIds])

  return (
    <CardThemed className="weapon-page-panel">
      <CardContent
        sx={{
          p: { xs: 1.25, sm: 1.75 },
          '&:last-child': { pb: { xs: 1.25, sm: 1.75 } },
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1,
            mb: 1.25,
            pb: 1,
            borderBottom: '1px solid var(--weapon-page-border)',
          }}
        >
          <Typography variant="h6" component="h2">
            {t('weaponFilterTitle')}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: 'var(--weapon-page-muted)',
              fontVariantNumeric: 'tabular-nums',
              '& strong': { color: 'var(--weapon-page-text)' },
            }}
          >
            <strong>{numShowing}</strong> / {total}
          </Typography>
          <Button
            size="small"
            variant="outlined"
            sx={{ ml: 'auto', borderColor: 'var(--weapon-page-border)' }}
            onClick={() => database.displayWeapon.set({ action: 'reset' })}
            startIcon={<ReplayIcon />}
          >
            {t('ui:reset')}
          </Button>
        </Box>

        <Grid
          container
          spacing={{ xs: 1.5, md: 2 }}
          sx={{
            '& .MuiTypography-overline': {
              color: 'var(--weapon-page-muted)',
              fontWeight: 600,
              lineHeight: 1.5,
            },
            '& .MuiToggleButtonGroup-grouped.MuiToggleButton-root': {
              minHeight: 38,
              minWidth: 0,
              px: { xs: 0.5, sm: 1 },
              gap: 0.5,
              flexWrap: 'wrap',
              color: 'var(--weapon-page-muted)',
              bgcolor: 'var(--weapon-page-field)',
              borderColor: 'var(--weapon-page-border)',
              '&:hover:not(.Mui-disabled)': { bgcolor: '#26364D' },
              '&.Mui-selected:not(.Mui-disabled)': {
                bgcolor: 'var(--weapon-page-field)',
                color: 'var(--weapon-page-muted)',
              },
              '& .MuiChip-root': { bgcolor: '#324058', height: 22 },
            },
            '& .MuiToggleButtonGroup-root:has(.MuiToggleButton-root:not(.Mui-selected)) .MuiToggleButton-root.Mui-selected:not(.Mui-disabled)':
              {
                bgcolor: '#2B405E',
                color: 'var(--weapon-page-accent)',
                boxShadow: 'inset 0 -2px 0 var(--weapon-page-accent)',
              },
          }}
        >
          <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
            <Stack spacing={1}>
              <Typography variant="overline" component="h3">
                {t('subheadings.general')}
              </Typography>
              <WeaponToggle
                fullWidth
                onChange={(weaponType) =>
                  database.displayWeapon.set({ weaponType })
                }
                value={weaponType}
                totals={weaponTotals}
                size="small"
              />
              <WeaponRarityToggle
                fullWidth
                onChange={(rarity) => database.displayWeapon.set({ rarity })}
                value={rarity}
                totals={weaponRarityTotals}
                size="small"
              />
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
            <Stack spacing={1}>
              <Typography variant="overline" component="h3">
                {t('subheadings.inventory')}
              </Typography>
              <SolidToggleButtonGroup fullWidth value={locked} size="small">
                {lockedValues.map((v, i) => (
                  <ToggleButton
                    key={v}
                    value={v}
                    onClick={() =>
                      database.displayWeapon.set({
                        locked: lockedHandler(locked, v),
                      })
                    }
                  >
                    {i ? <LockOpenIcon /> : <LockIcon />}
                    {t(`ui:${v}`)}
                    <Chip label={lockedTotal[v]} size="small" />
                  </ToggleButton>
                ))}
              </SolidToggleButtonGroup>
              <SolidToggleButtonGroup
                fullWidth
                size="small"
                value={locationModes}
              >
                <ToggleButton
                  value="inventory"
                  onClick={() => toggleLocationMode('inventory')}
                >
                  <BusinessCenterIcon />
                  {t('weaponInInv')}
                  <Chip label={equippedTotal['unequipped']} size="small" />
                </ToggleButton>
                <ToggleButton
                  value="equipped"
                  onClick={() => toggleLocationMode('equipped')}
                >
                  <PersonSearchIcon />
                  {t('equippedWeapon')}
                  <Chip label={equippedTotal['equipped']} size="small" />
                </ToggleButton>
              </SolidToggleButtonGroup>
              <Suspense fallback={null}>
                <BootstrapTooltip
                  title={showEquipped ? t('locationsTooltip') : ''}
                  placement="top"
                >
                  <span>
                    <LocationFilterMultiAutocomplete
                      totals={locationTotal}
                      locations={showEquipped ? [] : locations}
                      setLocations={(locations) =>
                        database.displayWeapon.set({ locations })
                      }
                      disabled={showEquipped}
                    />
                  </span>
                </BootstrapTooltip>
              </Suspense>
            </Stack>
          </Grid>
        </Grid>
      </CardContent>
    </CardThemed>
  )
}

function WeaponRedButtons({ weaponIds }: { weaponIds: string[] }) {
  const { t } = useTranslation(['page_weapon', 'ui'])
  const database = useDatabase()
  const { numDelete, numUnlock, numLock } = useMemo(() => {
    const weapons = weaponIds.map((id) =>
      database.weapons.get(id)
    ) as ICachedWeapon[]
    const numUnlock = weapons.reduce(
      (w, weapon) => w + (weapon.lock ? 0 : 1),
      0
    )
    const numLock = weapons.length - numUnlock
    const numDelete = weapons.reduce(
      (w, weapon) => w + (weapon.lock || weapon.location ? 0 : 1),
      0
    )
    return { numDelete, numUnlock, numLock }
  }, [weaponIds, database])

  const deleteWeapons = () =>
    window.confirm(t('confirm.delete', { num: numDelete })) &&
    weaponIds.map((id) => {
      const weapon = database.weapons.get(id)
      if (!weapon?.lock && !weapon?.location) database.weapons.remove(id)
    })

  const lockWeapons = () =>
    window.confirm(t('confirm.lock', { num: numUnlock })) &&
    weaponIds.map((id) => database.weapons.set(id, { lock: true }))

  const unlockWeapons = () =>
    window.confirm(t('confirm.unlock', { num: numLock })) &&
    weaponIds.map((id) => database.weapons.set(id, { lock: false }))

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 0.75,
        pt: 1,
        borderTop: '1px solid var(--weapon-page-border)',
        '& .MuiButton-root': {
          bgcolor: 'var(--weapon-page-field)',
          '&:hover:not(.Mui-disabled)': { bgcolor: '#26364D' },
        },
        '& .MuiButton-colorError:not(.Mui-disabled)': {
          color: 'var(--weapon-page-error)',
          bgcolor: '#33232C',
        },
        '& .weapon-action-count': {
          ml: 0.75,
          bgcolor: 'var(--weapon-page-border)',
          color: 'inherit',
        },
        '& .MuiButton-colorError .weapon-action-count': {
          bgcolor: '#563740',
        },
      }}
    >
      <Button
        size="small"
        color="error"
        disabled={!numDelete}
        onClick={deleteWeapons}
        startIcon={<DeleteForeverIcon />}
      >
        <Trans t={t} i18nKey="button.deleteWeapons">
          Delete Weapons
        </Trans>
        <SqBadge className="weapon-action-count">{numDelete}</SqBadge>
      </Button>
      <Button
        size="small"
        color="inherit"
        disabled={!numLock}
        onClick={unlockWeapons}
        startIcon={<LockOpenIcon />}
      >
        <Trans t={t} i18nKey="button.unlockWeapons">
          Unlock Weapons
        </Trans>
        <SqBadge className="weapon-action-count">{numLock}</SqBadge>
      </Button>
      <Button
        size="small"
        color="inherit"
        disabled={!numUnlock}
        onClick={lockWeapons}
        startIcon={<LockIcon />}
      >
        <Trans t={t} i18nKey="button.lockWeapons">
          Lock Weapons
        </Trans>
        <SqBadge className="weapon-action-count">{numUnlock}</SqBadge>
      </Button>
      <Box sx={{ flexGrow: 1 }} />
      <Typography variant="caption" color="var(--weapon-page-muted)">
        <Trans t={t} i18nKey="buttonHint">
          Batch actions apply to <b>filtered weapons</b>
        </Trans>
      </Typography>
    </Box>
  )
}

export default WeaponFilter
export { WeaponRedButtons }
