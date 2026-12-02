import { Box } from '@mui/material'
import ReactGA from 'react-ga4'
import EXPCalc from './EXPCalc'
import ResinCounter from './ResinCounter'
import TeyvatTime from './TeyvatTime'

export default function PageTools() {
  ReactGA.send({ hitType: 'pageview', page: '/tools' })
  return (
    <Box
      sx={{
        '--tools-card': '#151E2E',
        '--tools-field': '#172235',
        '--tools-border': '#344259',
        '--tools-text': '#E8EDF5',
        '--tools-muted': '#A7B4C8',
        '--tools-accent': '#7DB7FF',
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          lg: 'minmax(0, 2fr) minmax(0, 3fr)',
        },
        alignItems: { xs: 'start', lg: 'stretch' },
        gap: 1.5,
        color: 'var(--tools-text)',
        '& .tools-card': {
          minWidth: 0,
          bgcolor: 'var(--tools-card)',
          borderColor: 'var(--tools-border)',
          '& > .MuiCardContent-root': {
            p: { xs: 1.5, sm: 2 },
            '&:last-child': { pb: { xs: 1.5, sm: 2 } },
          },
        },
        '& .tools-surface': {
          bgcolor: 'var(--tools-field)',
          borderColor: 'var(--tools-border)',
        },
        '& .tools-heading': {
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1,
          p: { xs: 1.5, sm: 2 },
          '& > .MuiSvgIcon-root': { color: 'var(--tools-accent)' },
        },
        '& .MuiDivider-root': { borderColor: 'var(--tools-border)' },
        '& .tools-secondary-action': {
          borderColor: 'var(--tools-border)',
          color: 'var(--tools-accent)',
          bgcolor: 'var(--tools-field)',
          '&:hover': { bgcolor: '#223552', borderColor: 'var(--tools-accent)' },
          '&.Mui-disabled': { color: 'text.disabled' },
        },
      }}
    >
      <TeyvatTime />
      <ResinCounter />
      <EXPCalc />
    </Box>
  )
}
