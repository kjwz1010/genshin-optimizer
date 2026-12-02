import {
  DiscordIcon,
  PatreonIcon,
  PaypalIcon,
  TwitchIcon,
} from '@genshin-optimizer/common/svgicons'
import { CardThemed } from '@genshin-optimizer/common/ui'
import {
  Article,
  Description,
  GitHub,
  Handshake,
  InsertLink,
  Scanner,
  Twitter,
  YouTube,
} from '@mui/icons-material'
import {
  Box,
  CardActionArea,
  CardContent,
  CardHeader,
  Divider,
  Link,
  Typography,
} from '@mui/material'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'

const genshin_optimizer_links = [
  {
    title: () => 'Discord',
    icon: <DiscordIcon />,
    url: process.env['NX_URL_DISCORD_GO'],
  },
  {
    title: () => 'Github',
    icon: <GitHub />,
    url: process.env['NX_URL_GITHUB_GO'],
  },
  {
    title: (t: TFunction) => t('quickLinksCard.buttons.patchNotes.title'),
    icon: <Description />,
    url: `${process.env['NX_URL_GITHUB_GO']}/releases`,
  },
  {
    title: (t: TFunction) => t('quickLinksCard.buttons.tyGuide.title'),
    icon: <YouTube />,
    url: process.env['NX_URL_YOUTUBE_TUTPL'],
  },
]

const frzyc_links = [
  {
    title: () => 'Twitch',
    icon: <TwitchIcon />,
    url: process.env['NX_URL_TWITCH_FRZYC'],
  },
  {
    title: () => 'Twitter',
    icon: <Twitter />,
    url: process.env['NX_URL_TWITTER_FRZYC'],
  },
  {
    title: () => 'Patreon',
    icon: <PatreonIcon />,
    url: process.env['NX_URL_PATREON_FRZYC'],
  },
  {
    title: () => 'PayPal',
    icon: <PaypalIcon />,
    url: process.env['NX_URL_PAYPAL_FRZYC'],
  },
]

const other_links = [
  {
    title: (t: TFunction) => t('quickLinksCard.buttons.scanners.title'),
    icon: <Scanner />,
    to: '/scanner',
  },
  {
    title: (t: TFunction) => t('quickLinksCard.buttons.kqm.title'),
    icon: <Handshake />,
    url: process.env['NX_URL_WEBSITE_KQM'],
  },
  {
    title: (t: TFunction) => t('quickLinksCard.buttons.devDiscord.title'),
    icon: <DiscordIcon />,
    url: process.env['NX_URL_DISCORD_GDEV'],
  },
  {
    title: (t: TFunction) => t('quickLinksCard.buttons.good.title'),
    icon: <Article />,
    to: '/doc',
  },
]

export default function QuickLinksCard() {
  const { t } = useTranslation('page_home')
  const sections = [
    { title: 'Genshin Optimizer', links: genshin_optimizer_links },
    { title: 'frzyc', links: frzyc_links },
    { title: t('quickLinksCard.otherLinks'), links: other_links },
  ]

  return (
    <CardThemed className="home-section">
      <CardHeader
        title={
          <Typography variant="h6" component="h2">
            {t('quickLinksCard.title')}
          </Typography>
        }
        avatar={<InsertLink />}
      />
      <Divider />
      <CardContent
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            sm: 'repeat(2, minmax(0, 1fr))',
          },
          gap: 1,
        }}
      >
        {sections.map(({ title, links }, index) => (
          <CardThemed
            key={title}
            className="home-surface"
            sx={{ minWidth: 0, gridColumn: index === 2 ? '1 / -1' : undefined }}
          >
            <Box sx={{ p: 1 }}>
              <Typography
                variant="subtitle2"
                component="h3"
                sx={{
                  px: 0.75,
                  pb: 0.5,
                  color: 'var(--home-muted)',
                  overflowWrap: 'anywhere',
                }}
              >
                {title}
              </Typography>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns:
                    index === 2
                      ? {
                          xs: 'minmax(0, 1fr)',
                          sm: 'repeat(2, minmax(0, 1fr))',
                        }
                      : 'minmax(0, 1fr)',
                  gap: 0.25,
                }}
              >
                {links.map((link) => {
                  const titleText = link.title(t)
                  const to = 'to' in link ? link.to : undefined
                  const href = 'url' in link ? link.url : undefined
                  return (
                    <CardActionArea
                      key={titleText}
                      component={to ? RouterLink : Link}
                      nativeButton={false}
                      href={href}
                      target={to ? undefined : '_blank'}
                      rel={to ? undefined : 'noopener'}
                      to={to}
                      sx={{
                        display: 'flex',
                        justifyContent: 'flex-start',
                        alignItems: 'center',
                        gap: 1,
                        px: 0.75,
                        py: 0.5,
                        minHeight: 34,
                        borderRadius: 1,
                        fontSize: '0.875rem',
                        color: 'var(--home-text)',
                        '& svg': {
                          flexShrink: 0,
                          fontSize: 18,
                          color: 'var(--home-accent)',
                        },
                        '&:hover, &.Mui-focusVisible': { bgcolor: '#26364D' },
                      }}
                    >
                      {link.icon}
                      <Box
                        component="span"
                        sx={{ minWidth: 0, overflowWrap: 'anywhere' }}
                      >
                        {titleText}
                      </Box>
                    </CardActionArea>
                  )
                })}
              </Box>
            </Box>
          </CardThemed>
        ))}
      </CardContent>
    </CardThemed>
  )
}
