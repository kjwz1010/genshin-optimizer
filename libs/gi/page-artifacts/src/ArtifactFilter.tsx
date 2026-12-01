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
import {
  Box,
  Button,
  CardContent,
  Grid,
  Skeleton,
  Typography,
} from '@mui/material'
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
      <CardThemed>
        <CardContent>
          <Grid container>
            <Grid>
              <Typography variant="h6">
                <Trans t={t} i18nKey="artifactFilter">
                  Artifact Filter
                </Trans>
              </Typography>
            </Grid>
            <Grid
              sx={{
                flexGrow: 1,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Typography>
                <strong>{numShowing}</strong> / {total}
              </Typography>
            </Grid>
            <Grid>
              <Button
                size="small"
                color="error"
                onClick={() =>
                  database.displayArtifact.set({ action: 'reset' })
                }
                startIcon={<ReplayIcon />}
              >
                <Trans t={t} i18nKey="ui:reset" />
              </Button>
            </Grid>
          </Grid>
          <Suspense
            fallback={
              <Skeleton variant="rectangular" width="100%" height={400} />
            }
          >
            <ArtifactFilterDisplay
              filterOption={filterOption}
              filterOptionDispatch={filterOptionDispatch}
              filteredIds={artifactIds}
            />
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
        gap: 1,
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
        <SqBadge sx={{ ml: 1 }}>{numUnequip}</SqBadge>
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
        <SqBadge sx={{ ml: 1 }}>{numDelete}</SqBadge>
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
        <SqBadge sx={{ ml: 1 }}>{numLock}</SqBadge>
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
        <SqBadge sx={{ ml: 1 }}>{numUnlock}</SqBadge>
      </Button>
      <Box sx={{ flexGrow: 1 }} />
      <Typography variant="caption" color="textSecondary">
        <Trans t={t} i18nKey="buttonHint">
          Note: the red buttons above only apply to
          <b>currently filtered artifacts</b>
        </Trans>
      </Typography>
    </Box>
  )
}
