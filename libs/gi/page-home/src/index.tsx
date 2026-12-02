import { CardThemed } from '@genshin-optimizer/common/ui'
import {
  Box,
  CardContent,
  Grid,
  Link,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import ReactGA from 'react-ga4'
import { Trans, useTranslation } from 'react-i18next'
import InventoryCard from './InventoryCard'
import QuickLinksCard from './QuickLinksCard'
import ResinCard from './ResinCard'
import VidGuideCard from './VidGuideCard'

const homeStyles = {
  '--home-card': '#151E2E',
  '--home-field': '#172235',
  '--home-border': '#344259',
  '--home-text': '#E8EDF5',
  '--home-muted': '#A7B4C8',
  '--home-accent': '#7DB7FF',
  color: 'var(--home-text)',
  '& .home-section': {
    minWidth: 0,
    bgcolor: 'var(--home-card)',
    borderColor: 'var(--home-border)',
    '& > .MuiCardHeader-root': {
      px: { xs: 1.5, sm: 2 },
      py: 1.25,
      '& .MuiCardHeader-content': { minWidth: 0, overflowWrap: 'anywhere' },
      '& .MuiCardHeader-avatar': { mr: 1.25, color: 'var(--home-accent)' },
    },
    '& > .MuiDivider-root': { borderColor: 'var(--home-border)' },
    '& > .MuiCardContent-root': {
      p: { xs: 1.5, sm: 2 },
      '&:last-child': { pb: { xs: 1.5, sm: 2 } },
    },
  },
  '& .home-surface': {
    bgcolor: 'var(--home-field)',
    borderColor: 'var(--home-border)',
  },
} as const

const columnStyles = { display: 'grid', minWidth: 0, gap: 1.5 } as const

export default function PageHome() {
  const theme = useTheme()
  const lg = useMediaQuery(theme.breakpoints.up('lg'))
  ReactGA.send({ hitType: 'pageview', page: '/home' })
  if (lg)
    return (
      <Grid container spacing={1.5} sx={{ ...homeStyles, alignItems: 'start' }}>
        <Grid
          sx={columnStyles}
          size={{
            lg: 7,
            xl: 8,
          }}
        >
          <IntroCard />
          <InventoryCard />
          <VidGuideCard />
        </Grid>
        <Grid
          sx={columnStyles}
          size={{
            lg: 5,
            xl: 4,
          }}
        >
          <QuickLinksCard />
          <ResinCard />
        </Grid>
      </Grid>
    )
  return (
    <Box sx={{ ...homeStyles, ...columnStyles, my: 1 }}>
      <IntroCard />
      <InventoryCard />
      <QuickLinksCard />
      <ResinCard />
      <VidGuideCard />
    </Box>
  )
}

function IntroCard() {
  const { t } = useTranslation('page_home')
  return (
    <CardThemed className="home-section">
      <CardContent>
        <Typography variant="subtitle1">
          <Trans t={t} i18nKey="intro">
            The <strong>ultimate</strong>{' '}
            <Link
              href="https://genshin.mihoyo.com/"
              target="_blank"
              rel="noreferrer"
              sx={{ color: 'var(--home-accent)' }}
            >
              <i>Genshin Impact</i>
            </Link>{' '}
            calculator, GO will keep track of your artifact/weapon/character
            inventory, and help you create the best build based on how you play,
            with what you have.
          </Trans>
        </Typography>
      </CardContent>
    </CardThemed>
  )
}
