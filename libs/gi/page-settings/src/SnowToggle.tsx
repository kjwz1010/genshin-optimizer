import { SnowContext } from '@genshin-optimizer/gi/ui'
import CheckBoxIcon from '@mui/icons-material/CheckBox'
import CheckBoxOutlineBlankIcon from '@mui/icons-material/CheckBoxOutlineBlank'
import { Button } from '@mui/material'
import { useContext } from 'react'
import { useTranslation } from 'react-i18next'

export function SnowToggle() {
  const { snow, setSnow } = useContext(SnowContext)
  const { t } = useTranslation()
  return (
    <Button
      fullWidth
      variant="outlined"
      color="inherit"
      aria-pressed={snow}
      onClick={() => setSnow(!snow)}
      startIcon={snow ? <CheckBoxIcon /> : <CheckBoxOutlineBlankIcon />}
      sx={{
        minHeight: 40,
        justifyContent: 'flex-start',
        bgcolor: snow ? '#263A55' : '#172235',
        borderColor: '#344259',
        color: snow ? '#7DB7FF' : '#A7B4C8',
      }}
    >
      {t('settings:letsnow')}
    </Button>
  )
}
