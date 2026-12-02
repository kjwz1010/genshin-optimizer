import { LocalStorageUsageCard } from '@genshin-optimizer/common/react-util'
import { CardThemed } from '@genshin-optimizer/common/ui'
import { DatabaseCard } from '@genshin-optimizer/gi/ui'
import { Box, CardContent, Divider, Stack, Typography } from '@mui/material'
import ReactGA from 'react-ga4'
import { Trans, useTranslation } from 'react-i18next'
import LanguageCard from './LanguageCard'
import SillyCard from './SillyCard'
import { SnowToggle } from './SnowToggle'

export default function PageSettings() {
  const { t } = useTranslation(['settings'])
  ReactGA.send({ hitType: 'pageview', page: '/setting' })

  return (
    <CardThemed
      sx={{
        my: 1,
        bgcolor: '#151E2E',
        borderColor: '#344259',
        '& .MuiDivider-root': { borderColor: '#344259' },
      }}
    >
      <CardContent sx={{ px: { xs: 1.25, sm: 1.75 }, py: 1 }}>
        <Typography component="h1" variant="h6">
          <Trans t={t} i18nKey="title" />
        </Typography>
      </CardContent>
      <Divider />
      <CardContent
        sx={{
          display: 'grid',
          gap: 1.5,
          p: { xs: 1.25, sm: 1.75 },
          '&:last-child': { pb: { xs: 1.25, sm: 1.75 } },
        }}
      >
        <Box
          sx={{
            display: 'grid',
            alignItems: 'start',
            gap: 1.5,
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              lg: 'minmax(0, 4fr) minmax(0, 5fr)',
            },
          }}
        >
          <Stack spacing={1.5} sx={{ minWidth: 0 }}>
            <Box
              sx={{
                display: 'grid',
                gap: 1,
                gridTemplateColumns: { sm: 'repeat(2, minmax(0, 1fr))' },
              }}
            >
              <LanguageCard />
              <SnowToggle />
            </Box>
            <SillyCard />
          </Stack>
          <Box
            sx={{
              minWidth: 0,
              '& > .MuiCard-root': {
                bgcolor: '#172235',
                borderColor: '#344259',
                '& > .MuiCardContent-root': {
                  p: { xs: 1.25, sm: 1.5 },
                  '&:last-child': { pb: { xs: 1.25, sm: 1.5 } },
                },
                '& > .MuiCardContent-root:first-of-type': {
                  '& > .MuiSvgIcon-root': {
                    fontSize: 25,
                    color: '#7DB7FF',
                  },
                  '& > .MuiTypography-root': {
                    fontSize: '1.15rem',
                    fontWeight: 600,
                  },
                },
                '& > .MuiCardContent-root:last-child': {
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: 'minmax(0, 1fr)',
                    lg: 'minmax(0, 1fr) minmax(0, 1.15fr)',
                  },
                  alignItems: 'start',
                  gap: 1.5,
                  '& > .MuiAlert-root': {
                    gridColumn: '1 / -1',
                    width: 'auto',
                  },
                  '& > .MuiBox-root > .MuiTypography-root:first-child': {
                    width: '100%',
                    pb: 0,
                    color: '#A7B4C8',
                    fontSize: '0.875rem',
                    overflowWrap: 'anywhere',
                  },
                },
              },
              '& .MuiTableContainer-root, & .MuiTable-root': { width: '100%' },
              '& .MuiTableContainer-root': {
                border: '1px solid #344259',
                borderRadius: 1,
                bgcolor: '#151E2E',
              },
              '& .MuiTableCell-root': {
                p: { xs: '4px 8px', sm: '5px 10px' },
                fontSize: '0.8125rem',
                overflowWrap: 'anywhere',
                '&:last-child': {
                  textAlign: 'right',
                  fontVariantNumeric: 'tabular-nums',
                },
              },
              '& .MuiTableCell-head': {
                bgcolor: '#202D42',
                color: '#E8EDF5',
                fontWeight: 600,
              },
              '& .MuiTableRow-root.MuiTableRow-root': { opacity: 1 },
              '& .MuiTableCell-body': { color: '#A7B4C8' },
              '& .MuiTableRow-root:nth-of-type(even) .MuiTableCell-body': {
                bgcolor: '#172235',
              },
            }}
          >
            <LocalStorageUsageCard />
          </Box>
        </Box>
        <Box
          sx={{
            minWidth: 0,
            '& > .MuiCard-root': {
              bgcolor: '#172235',
              borderColor: '#344259',
              '& > .MuiCardContent-root': {
                p: { xs: 1.25, sm: 1.5 },
                '&:last-child': { pb: { xs: 1.25, sm: 1.5 } },
              },
              '& > .MuiCardContent-root:first-child > .MuiTypography-root': {
                fontSize: '1.15rem',
                fontWeight: 600,
              },
            },
            '& .MuiGrid-root > .MuiCard-root': {
              bgcolor: '#151E2E',
            },
            '& .MuiGrid-root > .MuiCard-root > .MuiCardContent-root': {
              p: { xs: 1, sm: 1.5 },
              '&:last-child': { pb: { xs: 1, sm: 1.5 } },
              '& > .MuiBox-root:first-child': {
                flexWrap: 'wrap',
                '& > .MuiTextField-root': {
                  minWidth: 0,
                  flex: '1 1 8rem',
                  px: 0,
                },
              },
            },
            '& .MuiOutlinedInput-root': {
              bgcolor: '#172235',
              '& .MuiOutlinedInput-notchedOutline': { borderColor: '#344259' },
              '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                borderColor: '#7DB7FF',
              },
            },
            '& .MuiTypography-noWrap': {
              whiteSpace: 'normal',
              overflowWrap: 'anywhere',
            },
            '& .MuiButton-root:not(.Mui-disabled)': {
              bgcolor: '#172235',
              border: '1px solid #344259',
              '&:hover': { bgcolor: '#263A55' },
            },
            '& .MuiButton-colorInfo:not(.Mui-disabled)': { color: '#7DB7FF' },
            '& .MuiButton-colorError:not(.Mui-disabled)': { color: '#F9959A' },
          }}
        >
          <DatabaseCard />
        </Box>
      </CardContent>
    </CardThemed>
  )
}
