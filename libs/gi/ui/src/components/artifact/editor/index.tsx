import { useDataManagerValues } from '@genshin-optimizer/common/database-ui'
import {
  CardThemed,
  DropdownButton,
  ImgIcon,
  InfoTooltip,
  ModalWrapper,
} from '@genshin-optimizer/common/ui'
import {
  clamp,
  deepClone,
  shouldShowDevComponents,
} from '@genshin-optimizer/common/util'
import type { Processed } from '@genshin-optimizer/gi/art-scanner'
import { ScanningQueue } from '@genshin-optimizer/gi/art-scanner'
import { artifactAsset } from '@genshin-optimizer/gi/assets'
import type {
  ArtifactRarity,
  ArtifactSetKey,
  ArtifactSlotKey,
} from '@genshin-optimizer/gi/consts'
import {
  allElementWithPhyKeys,
  allSubstatKeys,
  artSlotMainKeys,
} from '@genshin-optimizer/gi/consts'
import type { ICachedArtifact } from '@genshin-optimizer/gi/db'
import { cachedArtifact } from '@genshin-optimizer/gi/db'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import type { IArtifact, ISubstat } from '@genshin-optimizer/gi/good'
import { getArtSetStat } from '@genshin-optimizer/gi/stats'
import { StatIcon } from '@genshin-optimizer/gi/svgicons'
import {
  getArtifactEfficiency,
  getArtifactLocations,
  getMainStatDisplayStr,
  randomizeArtifact,
} from '@genshin-optimizer/gi/util'
import {
  Add,
  ChevronRight,
  PhotoCamera,
  Replay,
  Shuffle,
  Update,
} from '@mui/icons-material'
import CloseIcon from '@mui/icons-material/Close'
import DeleteForeverIcon from '@mui/icons-material/DeleteForever'
import HelpIcon from '@mui/icons-material/Help'
import LockIcon from '@mui/icons-material/Lock'
import LockOpenIcon from '@mui/icons-material/LockOpen'
import {
  Alert,
  Box,
  Button,
  CardContent,
  CardHeader,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  LinearProgress,
  MenuItem,
  Skeleton,
  Stack,
  styled,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import type { SxProps, Theme } from '@mui/material'
import type { ChangeEvent, ReactNode } from 'react'
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { CustomNumberTextField } from '../../CustomNumberTextField'
import { LocationAutocomplete } from '../../character'
import { PercentBadge } from '../../PercentBadge'
import { ArtifactCardObj } from '../ArtifactCard'
import { ArtifactRarityDropdown } from '../ArtifactRarityDropdown'
import { ArtifactSetAutocomplete } from '../ArtifactSetAutocomplete'
import { ArtifactSlotDropdown } from '../ArtifactSlotDropdown'
import {
  ArtifactColoredIconStatWithUnit,
  ArtifactStatWithUnit,
} from '../ArtifactStatKeyDisplay'
import { ArtifactSetSlotName } from '../ArtifactTrans'
import { artifactReducer } from './ArtifactReducer'
import { textsFromImage } from './ScanningUtil'
import { SubstatInput } from './SubstatInput'
import { UploadExplainationModal } from './UploadExplainationModal'

const allSubstatFilter = new Set(allSubstatKeys)

const InputInvis = styled('input')({
  display: 'none',
})

const LineBreak = styled('br')()

const editorStyles: SxProps<Theme> = {
  '--artifact-editor-panel': '#1E293B',
  '--artifact-editor-field': '#172235',
  '--artifact-editor-border': '#344259',
  '--artifact-editor-text': '#E8EDF5',
  '--artifact-editor-muted': '#A7B4C8',
  '--artifact-editor-accent': '#7DB7FF',
  '--artifact-editor-error': '#FF9B94',
  bgcolor: '#151E2E',
  color: 'var(--artifact-editor-text)',
  borderColor: 'var(--artifact-editor-border)',
  '& .MuiTypography-colorTextSecondary, & .MuiFormLabel-root:not(.Mui-focused):not(.Mui-disabled)':
    { color: 'var(--artifact-editor-muted)' },
  '& .MuiInputBase-root': {
    bgcolor: 'var(--artifact-editor-field)',
  },
  '& .MuiOutlinedInput-root:not(.Mui-error) .MuiOutlinedInput-notchedOutline': {
    borderColor: 'var(--artifact-editor-border)',
  },
  '& .MuiOutlinedInput-root.Mui-focused:not(.Mui-error) .MuiOutlinedInput-notchedOutline':
    { borderColor: 'var(--artifact-editor-accent)' },
  '& .MuiOutlinedInput-root.Mui-error .MuiOutlinedInput-notchedOutline': {
    borderColor: 'var(--artifact-editor-error)',
  },
  '& .MuiButtonBase-root.Mui-focusVisible': {
    outline: '2px solid var(--artifact-editor-accent)',
    outlineOffset: -2,
  },
  '& .MuiButton-textPrimary:not(.Mui-disabled), & .MuiButton-outlinedPrimary:not(.Mui-disabled)':
    { color: 'var(--artifact-editor-accent)' },
}

const panelStyles: SxProps<Theme> = {
  p: { xs: 1.25, sm: 1.75 },
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  gap: 1.25,
  bgcolor: 'var(--artifact-editor-panel)',
  borderColor: 'var(--artifact-editor-border)',
}

const fieldStyles = {
  bgcolor: 'var(--artifact-editor-field)',
  border: '1px solid var(--artifact-editor-border)',
  '&:hover:not(.Mui-disabled)': {
    borderColor: 'var(--artifact-editor-accent)',
  },
} satisfies SxProps<Theme>

const primaryActionStyles: SxProps<Theme> = {
  minWidth: 140,
  minHeight: 40,
  bgcolor: '#2563C8',
  color: '#fff',
  '&:hover': { bgcolor: '#2159B5' },
  '&.Mui-disabled': { bgcolor: '#2B374A', color: '#A7B4C8' },
}

function getDefaultSlotKey(
  artifactSet?: ArtifactSetKey
): Extract<ArtifactSlotKey, 'flower' | 'circlet'> {
  if (artifactSet?.startsWith('Prayers')) {
    return 'circlet'
  } else {
    return 'flower'
  }
}

export type ArtifactEditorProps = {
  artifactIdToEdit?: string
  cancelEdit: () => void
  allowUpload?: boolean
  allowEmpty?: boolean
  disableSet?: boolean
  fixedSlotKey?: ArtifactSlotKey
}
export function ArtifactEditor({
  artifactIdToEdit = '',
  cancelEdit,
  allowUpload = false,
  allowEmpty = false,
  disableSet = false,
  fixedSlotKey,
}: ArtifactEditorProps) {
  const queueRef = useRef(
    new ScanningQueue(textsFromImage, shouldShowDevComponents)
  )
  const queue = queueRef.current
  const { t } = useTranslation('artifact')

  const database = useDatabase()

  const [show, setShow] = useState(false)
  const [activeSubstat, setActiveSubstat] = useState(0)
  useEffect(() => setActiveSubstat(0), [artifactIdToEdit, show])

  const [artifact, artifactDispatch] = useReducer(artifactReducer, undefined)

  const [modalShow, setModalShow] = useState(false)

  const [{ processedNum, outstandingNum, scanningNum }, setScanningData] =
    useState({ processedNum: 0, outstandingNum: 0, scanningNum: 0 })

  const [scannedData, setScannedData] = useState(
    undefined as undefined | Omit<Processed, 'artifact'>
  )

  const { fileName, imageURL, debugImgs, texts } = scannedData ?? {}

  const queueTotal = processedNum + outstandingNum + scanningNum
  const disableEditSlot =
    (!['new', ''].includes(artifactIdToEdit) && !!artifact?.location) || // Disable slot for equipped artifact
    !!fixedSlotKey || // Disable slot if its fixed
    // Disable editing slot of existing artifacts // TODO: disable slot only for artifacts that are in a build?
    (!!artifactIdToEdit && artifactIdToEdit !== 'new')

  const uploadFiles = useCallback(
    (files?: FileList | null) => {
      if (!files) return
      setShow(true)
      queue.addFiles(Array.from(files).map((f) => ({ f, fName: f.name })))
    },
    [setShow, queue]
  )
  const clearQueue = useCallback(() => {
    queue.clearQueue()
  }, [queue])

  const onUpload = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      if (!e.target) return
      uploadFiles(e.target.files)
      e.target.value = '' // reset the value so the same file can be uploaded again...
    },
    [uploadFiles]
  )
  const artValuesDirty = useDataManagerValues(database.arts)
  const {
    old,
    oldType,
  }: {
    old: ICachedArtifact | undefined
    oldType: 'edit' | 'duplicate' | 'upgrade' | ''
  } = useMemo(() => {
    const databaseArtifact =
      artValuesDirty && artifactIdToEdit && database.arts.get(artifactIdToEdit)
    if (databaseArtifact) return { old: databaseArtifact, oldType: 'edit' }
    if (artifact === undefined) return { old: undefined, oldType: '' }
    const { duplicated, upgraded } =
      artValuesDirty && database.arts.findDups(artifact)
    return {
      old: duplicated[0] ?? upgraded[0],
      oldType: duplicated.length !== 0 ? 'duplicate' : 'upgrade',
    }
  }, [artifact, artifactIdToEdit, database, artValuesDirty])

  const { artifact: cArtifact, errors } = useMemo(() => {
    if (!artifact) return { artifact: undefined, errors: [] as ReactNode[] }
    const validated = cachedArtifact(artifact, artifactIdToEdit)
    return validated
  }, [artifact, artifactIdToEdit])

  const artStat = artifact && getArtSetStat(artifact.setKey)
  const reset = useCallback(() => {
    cancelEdit?.()
    artifactDispatch({ type: 'reset' })
    setScannedData(undefined)
  }, [cancelEdit, artifactDispatch])
  const update = useCallback(
    (newValue: Partial<IArtifact>) => {
      const newStat =
        (newValue.setKey && getArtSetStat(newValue.setKey)) ?? artStat

      function pick<T>(
        value: T | undefined,
        available: readonly T[],
        prefer?: T
      ): T {
        return value && available.includes(value)
          ? value
          : (prefer ?? available[0])
      }

      if (newValue.setKey && newStat) {
        newValue.rarity = pick(
          artifact?.rarity,
          newStat.rarities,
          Math.max(...newStat.rarities)
        ) as ArtifactRarity
        // If we're updating an existing artifact, then slotKey should immediately be set to the artifact's slot.
        // Otherwise, if slot selection is disabled but a key has been provided in fixedSlotKey, we assign that
        // value (e.g. when creating a new artifact from the artifact swap UI). If neither, then we default to
        // 'flower' for all sets and 'circlet' for Prayers Set (Which only have circlets).
        newValue.slotKey =
          artifact?.slotKey ??
          fixedSlotKey ??
          getDefaultSlotKey(newValue.setKey)
      }
      if (newValue.rarity)
        newValue.level =
          artifact?.level ?? 4 * (newValue.rarity ?? artifact!.rarity)
      if (newValue.level)
        newValue.level = clamp(
          newValue.level,
          0,
          4 * (newValue.rarity ?? artifact!.rarity)
        )
      if (newValue.slotKey)
        newValue.mainStatKey = pick(
          artifact?.mainStatKey,
          artSlotMainKeys[newValue.slotKey]
        )

      if (newValue.mainStatKey) {
        newValue.substats = [0, 1, 2, 3].map((i) =>
          artifact && artifact.substats[i].key !== newValue.mainStatKey
            ? artifact!.substats[i]
            : { key: '', value: 0 }
        )
      }
      artifactDispatch({ type: 'update', artifact: newValue })
    },
    [artifact, artStat, artifactDispatch, fixedSlotKey]
  )
  const setSubstat = useCallback(
    (index: number, substat: ISubstat, isUnactivatedSubstat: boolean) => {
      const type = isUnactivatedSubstat ? 'unactivatedSubstat' : 'substat'
      artifactDispatch({ type: type, index, substat })
    },
    [artifactDispatch]
  )
  const setInitialSubstatValue = useCallback(
    (index: number, value?: number) => {
      artifactDispatch({ type: 'initialValue', index, value })
    },
    [artifactDispatch]
  )
  const isValid = !errors.length
  const canClearArtifact = (): boolean =>
    window.confirm(t('editor.clearPrompt') as string)
  const { rarity = 5, level = 0 } = artifact ?? {}
  // Same as above when assigning newValue.slotKey in update.
  const slotKey = useMemo(() => {
    return artifact?.slotKey ?? fixedSlotKey ?? 'flower'
  }, [fixedSlotKey, artifact])
  const { currentEfficiency = 0, maxEfficiency = 0 } = cArtifact
    ? getArtifactEfficiency(cArtifact, allSubstatFilter)
    : {}
  const onClose = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (
        !artifactIdToEdit &&
        (queueTotal || artifact) &&
        !window.confirm(t('editor.clearPrompt') as string)
      ) {
        e?.preventDefault()
        return
      }
      setShow(false)
      queue.clearQueue()
      reset()
    },
    [t, artifactIdToEdit, queue, artifact, queueTotal, setShow, reset]
  )

  const theme = useTheme()
  const grmd = useMediaQuery(theme.breakpoints.up('md'))

  const element = artifact
    ? allElementWithPhyKeys.find((ele) => artifact.mainStatKey.includes(ele))
    : undefined
  const color = artifact ? (element ?? 'success') : 'primary'

  const updateSetKey = useCallback(
    (setKey: ArtifactSetKey | '') =>
      update({ setKey: setKey as ArtifactSetKey }),
    [update]
  )
  const setACDisable = useCallback(
    (key: ArtifactSetKey | '') => {
      if (key === '') return true
      //Disable being able to select any of the prayer set unless the current slotkey is circlet
      if (
        disableEditSlot &&
        slotKey !== 'circlet' &&
        (key === 'PrayersForDestiny' ||
          key === 'PrayersForIllumination' ||
          key === 'PrayersForWisdom' ||
          key === 'PrayersToSpringtime')
      )
        return true
      return false
    },
    [disableEditSlot, slotKey]
  )

  useEffect(() => {
    if (artifactIdToEdit === 'new') {
      setShow(true)
      artifactDispatch({ type: 'reset' })
    }
    const databaseArtifact =
      artifactIdToEdit && artValuesDirty && database.arts.get(artifactIdToEdit)
    if (databaseArtifact) {
      setShow(true)
      artifactDispatch({
        type: 'overwrite',
        artifact: deepClone(databaseArtifact),
      })
    }
  }, [artifactIdToEdit, database, artValuesDirty])

  // When there is scanned artifacts and no artifact in editor, put latest scanned artifact in editor
  useEffect(() => {
    if (!processedNum || scannedData) return
    const processed = queue.shiftProcessed()
    if (!processed) return
    const { artifact: scannedArt, ...rest } = processed
    setScannedData(rest)
    artifactDispatch({
      type: 'overwrite',
      artifact: scannedArt,
    })
  }, [queue, processedNum, scannedData])

  useEffect(() => {
    const pasteFunc = (e: Event) => {
      // Don't handle paste if targetting the edit team modal
      const target = e.target as HTMLElement
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement
      ) {
        return
      }

      uploadFiles((e as ClipboardEvent).clipboardData?.files)
    }

    allowUpload && window.addEventListener('paste', pasteFunc)
    return () => {
      if (allowUpload) window.removeEventListener('paste', pasteFunc)
    }
  }, [uploadFiles, allowUpload])

  // register callback to scanning queue
  useEffect(() => {
    queue.callback = setScanningData
    return () => {
      queue.callback = () => {}
    }
  }, [queue])

  const removeId = (artifactIdToEdit !== 'new' && artifactIdToEdit) || old?.id
  return (
    <ModalWrapper
      open={show}
      onClose={onClose}
      data-testid="artifact-editor"
      containerProps={{ maxWidth: 'xl', sx: { py: 1 } }}
    >
      <CardThemed sx={editorStyles}>
        <UploadExplainationModal
          modalShow={modalShow}
          hide={() => setModalShow(false)}
        />
        <CardHeader
          sx={{ px: { xs: 1.5, sm: 2.5 }, pt: 2, pb: 1.5 }}
          title={
            <Trans t={t} i18nKey="editor.title">
              Artifact Editor
            </Trans>
          }
          action={
            <IconButton disabled={!!queueTotal} onClick={onClose}>
              <CloseIcon />
            </IconButton>
          }
        />
        <CardContent
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
            px: { xs: 1, sm: 2 },
            pt: 0.5,
            '&:last-child': { pb: 1.5 },
          }}
        >
          <Grid container spacing={1.5} columns={{ xs: 1, md: 2 }}>
            {/* Left column */}
            <Grid size={1}>
              <CardThemed sx={panelStyles}>
                {/* set & rarity */}
                <Box sx={{ display: 'flex', gap: 1 }}>
                  {/* Artifact Set */}
                  <ArtifactSetAutocomplete
                    disabled={disableSet}
                    size="small"
                    artSetKey={artifact?.setKey ?? ''}
                    setArtSetKey={updateSetKey}
                    sx={{ flexGrow: 1, minWidth: 0 }}
                    label={artifact?.setKey ? '' : t('editor.unknownSetName')}
                    getOptionDisabled={({ key }) => setACDisable(key)}
                  />
                  {/* rarity dropdown */}
                  <ArtifactRarityDropdown
                    rarity={artifact ? rarity : undefined}
                    onChange={(r) => update({ rarity: r })}
                    filter={(r) => !!artStat?.rarities?.includes?.(r)}
                    disabled={!artStat}
                    sx={{
                      ...fieldStyles,
                      flexShrink: 0,
                      '&.MuiButton-root:not(.Mui-disabled)': {
                        color: 'var(--artifact-editor-muted)',
                      },
                    }}
                  />
                </Box>

                {/* level */}
                <Box
                  component="div"
                  sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}
                >
                  <CustomNumberTextField
                    id="filled-basic"
                    label={t('editor.level')}
                    variant="outlined"
                    sx={{ flex: '1 1 76px', minWidth: 0, my: 0 }}
                    margin="dense"
                    size="small"
                    value={level}
                    disabled={!artStat}
                    placeholder={`0~${rarity * 4}`}
                    onChange={(l) => update({ level: l })}
                  />
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                    {rarity
                      ? [...Array(rarity + 1).keys()]
                          .map((i) => 4 * i)
                          .map((i) => (
                            <Button
                              key={i}
                              sx={{
                                ...fieldStyles,
                                px: 0.75,
                                minWidth: { xs: 32, sm: 38 },
                                ...(level === i && {
                                  bgcolor: '#2B405E',
                                  borderColor: '#6285B0',
                                  '&.MuiButton-root:not(.Mui-disabled)': {
                                    color: 'var(--artifact-editor-text)',
                                  },
                                }),
                              }}
                              aria-pressed={level === i}
                              onClick={() => update({ level: i })}
                              disabled={!artStat}
                            >
                              {i}
                            </Button>
                          ))
                      : null}
                  </Box>
                </Box>

                {/* slot */}
                <Box
                  component="div"
                  sx={{
                    display: 'flex',
                  }}
                >
                  <ArtifactSlotDropdown
                    sx={{
                      ...fieldStyles,
                      flexShrink: 0,
                      '&.MuiButton-root:not(.Mui-disabled)': {
                        color: 'var(--artifact-editor-text)',
                      },
                      '& .MuiButton-startIcon': { color: '#91CF73' },
                    }}
                    disabled={
                      disableEditSlot ||
                      !artStat ||
                      artifact?.setKey?.startsWith('Prayer')
                    }
                    slotKey={slotKey}
                    onChange={(slotKey) =>
                      update({ slotKey: slotKey ? slotKey : undefined })
                    }
                  />
                  <Box
                    sx={{
                      p: 1,
                      ml: 1,
                      flexGrow: 1,
                      borderRadius: 1,
                      ...fieldStyles,
                    }}
                  >
                    <Suspense fallback={<Skeleton width="60%" />}>
                      <Typography
                        sx={{
                          color: 'var(--artifact-editor-text)',
                        }}
                      >
                        {artifact ? (
                          <span>
                            <ImgIcon
                              size={2}
                              src={artifactAsset(
                                artifact.setKey,
                                artifact.slotKey
                              )}
                            />
                            <ArtifactSetSlotName
                              setKey={artifact.setKey}
                              slotKey={artifact.slotKey}
                            />
                          </span>
                        ) : (
                          t('editor.unknownPieceName')
                        )}
                      </Typography>
                    </Suspense>
                  </Box>
                </Box>

                {/* main stat */}
                <Box
                  component="div"
                  data-testid="main-stat"
                  sx={{
                    display: 'flex',
                    gap: 1,
                  }}
                >
                  <DropdownButton
                    startIcon={
                      artifact?.mainStatKey ? (
                        <StatIcon statKey={artifact.mainStatKey} />
                      ) : undefined
                    }
                    title={
                      <b>
                        {artifact ? (
                          <ArtifactStatWithUnit
                            statKey={artifact.mainStatKey}
                          />
                        ) : (
                          t('mainStat')
                        )}
                      </b>
                    }
                    disabled={!artStat}
                    color={color}
                    sx={{
                      ...fieldStyles,
                      flexShrink: 0,
                      '&.MuiButton-root:not(.Mui-disabled)': {
                        color: 'var(--artifact-editor-text)',
                      },
                      '& .MuiButton-startIcon': {
                        color: element ? `${element}.light` : '#91CF73',
                      },
                    }}
                  >
                    {artSlotMainKeys[slotKey].map((mainStatK) => (
                      <MenuItem
                        key={mainStatK}
                        selected={artifact?.mainStatKey === mainStatK}
                        disabled={artifact?.mainStatKey === mainStatK}
                        onClick={() => update({ mainStatKey: mainStatK })}
                      >
                        <ArtifactColoredIconStatWithUnit statKey={mainStatK} />
                      </MenuItem>
                    ))}
                  </DropdownButton>
                  <Box
                    sx={{
                      p: 1,
                      flexGrow: 1,
                      borderRadius: 1,
                      ...fieldStyles,
                    }}
                  >
                    <Typography
                      sx={{
                        color: 'var(--artifact-editor-text)',
                      }}
                    >
                      {artifact
                        ? getMainStatDisplayStr(
                            artifact.mainStatKey,
                            rarity,
                            level
                          )
                        : t('mainStat')}
                    </Typography>
                  </Box>
                  <Button
                    disabled={!artifact}
                    onClick={() => update({ lock: !artifact?.lock })}
                    color={artifact?.lock ? 'success' : 'primary'}
                    sx={{ ...fieldStyles, minWidth: 44 }}
                  >
                    {artifact?.lock ? <LockIcon /> : <LockOpenIcon />}
                  </Button>
                </Box>
                <LocationAutocomplete
                  locations={artifact ? getArtifactLocations(artifact) : []}
                  setLocations={(locations) =>
                    update({ locations, location: locations[0] ?? '' })
                  }
                  disabled={!artifact}
                />

                {/* Current/Max Substats Efficiency */}
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    flexWrap: 'wrap',
                    px: 1.5,
                    py: 1,
                    borderRadius: 1,
                    border: '1px solid var(--artifact-editor-border)',
                    bgcolor: 'var(--artifact-editor-field)',
                  }}
                >
                  <Typography sx={{ fontWeight: 600 }}>
                    {t('editor.scoreOverview')}
                  </Typography>
                  <InfoTooltip
                    title={
                      <span>
                        <Typography variant="h6">
                          {t('editor.curSubEff')}
                        </Typography>
                        <Typography>
                          <Trans t={t} i18nKey="editor.curSubEffDesc" />
                        </Typography>
                      </span>
                    }
                  />
                  <Box sx={{ flexGrow: 1 }} />
                  <Typography
                    variant="body2"
                    color="var(--artifact-editor-muted)"
                  >
                    {t('editor.curSubEff')}:{' '}
                    {cArtifact && isValid ? (
                      <PercentBadge valid max={9} value={currentEfficiency} />
                    ) : (
                      '—'
                    )}
                  </Typography>
                  <Divider orientation="vertical" flexItem />
                  <Typography
                    variant="body2"
                    color="var(--artifact-editor-muted)"
                  >
                    {t('editor.maxSubEff')}:{' '}
                    {cArtifact && isValid ? (
                      <PercentBadge valid max={9} value={maxEfficiency} />
                    ) : (
                      '—'
                    )}
                  </Typography>
                  {!isValid && (
                    <Typography
                      variant="body2"
                      color="var(--artifact-editor-muted)"
                    >
                      {t('editor.fixToCalc')}
                    </Typography>
                  )}
                </Box>
                {/* Image OCR */}
                {allowUpload && (
                  <CardThemed
                    sx={{
                      bgcolor: 'var(--artifact-editor-field)',
                      borderColor: 'var(--artifact-editor-border)',
                    }}
                  >
                    <CardContent
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 1,
                        p: 1,
                        '&:last-child': { pb: 1 },
                      }}
                    >
                      {/* TODO: artifactDispatch not overwrite */}
                      <Suspense
                        fallback={<Skeleton width="100%" height="100" />}
                      >
                        <Grid
                          container
                          spacing={1}
                          sx={{
                            alignItems: 'center',
                          }}
                        >
                          <Grid
                            sx={{
                              flexGrow: 1,
                            }}
                          >
                            <label htmlFor="contained-button-file">
                              <InputInvis
                                accept="image/*"
                                id="contained-button-file"
                                multiple
                                type="file"
                                onChange={onUpload}
                              />
                              <Button
                                component="span"
                                nativeButton={false}
                                startIcon={<PhotoCamera />}
                              >
                                {t('editor.uploadBtn')}
                              </Button>
                              {/* https://github.com/frzyc/genshin-optimizer/pull/2597 */}
                              <LineBreak />
                            </label>
                          </Grid>
                          {shouldShowDevComponents && debugImgs && (
                            <Grid>
                              <DebugModal imgs={debugImgs} />
                            </Grid>
                          )}
                          <Grid>
                            <Button
                              color="primary"
                              sx={{ px: 2, minWidth: 0 }}
                              onClick={() => setModalShow(true)}
                            >
                              <HelpIcon />
                            </Button>
                          </Grid>
                        </Grid>

                        {imageURL && (
                          <Box
                            sx={{
                              display: 'flex',
                              justifyContent: 'center',
                            }}
                          >
                            <Box
                              component="img"
                              src={imageURL}
                              alt={fileName || t('editor.screenshotAlt')}
                              sx={{
                                width: '100%',
                                maxWidth: 350,
                                height: 'auto',
                              }}
                            />
                          </Box>
                        )}
                        {!!queueTotal && (
                          <LinearProgress
                            variant="buffer"
                            value={(100 * processedNum) / queueTotal}
                            valueBuffer={
                              (100 * (processedNum + scanningNum)) / queueTotal
                            }
                          />
                        )}
                        {!!queueTotal && (
                          <CardThemed sx={{ pl: 2 }}>
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                              }}
                            >
                              {!!scanningNum && <CircularProgress size="1em" />}
                              <Typography sx={{ flexGrow: 1, ml: 1 }}>
                                <span>
                                  {t('editor.screenshotsInQueue')}
                                  <b>{queueTotal}</b>
                                  {/* {process.env.NODE_ENV === "development" && ` (Debug: Processed ${processed.length}/${maxProcessedCount}, Processing: ${outstanding.filter(entry => entry.result).length}/${maxProcessingCount}, Outstanding: ${outstanding.length})`} */}
                                </span>
                              </Typography>

                              <Button
                                size="small"
                                color="error"
                                onClick={clearQueue}
                              >
                                {t('editor.clearQueue')}
                              </Button>
                            </Box>
                          </CardThemed>
                        )}
                      </Suspense>
                    </CardContent>
                  </CardThemed>
                )}
              </CardThemed>
            </Grid>
            {/* Right column */}
            <Grid size={1}>
              <CardThemed sx={panelStyles}>
                <Typography variant="h6" component="h2">
                  {t('editor.substatsTitle')}
                </Typography>
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1,
                  }}
                >
                  {[0, 1, 2, 3].map((index) => (
                    <Box key={index}>
                      <SubstatInput
                        index={index}
                        artifact={cArtifact}
                        setSubstat={setSubstat}
                        setInitialSubstatValue={setInitialSubstatValue}
                        active={activeSubstat === index}
                        onActivate={() => setActiveSubstat(index)}
                        onMove={(from, to) => {
                          artifactDispatch({ type: 'moveSubstat', from, to })
                          setActiveSubstat((active) =>
                            active === from ? to : active === to ? from : active
                          )
                        }}
                      />
                    </Box>
                  ))}
                </Box>
                {texts && (
                  <CardContent sx={{ p: 1 }}>
                    <div>{texts.slotKey}</div>
                    <div>{texts.mainStatKey}</div>
                    <div>{texts.mainStatVal}</div>
                    <div>{texts.rarity}</div>
                    <div>{texts.level}</div>
                    <div>{texts.lock}</div>
                    <div>{texts.substats}</div>
                    <div>{texts.unactivatedSubstats}</div>
                    <div>{texts.setKey}</div>
                    <div>{texts.location}</div>
                  </CardContent>
                )}
              </CardThemed>
            </Grid>
          </Grid>

          {/* Duplicate/Updated/Edit UI */}
          {old && (
            <Grid container sx={{ justifyContent: 'space-around' }} spacing={1}>
              <Grid
                size={{
                  xs: 12,
                  md: 5.5,
                  lg: 4,
                }}
              >
                <CardThemed bgt="light">
                  <Typography
                    variant="h6"
                    sx={{
                      py: 1,
                      color: 'text.secondary',
                      textAlign: 'center',
                    }}
                  >
                    {oldType !== 'edit'
                      ? oldType === 'duplicate'
                        ? t('editor.dupArt')
                        : t('editor.upArt')
                      : t('editor.beforeEdit')}
                  </Typography>
                  <ArtifactCardObj artifact={old} />
                </CardThemed>
              </Grid>
              {grmd && (
                <Grid
                  size={{
                    md: 1,
                  }}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <CardThemed bgt="light" sx={{ display: 'flex' }}>
                    <ChevronRight sx={{ fontSize: 40 }} />
                  </CardThemed>
                </Grid>
              )}
              <Grid
                size={{
                  xs: 12,
                  md: 5.5,
                  lg: 4,
                }}
              >
                <CardThemed bgt="light">
                  <Typography
                    variant="h6"
                    sx={{
                      py: 1,
                      color: 'text.secondary',
                      textAlign: 'center',
                    }}
                  >
                    {t('editor.preview')}
                  </Typography>
                  {cArtifact && <ArtifactCardObj artifact={cArtifact} />}
                </CardThemed>
              </Grid>
            </Grid>
          )}

          {/* Error alert */}
          {!isValid && (
            <Alert
              variant="outlined"
              severity="error"
              sx={{
                bgcolor: '#33232C',
                borderColor: '#784650',
                color: 'var(--artifact-editor-error)',
                '& .MuiAlert-icon': { color: 'inherit' },
              }}
            >
              {errors.map((e, i) => (
                <div key={i}>{e}</div>
              ))}
            </Alert>
          )}
          {/* Buttons */}
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              alignItems: 'center',
              flexWrap: 'wrap',
              pt: 1.25,
              borderTop: '1px solid var(--artifact-editor-border)',
            }}
          >
            {allowEmpty && (
              <Button
                startIcon={<Replay />}
                disabled={!artifact}
                onClick={() => {
                  canClearArtifact() && reset()
                }}
                color="error"
                variant="outlined"
                sx={{ color: 'var(--artifact-editor-error)' }}
              >
                {t('editor.btnClear')}
              </Button>
            )}
            {process.env['NODE_ENV'] === 'development' && (
              <Button
                variant="outlined"
                startIcon={<Shuffle />}
                onClick={() =>
                  artifactDispatch({
                    type: 'overwrite',
                    artifact: randomizeArtifact(artifact),
                  })
                }
              >
                {t('editor.btnRandom')}
              </Button>
            )}
            {!!removeId && (
              <Button
                startIcon={<DeleteForeverIcon />}
                onClick={() => {
                  if (!window.confirm(t('editor.confirmDelete'))) return
                  database.arts.remove(removeId)
                  reset()
                  if (!allowEmpty) setShow(false)
                }}
                disabled={!artifact || !isValid}
                color="error"
              >
                {t('editor.delete')}
              </Button>
            )}
            <Box sx={{ flexGrow: 1 }} />
            {!isValid && (
              <Typography
                variant="body2"
                color="var(--artifact-editor-error)"
                sx={{ mr: 1 }}
              >
                {t('editor.errorsRemaining', { count: errors.length })}
              </Typography>
            )}
            {old && oldType !== 'edit' && (
              <Button
                startIcon={<Update />}
                onClick={() => {
                  artifact && database.arts.set(old.id, artifact)
                  reset()
                  if (!allowEmpty) setShow(false)
                }}
                disabled={!artifact || !isValid}
                variant="outlined"
              >
                {t('editor.btnUpdate')}
              </Button>
            )}
            {oldType === 'edit' ? (
              <Button
                startIcon={<Add />}
                onClick={() => {
                  artifact && database.arts.set(old!.id, artifact)
                  if (!allowEmpty) {
                    setShow(false)
                    cancelEdit()
                  }
                  reset()
                }}
                disabled={!artifact || !isValid}
                variant="contained"
                color="inherit"
                sx={primaryActionStyles}
              >
                {t('editor.btnSave')}
              </Button>
            ) : (
              <Button
                startIcon={<Add />}
                onClick={() => {
                  database.arts.new(artifact!)
                  if (!allowEmpty) {
                    setShow(false)
                    cancelEdit()
                  }
                  reset()
                }}
                disabled={!artifact || !isValid}
                variant="contained"
                color="inherit"
                sx={primaryActionStyles}
              >
                {t('editor.btnAdd')}
              </Button>
            )}
          </Box>
        </CardContent>
      </CardThemed>
    </ModalWrapper>
  )
}
function DebugModal({ imgs }: { imgs: Record<string, string> }) {
  const [show, setshow] = useState(false)
  const onOpen = () => setshow(true)
  const onClose = () => setshow(false)
  return (
    <>
      <Button color="warning" onClick={onOpen}>
        DEBUG
      </Button>
      <ModalWrapper open={show} onClose={onClose}>
        <CardThemed>
          <CardContent>
            <Stack spacing={1}>
              {Object.entries(imgs).map(([key, url]) => (
                <Box key={key}>
                  <Typography>{key}</Typography>
                  <Box
                    component="img"
                    src={url}
                    sx={{
                      maxWidth: '100%',
                    }}
                  />
                </Box>
              ))}
            </Stack>
          </CardContent>
        </CardThemed>
      </ModalWrapper>
    </>
  )
}
