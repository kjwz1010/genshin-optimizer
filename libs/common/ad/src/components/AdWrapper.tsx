import type { CardBackgroundColor } from '@genshin-optimizer/common/ui'
import type { BoxProps } from '@mui/material'
import type { FunctionComponent, MouseEventHandler } from 'react'
import type { AdProps } from '../type'

// Ads are disabled in this local fork.
export function AdWrapper(_props: {
  dataAdSlot: string
  height?: number
  width?: number
  sx?: BoxProps['sx']
  fullWidth?: boolean
  onClose?: MouseEventHandler
  bgt?: CardBackgroundColor
  Ad: FunctionComponent<AdProps>
}) {
  return null
}
