import { useDataEntryBase } from '@genshin-optimizer/common/database-ui'
import { CardThemed, ImgIcon } from '@genshin-optimizer/common/ui'
import { SECOND_MS } from '@genshin-optimizer/common/util'
import { imgAssets } from '@genshin-optimizer/gi/assets'
import { RESIN_RECH_MS } from '@genshin-optimizer/gi/consts'
import { RESIN_MAX, timeZones } from '@genshin-optimizer/gi/db'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import AccessTimeFilledIcon from '@mui/icons-material/AccessTimeFilled'
import {
  Box,
  CardActionArea,
  CardContent,
  CardHeader,
  Divider,
  Typography,
} from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'

export default function ResinCard() {
  const { t } = useTranslation('page_tools')
  const database = useDatabase()
  const { timeZoneKey, resin, resinDate } = useDataEntryBase(
    database.displayTool
  )

  const [time, setTime] = useState(
    new Date(Date.now() + timeZones[timeZoneKey])
  )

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

  // biome-ignore lint/correctness/useExhaustiveDependencies: Don't need all the deps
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
  }, [database])

  return (
    <CardThemed className="home-section">
      <CardHeader
        title={
          <Typography
            variant="h6"
            component="h2"
            sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 1 }}
          >
            {t(`timezone.${timeZoneKey}`)}
            <Box component="span" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {time.toLocaleTimeString([], { timeZone: 'UTC' })}
            </Box>
          </Typography>
        }
        avatar={<AccessTimeFilledIcon />}
      />
      <Divider />
      <CardContent>
        <CardThemed className="home-surface">
          <CardActionArea
            sx={{
              p: 1.25,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 1,
            }}
            component={RouterLink}
            nativeButton={false}
            to="/tools"
          >
            <Typography
              component="span"
              variant="body2"
              sx={{
                display: 'flex',
                gap: 0.75,
                alignItems: 'center',
                color: 'var(--home-muted)',
              }}
            >
              <ImgIcon src={imgAssets.resin.fragile} />
              {t('resinCounter')}
            </Typography>
            <Typography
              component="span"
              sx={{
                color: 'var(--home-text)',
                fontSize: 'clamp(1.4rem, 2.4vw, 2rem)',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {resin}/{RESIN_MAX}
            </Typography>
          </CardActionArea>
        </CardThemed>
      </CardContent>
    </CardThemed>
  )
}
