import { DiscordIcon } from '@genshin-optimizer/common/svgicons'
import { CardThemed } from '@genshin-optimizer/common/ui'
import { SillyContext } from '@genshin-optimizer/gi/ui'
import { Android as AndroidIcon, Apple as AppleIcon } from '@mui/icons-material'
import CheckBoxIcon from '@mui/icons-material/CheckBox'
import CheckBoxOutlineBlankIcon from '@mui/icons-material/CheckBoxOutlineBlank'
import {
  Avatar,
  Box,
  Button,
  CardContent,
  Divider,
  Typography,
} from '@mui/material'
import { useContext } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import silly_icon from './silly_icon.png'
export default function SillyCard() {
  const { silly, setSilly } = useContext(SillyContext)
  const { t } = useTranslation(['ui', 'settings'])
  return (
    <CardThemed sx={{ bgcolor: '#172235', borderColor: '#344259' }}>
      <CardContent
        sx={{ display: 'flex', alignItems: 'center', p: 1.5, gap: 1 }}
      >
        <Avatar src={silly_icon} sx={{ width: 28, height: 28 }} />
        <Typography component="h2" variant="h6" sx={{ fontSize: '1.15rem' }}>
          {t('sillyPageTitle')}
        </Typography>
      </CardContent>
      <Divider />
      <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Typography
          variant="body2"
          sx={{ color: '#A7B4C8', overflowWrap: 'anywhere' }}
        >
          <Trans t={t} i18nKey="settings:sillyCard.desc">
            We <s>stole</s> borrowed (with permission) all the character assets
            from <strong>Silly Wisher</strong> and gene splice it into Genshin
            Optimizer.
          </Trans>
        </Typography>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 0.75,
            pt: 1.25,
            '& .MuiButton-root': {
              minWidth: 0,
              border: '1px solid #344259',
              bgcolor: '#151E2E',
            },
          }}
        >
          <Button
            onClick={() => setSilly(!silly)}
            aria-pressed={silly}
            startIcon={silly ? <CheckBoxIcon /> : <CheckBoxOutlineBlankIcon />}
            color="inherit"
            sx={{
              color: silly ? '#7DB7FF' : '#A7B4C8',
              '&[aria-pressed="true"]': { bgcolor: '#263A55' },
              textAlign: 'start',
              overflowWrap: 'anywhere',
            }}
          >
            {silly
              ? t('settings:sillyCard.toggle.enabled')
              : t('settings:sillyCard.toggle.disabled')}
          </Button>
          <Button
            startIcon={<DiscordIcon />}
            color="discord"
            href="https://discord.com/invite/sillywisher"
            target="_blank"
          >
            Discord
          </Button>
          <Button
            startIcon={<AppleIcon />}
            href="https://apps.apple.com/lv/app/silly-wisher/id6444465724"
            target="_blank"
          >
            App Store
          </Button>
          <Button
            startIcon={<AndroidIcon />}
            href="https://play.google.com/store/apps/details?id=com.sketchi.sillywisher"
            target="_blank"
          >
            Google Play
          </Button>
        </Box>
      </CardContent>
    </CardThemed>
  )
}
