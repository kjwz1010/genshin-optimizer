import { CardThemed, SqBadge } from '@genshin-optimizer/common/ui'
import type { ICachedArtifact } from '@genshin-optimizer/gi/db'
import { useDatabase, useDisplayArtifact } from '@genshin-optimizer/gi/db-ui'
import type { FilterOption } from '@genshin-optimizer/gi/schema'
import { ArtifactFilterDisplay } from '@genshin-optimizer/gi/ui'
import DeleteForeverIcon from '@mui/icons-material/DeleteForever'
import LockIcon from '@mui/icons-material/Lock'
import LockOpenIcon from '@mui/icons-material/LockOpen'
import PersonOffIcon from '@mui/icons-material/PersonOff'
import ReplayIcon from '@mui/icons-material/Replay'
import { Box, Button, CardContent, Skeleton, Typography } from '@mui/material'
import { Suspense, useCallback, useMemo } from 'react'
import { Trans, useTranslation } from 'react-i18next'

export default function ArtifactFilter({
  numShowing,
  total,
  artifactIds,
}: {
  numShowing: number
  total: number
  artifactIds: string[]
}) {
  const { t } = useTranslation(['artifact', 'ui'])
  const database = useDatabase()
  const { filterOption } = useDisplayArtifact()
  const filterOptionDispatch = useCallback(
    (option: Partial<FilterOption>) =>
      database.displayArtifact.set({
        filterOption: { ...filterOption, ...option },
      }),
    [database, filterOption]
  )

  return (
    <Suspense
      fallback={<Skeleton variant="rectangular" width="100%" height={300} />}
    >
      <CardThemed className="artifact-page-panel">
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
              borderBottom: '1px solid var(--artifact-page-border)',
            }}
          >
            <Typography variant="h6" component="h2">
              {t('artifactFilter')}
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: 'var(--artifact-page-muted)',
                fontVariantNumeric: 'tabular-nums',
                '& strong': { color: 'var(--artifact-page-text)' },
              }}
            >
              <strong>{numShowing}</strong> / {total}
            </Typography>
            <Box sx={{ ml: 'auto' }}>
              <Button
                size="small"
                variant="outlined"
                sx={{ borderColor: 'var(--artifact-page-border)' }}
                onClick={() =>
                  database.displayArtifact.set({ action: 'reset' })
                }
                startIcon={<ReplayIcon />}
              >
                <Trans t={t} i18nKey="ui:reset" />
              </Button>
            </Box>
          </Box>
          <Suspense
            fallback={
              <Skeleton variant="rectangular" width="100%" height={400} />
            }
          >
            <Box
              sx={{
                '--artifact-range-surface': 'var(--artifact-page-field)',
                '--artifact-range-caption': 'var(--artifact-page-muted)',
                '& .MuiTypography-overline': {
                  color: 'var(--artifact-page-muted)',
                  fontWeight: 600,
                  lineHeight: 1.5,
                },
                '& .MuiToggleButtonGroup-root': { display: 'flex' },
                '& .MuiToggleButtonGroup-grouped.MuiToggleButton-root': {
                  minHeight: 38,
                  px: { xs: 0.5, sm: 1 },
                  gap: 0.5,
                  color: 'var(--artifact-page-muted)',
                  bgcolor: 'var(--artifact-page-field)',
                  borderColor: 'var(--artifact-page-border)',
                  '&:hover:not(.Mui-disabled)': { bgcolor: '#26364D' },
                  '&.Mui-selected:not(.Mui-disabled)': {
                    bgcolor: 'var(--artifact-page-field)',
                    color: 'var(--artifact-page-muted)',
                  },
                  '& .MuiChip-root': { bgcolor: '#324058', height: 22 },
                },
                '& .MuiToggleButtonGroup-root:has(.MuiToggleButton-root:not(.Mui-selected)) .MuiToggleButton-root.Mui-selected:not(.Mui-disabled)':
                  {
                    bgcolor: '#2B405E',
                    color: 'var(--artifact-page-accent)',
                    boxShadow: 'inset 0 -2px 0 var(--artifact-page-accent)',
                  },
                '& .MuiToggleButtonGroup-root:not(.MuiToggleButtonGroup-fullWidth)':
                  {
                    display: 'grid',
                    gridTemplateColumns: {
                      xs: 'repeat(2, minmax(0, 1fr))',
                      sm: 'repeat(3, minmax(0, 1fr))',
                      lg: 'repeat(6, minmax(0, 1fr))',
                    },
                    flexBasis: '100%',
                    gap: 0.5,
                    '&:last-child': {
                      gridTemplateColumns: {
                        xs: 'repeat(2, minmax(0, 1fr))',
                        sm: 'repeat(4, minmax(0, 1fr))',
                      },
                    },
                    '& .MuiToggleButtonGroup-grouped': {
                      m: 0,
                      border: '1px solid var(--artifact-page-border)',
                      borderRadius: 1,
                    },
                  },
                '& .MuiOutlinedInput-root': {
                  bgcolor: 'var(--artifact-page-field)',
                },
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: 'var(--artifact-page-border)',
                },
                '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline':
                  { borderColor: 'var(--artifact-page-accent)' },
                '& .MuiCard-root': {
                  bgcolor: 'var(--artifact-page-field)',
                  borderColor: 'var(--artifact-page-border)',
                },
                '& .MuiInputBase-root:not(.MuiOutlinedInput-root)': {
                  bgcolor: 'var(--artifact-page-panel)',
                  borderRadius: 1,
                  color: 'var(--artifact-page-text)',
                  fontVariantNumeric: 'tabular-nums',
                  '&.Mui-focused': {
                    outline: '1px solid var(--artifact-page-accent)',
                  },
                },
                '& .MuiSlider-root': { color: 'var(--artifact-page-accent)' },
              }}
            >
              <ArtifactFilterDisplay
                filterOption={filterOption}
                filterOptionDispatch={filterOptionDispatch}
                filteredIds={artifactIds}
              />
            </Box>
          </Suspense>
        </CardContent>
      </CardThemed>
    </Suspense>
  )
}

export function ArtifactRedButtons({ artifactIds }: { artifactIds: string[] }) {
  const { t } = useTranslation(['artifact', 'ui'])
  const database = useDatabase()
  const { numDelete, numUnequip, numUnlock, numLock } = useMemo(() => {
    const artifacts = artifactIds.map((id) =>
      database.arts.get(id)
    ) as ICachedArtifact[]
    const numUnlock = artifacts.reduce((a, art) => a + (art.lock ? 0 : 1), 0)
    const numLock = artifacts.length - numUnlock
    const numDelete = numUnlock
    const numUnequip = artifacts.reduce(
      (a, art) => a + (art.location ? 1 : 0),
      0
    )
    return { numDelete, numUnequip, numUnlock, numLock }
  }, [artifactIds, database])

  const unequipArtifacts = () =>
    window.confirm(t('confirm.unequip', { num: numUnequip })) &&
    artifactIds.map((id) => database.arts.set(id, { location: '' }))

  const deleteArtifacts = () =>
    window.confirm(t('confirm.delete', { num: numDelete })) &&
    artifactIds.map(
      (id) => !database.arts.get(id)?.lock && database.arts.remove(id)
    )

  const lockArtifacts = () =>
    window.confirm(t('confirm.lock', { num: numUnlock })) &&
    artifactIds.map((id) => database.arts.set(id, { lock: true }))

  const unlockArtifacts = () =>
    window.confirm(t('confirm.unlock', { num: numLock })) &&
    artifactIds.map((id) => database.arts.set(id, { lock: false }))

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 0.75,
        pt: 1,
        borderTop: '1px solid var(--artifact-page-border)',
        '& .MuiButton-root': {
          bgcolor: 'var(--artifact-page-field)',
          '&:hover:not(.Mui-disabled)': { bgcolor: '#26364D' },
        },
        '& .MuiButton-colorError:not(.Mui-disabled)': {
          color: 'var(--artifact-page-error)',
          bgcolor: '#33232C',
        },
        '& .artifact-action-count': {
          ml: 0.75,
          bgcolor: 'var(--artifact-page-border)',
          color: 'inherit',
        },
        '& .MuiButton-colorError .artifact-action-count': {
          bgcolor: '#563740',
        },
      }}
    >
      <Button
        size="small"
        color="inherit"
        disabled={!numUnequip}
        onClick={unequipArtifacts}
        startIcon={<PersonOffIcon />}
      >
        <Trans t={t} i18nKey="button.unequipArtifacts">
          Unequip Artifacts
        </Trans>
        <SqBadge className="artifact-action-count">{numUnequip}</SqBadge>
      </Button>
      <Button
        size="small"
        color="error"
        disabled={!numDelete}
        onClick={deleteArtifacts}
        startIcon={<DeleteForeverIcon />}
      >
        <Trans t={t} i18nKey="button.deleteArtifacts">
          Delete Artifacts
        </Trans>
        <SqBadge className="artifact-action-count">{numDelete}</SqBadge>
      </Button>
      <Button
        size="small"
        color="inherit"
        disabled={!numLock}
        onClick={unlockArtifacts}
        startIcon={<LockOpenIcon />}
      >
        <Trans t={t} i18nKey="button.unlockrtifacts">
          Unlock Artifacts
        </Trans>
        <SqBadge className="artifact-action-count">{numLock}</SqBadge>
      </Button>
      <Button
        size="small"
        color="inherit"
        disabled={!numUnlock}
        onClick={lockArtifacts}
        startIcon={<LockIcon />}
      >
        <Trans t={t} i18nKey="button.lockArtifacts">
          Lock Artifacts
        </Trans>
        <SqBadge className="artifact-action-count">{numUnlock}</SqBadge>
      </Button>
      <Box sx={{ flexGrow: 1 }} />
      <Typography variant="caption" color="var(--artifact-page-muted)">
        <Trans t={t} i18nKey="buttonHint">
          Batch actions apply to
          <b>currently filtered artifacts</b>
        </Trans>
      </Typography>
    </Box>
  )
}
