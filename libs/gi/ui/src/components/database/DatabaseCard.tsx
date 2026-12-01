import {
  useDataEntryBase,
  useDataManagerKeys,
} from '@genshin-optimizer/common/database-ui'
import { useBoolState } from '@genshin-optimizer/common/react-util'
import {
  BootstrapTooltip,
  CardThemed,
  ModalWrapper,
  TextFieldLazy,
} from '@genshin-optimizer/common/ui'
import { range, shouldShowDevComponents } from '@genshin-optimizer/common/util'
import { addDevData } from '@genshin-optimizer/gi/db'
import { DatabaseContext } from '@genshin-optimizer/gi/db-ui'
import { Delete, Download, ImportExport, Upload } from '@mui/icons-material'
import ContentPasteIcon from '@mui/icons-material/ContentPaste'
import {
  Box,
  Button,
  CardContent,
  Chip,
  Divider,
  Grid,
  IconButton,
  Typography,
} from '@mui/material'
import { useCallback, useContext } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { UploadCard } from './UploadCard'

export function DatabaseCard({ readOnly = false }: { readOnly?: boolean }) {
  const { t } = useTranslation(['settings'])
  return (
    <CardThemed bgt="light">
      <CardContent sx={{ py: 1 }}>
        <Typography variant="subtitle1">{t('DatabaseCard.title')}</Typography>
      </CardContent>
      <Divider />
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Grid container spacing={2} columns={{ xs: 1, md: 2 }}>
          {range(0, 3).map((i) => (
            <Grid key={i} size={1}>
              <DataCard index={i} readOnly={readOnly} />
            </Grid>
          ))}
        </Grid>
      </CardContent>
    </CardThemed>
  )
}

function DataCard({ index, readOnly }: { index: number; readOnly: boolean }) {
  const {
    databases,
    database: mainDB,
    setDatabase,
  } = useContext(DatabaseContext)
  const database = databases[index]
  const { name, lastEdit } = useDataEntryBase(database.dbMeta)

  const current = mainDB === database
  const [uploadOpen, onOpen, onClose] = useBoolState()
  const { t } = useTranslation(['settings', 'ui'])
  const numChar = useDataManagerKeys(database.chars).length
  const numArt = useDataManagerKeys(database.arts).length
  const numWeapon = useDataManagerKeys(database.weapons).length
  const numTeams = useDataManagerKeys(database.teams).length
  const numLoadouts = useDataManagerKeys(database.teamChars).length
  const numBuilds = useDataManagerKeys(database.builds).length
  const hasData = Boolean(
    numChar || numArt || numWeapon || numTeams || numLoadouts || numBuilds
  )
  const copyToClipboard = useCallback(
    () =>
      navigator.clipboard
        .writeText(JSON.stringify(database.exportGOOD()))
        .then(() => alert(t('ui:databaseCard.copiedToClipboard')))
        .catch(console.error),
    [database, t]
  )

  const onDelete = useCallback(() => {
    if (!window.confirm(t('ui:databaseCard.confirmDelete', { name }))) return
    database.clear()
    database.toExtraLocalDB()
  }, [database, name, t])

  const download = useCallback(() => {
    const date = new Date()
    const dateStr = date
      .toISOString()
      .split('.')[0]
      .replace('T', '_')
      .replaceAll(':', '-')
    const JSONStr = JSON.stringify(database.exportGOOD())
    const filename = `${name.trim().replaceAll(' ', '_')}_${dateStr}.json`
    const contentType = 'application/json;charset=utf-8'
    const a = document.createElement('a')
    a.download = filename
    a.href = `data:${contentType},${encodeURIComponent(JSONStr)}`
    a.target = '_blank'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }, [database, name])

  const onSwap = useCallback(() => {
    if (current) return
    mainDB.toExtraLocalDB()
    database.swapStorage(mainDB)
    setDatabase(index, database)
  }, [index, setDatabase, mainDB, current, database])

  const onAddDevData = useCallback(() => {
    if (!window.confirm(t('DatabaseCard.addDevDataConfirm', { name }))) return
    const { artsAdded, weaponsAdded } = addDevData(database)
    alert(
      t('DatabaseCard.addDevDataDone', {
        arts: artsAdded,
        weapons: weaponsAdded,
      })
    )
  }, [database, name, t])

  return (
    <CardThemed
      sx={(theme) => ({
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderColor: current ? `${theme.palette.success.main}80` : undefined,
      })}
    >
      <CardContent
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
          height: '100%',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <TextFieldLazy
            size="small"
            fullWidth
            value={name}
            sx={{ borderRadius: 1, px: 1 }}
            onChange={(name) => {
              database.dbMeta.set({ name })
              database.toExtraLocalDB()
            }}
          />
          {!current && (
            <BootstrapTooltip title={t('DatabaseCard.button.swap')}>
              <span>
                <IconButton
                  onClick={onSwap}
                  disabled={readOnly}
                  sx={{ color: 'warning.main' }}
                >
                  <ImportExport />
                </IconButton>
              </span>
            </BootstrapTooltip>
          )}
          <Chip
            size="small"
            color={current ? 'success' : 'default'}
            variant={current ? 'filled' : 'outlined'}
            label={
              current
                ? t('DatabaseCard.currentDB')
                : `${t('DatabaseCard.title')} ${database.dbIndex}`
            }
          />
        </Box>
        <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)' }} />
        <Grid container columns={2} columnSpacing={3} rowSpacing={0.5}>
          {(
            [
              ['count.chars', numChar],
              ['count.arts', numArt],
              ['count.weapons', numWeapon],
              ['count.teams', numTeams],
              ['count.loadouts', numLoadouts],
              ['count.builds', numBuilds],
            ] as const
          ).map(([i18nKey, value]) => (
            <Grid size={1} key={i18nKey}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: 1,
                }}
              >
                <Typography variant="body2" color="textSecondary" noWrap>
                  <Trans t={t} i18nKey={i18nKey} />
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
                >
                  {value}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
        <Box
          sx={{
            mt: 'auto',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 0.5,
            pt: 1,
          }}
        >
          <Button
            size="small"
            disabled={!hasData}
            color="info"
            onClick={copyToClipboard}
            startIcon={<ContentPasteIcon />}
          >
            <Trans t={t} i18nKey="DatabaseCard.button.copy" />
          </Button>
          <ModalWrapper open={uploadOpen} onClose={onClose}>
            <UploadCard index={index} onReplace={onClose} />
          </ModalWrapper>
          <Button
            size="small"
            component="span"
            nativeButton={false}
            color="info"
            startIcon={<Upload />}
            onClick={onOpen}
            disabled={readOnly}
          >
            {t('DatabaseCard.button.upload')}
          </Button>
          <Button
            size="small"
            disabled={!hasData}
            onClick={download}
            startIcon={<Download />}
          >
            {t('DatabaseCard.button.download')}
          </Button>
          <Button
            size="small"
            disabled={!hasData || readOnly}
            color="error"
            onClick={onDelete}
            startIcon={<Delete />}
          >
            {t('DatabaseCard.button.delete')}
          </Button>
          {shouldShowDevComponents && (
            <Button
              size="small"
              color="warning"
              disabled={readOnly}
              onClick={onAddDevData}
            >
              {t('DatabaseCard.button.addDevData')}
            </Button>
          )}
        </Box>
        {!!lastEdit && (
          <Typography variant="caption" color="textSecondary">
            {new Date(lastEdit).toLocaleString()}
          </Typography>
        )}
      </CardContent>
    </CardThemed>
  )
}
