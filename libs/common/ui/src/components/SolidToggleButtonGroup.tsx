import type {
  Palette,
  PaletteColor,
  ToggleButtonGroupProps,
} from '@mui/material'
import { alpha, styled, ToggleButtonGroup } from '@mui/material'

export type SolidToggleButtonGroupProps = SolidToggleButtonGroupPropsPartial &
  ToggleButtonGroupProps
type SolidToggleButtonGroupPropsPartial = {
  baseColor?: keyof Palette
  selectedColor?: keyof Palette
}

export const SolidToggleButtonGroup = styled(ToggleButtonGroup, {
  shouldForwardProp: (prop) => prop !== 'baseColor' && prop !== 'selectedColor',
})<SolidToggleButtonGroupPropsPartial>(({ theme, selectedColor }) => {
  const selectedPalette = selectedColor
    ? (theme.palette[selectedColor] as PaletteColor)
    : undefined
  return {
    '& .MuiToggleButtonGroup-grouped': {
      '&': {
        minHeight: 40,
        backgroundColor: alpha(theme.palette.common.white, 0.04),
        color: theme.palette.text.secondary,
        borderColor: alpha(theme.palette.common.white, 0.08),
      },
      '&:hover': {
        backgroundColor: alpha(theme.palette.common.white, 0.08),
        transition: 'background-color 0.25s ease',
      },
      '&.Mui-selected': {
        backgroundColor: selectedPalette
          ? alpha(selectedPalette.main, 0.22)
          : alpha(theme.palette.common.white, 0.12),
        color: theme.palette.common.white,
        borderColor: selectedPalette
          ? alpha(selectedPalette.main, 0.55)
          : alpha(theme.palette.common.white, 0.25),
      },
      '&.Mui-selected:hover': {
        backgroundColor: selectedPalette
          ? alpha(selectedPalette.main, 0.3)
          : alpha(theme.palette.common.white, 0.18),
      },
      '&.Mui-disabled': {
        backgroundColor: alpha(theme.palette.common.white, 0.02),
        color: theme.palette.text.disabled,
        borderColor: alpha(theme.palette.common.white, 0.05),
      },
      '&.Mui-selected.Mui-disabled': {
        backgroundColor: selectedPalette
          ? alpha(selectedPalette.main, 0.1)
          : alpha(theme.palette.common.white, 0.05),
        color: alpha(theme.palette.common.white, 0.5),
        borderColor: selectedPalette
          ? alpha(selectedPalette.main, 0.2)
          : alpha(theme.palette.common.white, 0.1),
      },
    },
  }
})
