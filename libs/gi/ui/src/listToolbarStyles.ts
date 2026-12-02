import type { SxProps, Theme } from '@mui/material'

export const listFilterCardStyles = {
  bgcolor: '#151E2E',
  borderColor: '#344259',
  '& .MuiOutlinedInput-root': {
    bgcolor: '#172235',
    '& .MuiOutlinedInput-notchedOutline': { borderColor: '#344259' },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
      borderColor: '#7DB7FF',
    },
  },
  '& .MuiInputAdornment-root': { color: '#A7B4C8' },
} satisfies SxProps<Theme>

export const listFilterContentStyles = {
  display: 'flex',
  flexDirection: 'column',
  gap: 1.25,
  p: { xs: 1.25, sm: 1.75 },
  '&:last-child': { pb: { xs: 1.25, sm: 1.75 } },
} satisfies SxProps<Theme>

export const listToolbarStyles = {
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: 1.25,
  pt: 1.25,
  borderTop: '1px solid #344259',
  '& > .MuiTypography-root': {
    color: '#A7B4C8',
    flex: '1 1 auto',
  },
  '& .MuiButtonGroup-root .MuiButton-root': { bgcolor: '#172235' },
} satisfies SxProps<Theme>

export const selectionDialogStyles = {
  ...listFilterCardStyles,
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  height: 'calc(100dvh - 16px)',
  '& > .MuiDivider-root': { borderColor: '#344259' },
} satisfies SxProps<Theme>

export const selectionFiltersStyles = {
  display: 'grid',
  gridTemplateColumns: {
    xs: 'minmax(0, 1fr)',
    md: 'repeat(2, minmax(0, 1fr))',
  },
  gap: 1,
  '& .MuiToggleButtonGroup-grouped.MuiToggleButton-root': {
    minWidth: 0,
    minHeight: 38,
    flex: '1 1 0',
    flexWrap: 'wrap',
    px: { xs: 0.375, sm: 0.75 },
    gap: 0.5,
    bgcolor: '#172235',
    color: '#A7B4C8',
    borderColor: '#344259',
    '&.Mui-selected:not(.Mui-disabled)': {
      bgcolor: '#172235',
      color: '#A7B4C8',
      borderColor: '#344259',
    },
    '&.Mui-disabled': { bgcolor: '#172235', opacity: 0.6 },
    '&:hover:not(.Mui-disabled)': { bgcolor: '#26364D' },
    '& > .MuiBox-root': {
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'center',
    },
    '& .MuiChip-root': { height: 22, bgcolor: '#324058' },
    '& .MuiChip-label': { px: { xs: 0.5, sm: 0.75 } },
  },
  '& .MuiToggleButtonGroup-root:has(.MuiToggleButton-root:not(.Mui-selected)) .MuiToggleButton-root.Mui-selected:not(.Mui-disabled)':
    {
      bgcolor: '#2B405E',
      color: '#7DB7FF',
      boxShadow: 'inset 0 -2px 0 #7DB7FF',
    },
} satisfies SxProps<Theme>

export const selectionResultsStyles = {
  flex: '1 1 auto',
  minHeight: 0,
  overflow: 'auto',
  p: { xs: 1.25, sm: 1.75 },
  '&:last-child': { pb: { xs: 1.25, sm: 1.75 } },
} satisfies SxProps<Theme>
