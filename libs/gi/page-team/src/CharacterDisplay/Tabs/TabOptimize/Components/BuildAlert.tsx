import { timeStringMs } from '@genshin-optimizer/common/util'
import { Alert, Grid, LinearProgress, styled, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

export const warningBuildNumber = 10000000
export type BuildStatus = {
  type: 'active' | 'inactive'
  tested: number // tested, including `failed`
  failed: number // tested but fail the filter criteria, e.g., not enough EM
  skipped: number
  total: number
  testedPerSecond: number // number of configs tested in the last second (none are skipped)
  skippedPerSecond: number // number of configs skipped in the last second (none are tested)
  startTime?: number
  finishTime?: number
}

const BorderLinearProgress = styled(LinearProgress)(() => ({
  height: 10,
  borderRadius: 5,
}))
export default function BuildAlert({
  status: {
    type,
    tested,
    failed: _,
    skipped,
    total,
    testedPerSecond,
    skippedPerSecond,
    startTime,
    finishTime,
  },
  characterName,
}: {
  status: BuildStatus
  characterName: ReactNode
}) {
  const { t } = useTranslation('page_team')
  const hasTotal = Number.isFinite(total)

  const generatingBuilds = type !== 'inactive'
  const unskipped = total - skipped

  const skippedText = !!skipped && (
    <span> {t('buildAlert.skipped', { num: skipped })}</span>
  )

  const durationString = timeStringMs(
    Math.round((finishTime ?? performance.now()) - (startTime ?? Number.NaN))
  )

  const avgTestedPerSecond =
    (tested / ((finishTime ?? 1) - (startTime ?? 0))) * 1000
  const avgSkippedPerSecond =
    (skipped / ((finishTime ?? 1) - (startTime ?? 0))) * 1000
  const avgTestedPerSecondString = Number.parseFloat(
    avgTestedPerSecond.toFixed(1)
  ).toLocaleString()
  const avgSkippedPerSecondString = Number.parseFloat(
    avgSkippedPerSecond.toFixed(1)
  ).toLocaleString()
  const testedPerSecondString = Number.parseFloat(
    testedPerSecond.toFixed(1)
  ).toLocaleString()
  const skippedPerSecondString = Number.parseFloat(
    skippedPerSecond.toFixed(1)
  ).toLocaleString()

  const color = 'success' as 'success' | 'warning' | 'error'
  let title = '' as ReactNode
  let subtitle = '' as ReactNode
  let progress = undefined as undefined | number

  if (generatingBuilds) {
    progress = ((tested + skipped) / total) * 100
    title = (
      <Typography>
        {t('buildAlert.generating', {
          tested: tested.toLocaleString(),
          unskipped: hasTotal ? `/${unskipped.toLocaleString()}` : '',
        })}{' '}
        <b>{characterName}</b>
        {skippedText}
      </Typography>
    )
    subtitle = (
      <Typography>
        {t('buildAlert.elapsed', {
          duration: durationString,
          testedPerSecond: testedPerSecondString,
          skippedPerSecond: skippedPerSecondString,
        })}
      </Typography>
    )
  } else if (tested + skipped) {
    progress = 100
    title = (
      <Typography>
        {t('buildAlert.generated', { tested: tested.toLocaleString() })}{' '}
        <b>{characterName}</b>
        {skippedText}
      </Typography>
    )
    subtitle = (
      <Typography>
        {t('buildAlert.average', {
          duration: durationString,
          testedPerSecond: avgTestedPerSecondString,
          skippedPerSecond: avgSkippedPerSecondString,
        })}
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
