import type { ButtonProps } from '@mui/material'
import { Button, styled } from '@mui/material'

const DisabledButton = styled(Button)(({ theme }) => ({
  '&.Mui-disabled': {
    backgroundColor: 'rgba(255,255,255,0.06)',
    color: theme.palette.text.secondary,
  },
}))

export function TextButton({ children, disabled, ...props }: ButtonProps) {
  return (
    <DisabledButton {...props} disabled>
      {children}
    </DisabledButton>
  )
}
