import type { Palette, PaletteColor, ToggleButtonProps } from '@mui/material'
import { alpha, styled, ToggleButton } from '@mui/material'

type SolidColoredToggleButtonPartial = {
  baseColor?: keyof Palette
  selectedColor?: keyof Palette
}
export type SolidColoredToggleButtonProps = SolidColoredToggleButtonPartial &
  ToggleButtonProps

export const SolidColoredToggleButton = styled(ToggleButton, {
  shouldForwardProp: (prop) => prop !== 'baseColor' && prop !== 'selectedColor',
})<SolidColoredToggleButtonPartial>(({ theme, selectedColor = 'success' }) => {
  const selectedPalette = theme.palette[selectedColor] as PaletteColor
  return {
    '&': {
      backgroundColor: alpha(theme.palette.common.white, 0.04),
      color: theme.palette.text.secondary,
      borderColor: alpha(theme.palette.common.white, 0.08),
    },
    '&:hover': {
      backgroundColor: alpha(theme.palette.common.white, 0.08),
    },
    '&.Mui-selected': {
      backgroundColor: alpha(selectedPalette.main, 0.22),
      color: theme.palette.common.white,
      borderColor: alpha(selectedPalette.main, 0.55),
    },
    '&.Mui-selected:hover': {
      backgroundColor: alpha(selectedPalette.main, 0.3),
    },
    '&.Mui-disabled': {
      backgroundColor: alpha(theme.palette.common.white, 0.02),
      color: theme.palette.text.disabled,
      borderColor: alpha(theme.palette.common.white, 0.05),
    },
    '&.Mui-selected.Mui-disabled': {
      backgroundColor: alpha(selectedPalette.main, 0.1),
      color: alpha(theme.palette.common.white, 0.5),
      borderColor: alpha(selectedPalette.main, 0.2),
    },
  }
})
