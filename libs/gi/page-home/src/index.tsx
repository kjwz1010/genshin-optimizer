import { CardThemed } from '@genshin-optimizer/common/ui'
import DescriptionIcon from '@mui/icons-material/Description'
import {
  Box,
  CardContent,
  CardHeader,
  Divider,
  Grid,
  Link,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import { useEffect, useState } from 'react'
import ReactGA from 'react-ga4'
import { Trans, useTranslation } from 'react-i18next'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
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

declare const __VERSION__: string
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
          <PatchNotesCard />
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
      <PatchNotesCard />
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
function PatchNotesCard() {
  const { t } = useTranslation(['page_home', 'ui'])
  const [text, setText] = useState<string | null>(null)
  useEffect(() => {
    const endpoint = process.env['NX_URL_GITHUB_API_GO_RELEASES']
    if (!endpoint || endpoint.includes('/repos///')) {
      setText('')
      return
    }
    const version = __VERSION__.replace(/^(\d+\.\d+)\.\d+$/, '$1.0')
    const controller = new AbortController()
    fetch(endpoint + version, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return ''
        const release = await response.json()
        return typeof release.body === 'string' ? release.body.trim() : ''
      })
      .then((body) => {
        if (!controller.signal.aborted) setText(body)
      })
      .catch(() => {
        if (!controller.signal.aborted) setText('')
      })
    return () => controller.abort()
  }, [])
  return (
    <CardThemed className="home-section">
      <CardHeader
        title={
          <Typography variant="h6" component="h2">
            {t('quickLinksCard.buttons.patchNotes.title')}
          </Typography>
        }
        avatar={<DescriptionIcon />}
      />
      <Divider />
      <CardContent
        sx={{
          overflowWrap: 'anywhere',
          '& img': { maxWidth: '100%', height: 'auto' },
          '& pre': { overflowX: 'auto' },
          '& table': { display: 'block', maxWidth: '100%', overflowX: 'auto' },
          '& a': { color: 'var(--home-accent)' },
        }}
      >
        {text ? (
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
        ) : (
          <Typography color="var(--home-muted)">
            {text === null
              ? t('ui:loading')
              : t('patchNotesUnavailable', {
                  defaultValue: 'Release notes are unavailable.',
                })}
          </Typography>
        )}
      </CardContent>
    </CardThemed>
  )
}
