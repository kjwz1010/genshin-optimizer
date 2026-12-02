import { CardThemed, ImgIcon } from '@genshin-optimizer/common/ui'
import { timeString } from '@genshin-optimizer/common/util'
import { imgAssets } from '@genshin-optimizer/gi/assets'
import { RESIN_RECH_MS } from '@genshin-optimizer/gi/consts'
import { RESIN_MAX } from '@genshin-optimizer/gi/db'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import {
  Box,
  Button,
  CardContent,
  Divider,
  InputBase,
  Typography,
} from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

const RESIN_COUNTER_VALUES = [0, -1, -10, -20, -30, -40, -60, 1, 60, RESIN_MAX]

export default function ResinCounter() {
  const { t, i18n } = useTranslation('page_tools')
  const database = useDatabase()
  const [{ resin, resinDate }, setState] = useState(() =>
    database.displayTool.get()
  )
  useEffect(
    () => database.displayTool.follow((_r, s) => setState(s)),
    [database]
  )
  const resinIncrement = useRef(undefined as undefined | NodeJS.Timeout)

  const setResin = (newResin: number) => {
    if (newResin >= RESIN_MAX) {
      resinIncrement.current && clearTimeout(resinIncrement.current)
      resinIncrement.current = undefined
    } else
      resinIncrement.current = setTimeout(
        () => console.log('set resin', newResin + 1),
        RESIN_RECH_MS
      )
    database.displayTool.set({
      resin: newResin,
      resinDate: Date.now(),
    })
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: Don't need all deps
  useEffect(() => {
    if (resin < RESIN_MAX) {
      const now = Date.now()
      const resinToMax = RESIN_MAX - resin
      const resinSinceLastDate = Math.min(
        Math.floor((now - resinDate) / RESIN_RECH_MS),
        resinToMax
      )
      const catchUpResin = resin + resinSinceLastDate
      const newDate = resinDate + resinSinceLastDate * RESIN_RECH_MS
      database.displayTool.set({ resin: catchUpResin, resinDate: newDate })
      if (catchUpResin < RESIN_MAX)
        resinIncrement.current = setTimeout(
          () => setResin(catchUpResin + 1),
          now - newDate
        )
    }
    return () => resinIncrement.current && clearTimeout(resinIncrement.current)
  }, [])

  const nextResinDateNum =
    resin >= RESIN_MAX ? resinDate : resinDate + RESIN_RECH_MS

  const resinFullDateNum =
    resin >= RESIN_MAX
      ? resinDate
      : resinDate + (RESIN_MAX - resin) * RESIN_RECH_MS
  const resinFullDate = new Date(resinFullDateNum)

  const nextDeltaString = timeString(Math.abs(nextResinDateNum - Date.now()), {
    hours: t('hours'),
    minutes: t('minutes'),
  })
  const dateLocale =
    i18n.language === 'chs'
      ? 'zh-CN'
      : i18n.language === 'cht'
        ? 'zh-TW'
        : undefined

  const handleResinChange = (val: string) => {
    const MAX_ORIGINAL_RESIN = 2000
    const newResin = Number.parseInt(val)
    if (newResin >= 0 && newResin <= MAX_ORIGINAL_RESIN) {
      setResin(newResin)
    }
  }

  return (
    <CardThemed className="tools-card">
      <Box className="tools-heading">
        <ImgIcon src={imgAssets.resin.fragile} size={2} />
        <Typography component="h2" variant="h6">
          {t('resinCounter')}
        </Typography>
      </Box>
      <Divider />
      <CardContent sx={{ display: 'grid', gap: 1.25 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            columnGap: 2,
            rowGap: 0.75,
          }}
        >
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'baseline',
              gap: 0.5,
              fontSize: 'clamp(1.75rem, 3vw, 2.5rem)',
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <InputBase
              className="tools-surface"
              type="number"
              sx={{
                width: '3.1em',
                px: 0.5,
                font: 'inherit',
                border: '1px solid',
                borderRadius: 1,
                '&.Mui-focused': { borderColor: 'var(--tools-accent)' },
                '& input': { py: 0, MozAppearance: 'textfield' },
                '& input::-webkit-inner-spin-button, & input::-webkit-outer-spin-button':
                  { WebkitAppearance: 'none', m: 0 },
              }}
              value={resin}
              inputProps={{
                min: 0,
                max: 999,
                'aria-label': t('resinCounter'),
                sx: { textAlign: 'right' },
              }}
              onChange={(e) => handleResinChange(e.target.value)}
            />
            <Box component="span" sx={{ color: 'var(--tools-muted)' }}>
              /{RESIN_MAX}
            </Box>
          </Box>
          <Typography
            variant="body2"
            sx={{ flex: '1 1 15rem', color: 'var(--tools-muted)' }}
          >
            {resin < RESIN_MAX
              ? t('resinNext', {
                  time: nextDeltaString,
                  full: `${resinFullDate.toLocaleTimeString(dateLocale)} ${resinFullDate.toLocaleDateString(dateLocale)}`,
                })
              : t('resinFull', {
                  time: nextDeltaString,
                  since: `${resinFullDate.toLocaleTimeString(dateLocale)} ${resinFullDate.toLocaleDateString(dateLocale)}`,
                })}
          </Typography>
        </Box>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'repeat(5, minmax(0, 1fr))',
              sm: 'repeat(10, minmax(0, 1fr))',
            },
            gap: 0.5,
            '& .MuiButton-root': {
              minWidth: 0,
              px: 0.25,
              fontVariantNumeric: 'tabular-nums',
            },
          }}
        >
          {RESIN_COUNTER_VALUES.map((change) => {
            const setAbsolute = change === 0 || change === RESIN_MAX
            const nextResin = setAbsolute ? change : resin + change
            const disabled =
              change === 0
                ? resin === 0
                : change > 0
                  ? resin >= RESIN_MAX
                  : nextResin < 0
            const label =
              change === RESIN_MAX
                ? t('resinMax', { value: change })
                : change > 0
                  ? `+${change}`
                  : change

            return (
              <Button
                key={change}
                className="tools-secondary-action"
                variant="outlined"
                size="small"
                onClick={() => setResin(nextResin)}
                disabled={disabled}
              >
                {label}
              </Button>
            )
          })}
        </Box>
        <Typography variant="caption" color="var(--tools-muted)">
          {t('resinNote')}
        </Typography>
      </CardContent>
    </CardThemed>
  )
}
