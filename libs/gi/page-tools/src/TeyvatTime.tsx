import { CardThemed, DropdownButton } from '@genshin-optimizer/common/ui'
import {
  DAY_MS,
  MINUTE_MS,
  SECOND_MS,
  timeString,
} from '@genshin-optimizer/common/util'
import type { TimeZoneKey } from '@genshin-optimizer/gi/db'
import { timeZones } from '@genshin-optimizer/gi/db'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import AccessTimeFilledIcon from '@mui/icons-material/AccessTimeFilled'
import { Box, CardContent, Divider, MenuItem, Typography } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

export function initToolsDisplayTimezone() {
  return { timeZoneKey: Object.keys(timeZones)[0] as TimeZoneKey }
}
export default function TeyvatTime() {
  const { t, i18n } = useTranslation('page_tools')
  const database = useDatabase()
  const [{ timeZoneKey }, setState] = useState(() => database.displayTool.get())
  useEffect(
    () => database.displayTool.follow((_r, s) => setState(s)),
    [database]
  )
  const setTimeZoneKey = useCallback(
    (timeZoneKey: TimeZoneKey) => database.displayTool.set({ timeZoneKey }),
    [database]
  )

  const [time, setTime] = useState(
    new Date(Date.now() + timeZones[timeZoneKey])
  )
  //set a timer. timer resets when timezone is changed.
  useEffect(() => {
    const setSecondTimeout = () => {
      setTime(new Date(Date.now() + timeZones[timeZoneKey]))
      return setTimeout(
        () => {
          interval = setSecondTimeout()
        },
        SECOND_MS - (Date.now() % SECOND_MS)
      )
    }
    let interval = setSecondTimeout()
    return () => clearTimeout(interval)
  }, [timeZoneKey])

  let resetTime = new Date(time)
  if (resetTime.getUTCHours() < 4) {
    resetTime.setUTCHours(4, 0, 0, 0)
  } else {
    resetTime = new Date(resetTime.getTime() + DAY_MS)
    resetTime.setUTCHours(4, 0, 0, 0)
  }
  const remaningTimeMs = resetTime.getTime() - time.getTime()
  const remainingResetString = timeString(remaningTimeMs, {
    hours: t('hours'),
    minutes: t('minutes'),
  })
  const dateLocale =
    i18n.language === 'chs'
      ? 'zh-CN'
      : i18n.language === 'cht'
        ? 'zh-TW'
        : undefined

  return (
    <CardThemed className="tools-card">
      <Box className="tools-heading">
        <AccessTimeFilledIcon />
        <Typography component="h2" variant="h6" sx={{ flexGrow: 1 }}>
          {t('teyvatTime')}
        </Typography>
        <DropdownButton
          className="tools-secondary-action"
          title={t(`timezone.${timeZoneKey}`)}
          variant="outlined"
          size="small"
        >
          {Object.keys(timeZones).map((zoneKey) => (
            <MenuItem
              key={zoneKey}
              selected={timeZoneKey === zoneKey}
              disabled={timeZoneKey === zoneKey}
              onClick={() => setTimeZoneKey(zoneKey)}
            >
              {t(`timezone.${zoneKey}`)}
            </MenuItem>
          ))}
        </DropdownButton>
      </Box>
      <Divider />
      <CardContent sx={{ display: 'grid', gap: 1.25 }}>
        <Typography
          component="p"
          sx={{
            fontSize: 'clamp(2rem, 3.8vw, 3.25rem)',
            fontWeight: 600,
            lineHeight: 1.15,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {time.toLocaleTimeString([], { timeZone: 'UTC' })}
        </Typography>
        <Box
          component="dl"
          sx={{
            m: 0,
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) auto',
            gap: 0.75,
            fontSize: '0.875rem',
            '& dt': { color: 'var(--tools-muted)' },
            '& dd': {
              m: 0,
              textAlign: 'end',
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
            },
          }}
        >
          <dt>{t('serverDate')}</dt>
          <dd>{time.toLocaleDateString(dateLocale)}</dd>
          <dt>{t('timeUntilReset')}</dt>
          <dd>{remainingResetString}</dd>
          <dt>{t('resinUntilReset')}</dt>
          <dd>{Math.floor(remaningTimeMs / (8 * MINUTE_MS))}</dd>
        </Box>
      </CardContent>
    </CardThemed>
  )
}
