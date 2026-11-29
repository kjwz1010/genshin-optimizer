import { timeStringMs } from '@genshin-optimizer/common/util'
import type { CharacterKey, GenderKey } from '@genshin-optimizer/gi/consts'
import { Alert, Grid, LinearProgress, styled, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CharacterName } from './Trans'

export const warningBuildNumber = 10000000
export type BuildStatus = {
  type: 'active' | 'inactive'
  tested: number // tested, including `failed`
  failed: number // tested but fail the filter criteria, e.g., not enough EM
  skipped: number
  total: number
  startTime?: number
  finishTime?: number
}

export function initialBuildStatus(): BuildStatus {
  return {
    type: 'inactive',
    tested: 0,
    failed: 0,
    skipped: 0,
    total: 0,
  }
}

const Monospace = styled('strong')({
  fontFamily: 'monospace',
})

const BorderLinearProgress = styled(LinearProgress)(() => ({
  height: 10,
  borderRadius: 5,
}))
export function BuildAlert({
  status: { type, tested, failed: _, skipped, total, startTime, finishTime },
  characterKey,
  gender,
}: {
  status: BuildStatus
  characterKey: CharacterKey
  gender: GenderKey
}) {
  const { t } = useTranslation('ui')
  const hasTotal = Number.isFinite(total)

  const generatingBuilds = type !== 'inactive'
  const unskipped = total - skipped

  const testedText = hasTotal
    ? `${tested.toLocaleString()}/${unskipped.toLocaleString()}`
    : tested.toLocaleString()
  const skippedText = skipped
    ? ` ${t('buildAlert.skipped', { skipped: skipped.toLocaleString() })}`
    : ''

  const durationString = (
    <Monospace>
      {timeStringMs(
        Math.round(
          (finishTime ?? performance.now()) - (startTime ?? Number.NaN)
        )
      )}
    </Monospace>
  )

  const color = 'success' as 'success' | 'warning' | 'error'
  let title = '' as ReactNode
  let subtitle = '' as ReactNode
  let progress = undefined as undefined | number

  if (generatingBuilds) {
    progress = ((tested + skipped) / total) * 100
    title = (
      <Typography>
        {t('buildAlert.generating', { tested: testedText })}{' '}
        <strong>
          <CharacterName characterKey={characterKey} gender={gender} />
        </strong>
        {skippedText}
      </Typography>
    )
    subtitle = (
      <Typography>
        {t('buildAlert.timeElapsed')} {durationString}
      </Typography>
    )
  } else if (tested + skipped) {
    progress = 100
    title = (
      <Typography>
        {t('buildAlert.generated', { tested: testedText })}{' '}
        <strong>
          <CharacterName characterKey={characterKey} gender={gender} />
        </strong>
        {skippedText}
      </Typography>
    )
    subtitle = (
      <Typography>
        {t('buildAlert.totalDuration')} {durationString}
      </Typography>
    )
  } else {
    return null
  }

  return (
    <Alert
      severity={color}
      variant="filled"
      sx={{
        '& .MuiAlert-message': {
          flexGrow: 1,
        },
      }}
    >
      {title}
      {subtitle}
      {progress !== undefined && (
        <Grid
          container
          spacing={1}
          sx={{
            alignItems: 'center',
          }}
        >
          {hasTotal && (
            <Grid>
              <Typography>{`${progress.toFixed(1)}%`}</Typography>
            </Grid>
          )}
          <Grid
            sx={{
              flexGrow: 1,
            }}
          >
            <BorderLinearProgress
              variant={hasTotal ? 'determinate' : 'indeterminate'}
              value={progress}
              color="primary"
            />
          </Grid>
        </Grid>
      )}
    </Alert>
  )
}
