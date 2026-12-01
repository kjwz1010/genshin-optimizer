import { DropdownButton, NumberInputLazy } from '@genshin-optimizer/common/ui'
import type { Unit } from '@genshin-optimizer/common/util'
import { clamp, getUnitStr } from '@genshin-optimizer/common/util'
import {
  allSubstatKeys,
  artSubstatRollData,
} from '@genshin-optimizer/gi/consts'
import type { ICachedArtifact } from '@genshin-optimizer/gi/db'
import type { ISubstat } from '@genshin-optimizer/gi/good'
import { allStats } from '@genshin-optimizer/gi/stats'
import { StatIcon } from '@genshin-optimizer/gi/svgicons'
import {
  artDisplayValue,
  getSubstatSummedRolls,
  getSubstatValuesPercent,
} from '@genshin-optimizer/gi/util'
import DeleteOutlineOutlined from '@mui/icons-material/DeleteOutlineOutlined'
import KeyboardArrowDown from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUp from '@mui/icons-material/KeyboardArrowUp'
import {
  alpha,
  Box,
  Button,
  FormControlLabel,
  IconButton,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Slider,
  Typography,
  useTheme,
} from '@mui/material'
import Checkbox from '@mui/material/Checkbox'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArtifactStatWithUnit } from '../ArtifactStatKeyDisplay'

function isSubstatUnactivated(
  artifact: ICachedArtifact | undefined,
  substatIndex: number
) {
  return !!artifact?.unactivatedSubstats?.length && substatIndex === 3
}

function getCorrectSubstats(
  artifact: ICachedArtifact | undefined,
  substatIndex: number
) {
  if (isSubstatUnactivated(artifact, substatIndex)) {
    return artifact!.unactivatedSubstats![0]
  } else {
    return artifact?.substats[substatIndex]
  }
}

export function SubstatInput({
  index,
  artifact,
  setSubstat,
  setInitialSubstatValue,
  onChange,
  active,
  onActivate,
  onMove,
}: {
  index: number
  artifact: ICachedArtifact | undefined
  active: boolean
  onActivate: () => void
  onMove?: (from: number, to: number) => void
  setSubstat: (
    index: number,
    substat: ISubstat,
    isUnactivatedSubstat: boolean
  ) => void
  setInitialSubstatValue: (index: number, value: number | undefined) => void
  onChange: (index: number, substat: ISubstat, isChecked: boolean) => void
}) {
  const { t } = useTranslation('artifact')
  const { mainStatKey = '', rarity = 5, level = 0 } = artifact ?? {}
  const {
    key = '',
    value = 0,
    rolls = [],
    initialValue,
  } = getCorrectSubstats(artifact, index) ?? {}
  const isUnactivatedSubstat = isSubstatUnactivated(artifact, index)

  const accurateValue = rolls.reduce((a, b) => a + b, 0)
  const unit = getUnitStr(key),
    rollNum = rolls.length

  let error = '',
    allowedRolls = 0

  if (artifact) {
    // Account for the rolls it will need to fill all 4 substates, +1 for its base roll
    const rarity = artifact.rarity
    const { numUpgrades, high } = artSubstatRollData[rarity]
    const maxRollNum = numUpgrades + high - 3
    allowedRolls = maxRollNum - rollNum
  }
  const theme = useTheme()
  const rollData = artifact && key ? getSubstatValuesPercent(key, rarity) : []
  const rollOffset = 7 - rollData.length

  if (!rollNum && key) error = t('editor.substat.error.noCalc')
  if (allowedRolls < 0)
    error =
      error ||
      t('editor.substat.error.noOverRoll', { value: allowedRolls + rollNum })

  const marks = useMemo(
    () =>
      key
        ? [
            { value: 0 },
            ...getSubstatSummedRolls(rarity, key).map((v) => ({ value: v })),
          ]
        : [{ value: 0 }],
    [key, rarity]
  )

  const showInitialValue = level === 20 && !!key

  // With exactly one total roll, the substat's value is unambiguously its
  // initial roll, so keep it recorded automatically (and don't offer the
  // slider). This also corrects a stale value carried over from when the
  // substat had multiple rolls.
  useEffect(() => {
    if (showInitialValue && rollNum === 1 && initialValue !== value)
      setInitialSubstatValue(index, value)
  }, [
    showInitialValue,
    rollNum,
    initialValue,
    value,
    index,
    setInitialSubstatValue,
  ])

  const initialRollValues = useMemo(() => {
    if (!(showInitialValue && rollNum > 1) || !rollData.length) return []
    const minRoll = Math.min(...rollData),
      maxRoll = Math.max(...rollData)
    return rollData
      .filter((v) => {
        const remaining = accurateValue - v
        return (
          remaining >= (rollNum - 1) * minRoll - 1e-6 &&
          remaining <= (rollNum - 1) * maxRoll + 1e-6
        )
      })
      .map((v) => Number.parseFloat(artDisplayValue(v, unit)))
  }, [showInitialValue, rollNum, rollData, accurateValue, unit])

  // If a change to the roll value makes the currently selected initial roll no
  // longer a possible first roll, reset it.
  useEffect(() => {
    if (
      showInitialValue &&
      rollNum > 1 &&
      initialValue !== undefined &&
      !initialRollValues.some(
        (v) => artDisplayValue(v, unit) === artDisplayValue(initialValue, unit)
      )
    )
      setInitialSubstatValue(index, undefined)
  }, [
    showInitialValue,
    rollNum,
    initialValue,
    initialRollValues,
    unit,
    index,
    setInitialSubstatValue,
  ])

  return (
    <Box
      onClick={onActivate}
      sx={{
        px: 1.5,
        py: 1,
        borderRadius: 1,
        display: 'flex',
        flexDirection: 'column',
        gap: 0.5,
        border: '1px solid var(--artifact-editor-border)',
        bgcolor: active && key ? '#202F46' : 'var(--artifact-editor-panel)',
        ...(error && {
          bgcolor: '#33232C',
          borderColor: '#784650',
        }),
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
          flexWrap: 'wrap',
          '& .MuiButton-root': { minHeight: 40 },
        }}
      >
        <DropdownButton
          startIcon={key ? <StatIcon statKey={key} /> : undefined}
          title={
            key ? (
              <ArtifactStatWithUnit statKey={key} />
            ) : (
              t('editor.substat.selectSub')
            )
          }
          disabled={!artifact}
          color="inherit"
          sx={{
            whiteSpace: 'nowrap',
            ...(key && {
              bgcolor: 'var(--artifact-editor-field)',
              border: '1px solid var(--artifact-editor-border)',
              '&:hover': { borderColor: 'var(--artifact-editor-accent)' },
            }),
            color: key
              ? 'var(--artifact-editor-text)'
              : 'var(--artifact-editor-muted)',
            '& .MuiButton-startIcon': {
              color:
                key === 'hp' || key === 'hp_'
                  ? '#91CF73'
                  : 'var(--artifact-editor-muted)',
            },
          }}
        >
          {key && (
            <MenuItem
              onClick={() =>
                setSubstat(index, { key: '', value: 0 }, isUnactivatedSubstat)
              }
            >
              {t('editor.substat.noSubstat')}
            </MenuItem>
          )}
          {allSubstatKeys
            .filter((key) => mainStatKey !== key)
            .map((k) => (
              <MenuItem
                key={k}
                selected={key === k}
                disabled={key === k}
                onClick={() =>
                  setSubstat(index, { key: k, value: 0 }, isUnactivatedSubstat)
                }
              >
                <ListItemIcon>
                  <StatIcon statKey={k} />
                </ListItemIcon>
                <ListItemText>
                  <ArtifactStatWithUnit statKey={k} />
                </ListItemText>
              </MenuItem>
            ))}
        </DropdownButton>
        {!!key && (
          <NumberInputLazy
            size="small"
            onKeyDownCapture={onActivate}
            sx={{
              flexBasis: 88,
              flexGrow: 0,
              width: 88,
              padding: 0,
              div: {
                width: '100%',
                height: '100%',
              },
            }}
            float={unit === '%'}
            placeholder={t('editor.substat.selectSub')}
            value={key ? value : 0}
            onChange={(value) =>
              setSubstat(
                index,
                { key, value: value ?? 0 },
                isUnactivatedSubstat
              )
            }
            disabled={!key || (isUnactivatedSubstat && index === 3)}
            error={!!error}
            slotProps={{
              htmlInput: {
                sx: { textAlign: 'center' },
              },
            }}
          />
        )}
        {active && !!rollData.length && (
          <>
            <Typography
              variant="body2"
              color="var(--artifact-editor-muted)"
              sx={{ ml: 0.5 }}
            >
              {t('editor.substat.nextRolls')}
            </Typography>
            {rollData.map((v, i) => {
              let newValue = artDisplayValue(accurateValue + v, unit)
              newValue =
                allStats.art.subRollCorrection[rarity]?.[key]?.[newValue] ??
                newValue
              const rollColor =
                `roll${clamp(rollOffset + i, 1, 6)}` as keyof typeof theme.palette
              const rollPalette = theme.palette[rollColor] as
                | { main?: string; light?: string }
                | undefined
              const rollMain = rollPalette?.main ?? '#A7B4C8'
              const rollText = rollPalette?.light ?? rollMain
              return (
                <Button
                  key={i}
                  size="small"
                  color="inherit"
                  sx={{
                    minWidth: 44,
                    color: rollText,
                    bgcolor: '#2B3950',
                    border: '1px solid transparent',
                    '&:hover': { borderColor: rollText, bgcolor: '#32455F' },
                    '&.Mui-disabled': {
                      color: alpha(rollMain, 0.4),
                      borderColor: alpha(rollMain, 0.2),
                      backgroundColor: 'rgba(255,255,255,0.02)',
                    },
                  }}
                  disabled={
                    (value && !rollNum) ||
                    allowedRolls <= 0 ||
                    (isUnactivatedSubstat && rollNum > 0 && index === 3)
                  }
                  onClick={() =>
                    setSubstat(
                      index,
                      { key, value: Number.parseFloat(newValue) },
                      isUnactivatedSubstat
                    )
                  }
                >
                  {newValue}
                </Button>
              )
            })}
          </>
        )}
        <Box sx={{ flexGrow: 1 }} />
        {!!key && !active && (
          <>
            <IconButton
              size="small"
              sx={{ color: 'var(--artifact-editor-muted)' }}
              disabled={!onMove || index === 0}
              onClick={(e) => {
                e.stopPropagation()
                onMove?.(index, index - 1)
              }}
            >
              <KeyboardArrowUp />
            </IconButton>
            <IconButton
              size="small"
              sx={{ color: 'var(--artifact-editor-muted)' }}
              disabled={!onMove || index === 3}
              onClick={(e) => {
                e.stopPropagation()
                onMove?.(index, index + 1)
              }}
            >
              <KeyboardArrowDown />
            </IconButton>
            <IconButton
              size="small"
              sx={{ color: 'text.secondary' }}
              onClick={(e) => {
                e.stopPropagation()
                setSubstat(index, { key: '', value: 0 }, isUnactivatedSubstat)
              }}
            >
              <DeleteOutlineOutlined />
            </IconButton>
          </>
        )}
        {index === 3 && !!key && !active && (
          <FormControlLabel
            onClick={(e) => e.stopPropagation()}
            label={t('editor.unactivated')}
            sx={{ m: 0, gap: 0.5, color: 'var(--artifact-editor-muted)' }}
            control={
              <Checkbox
                size="small"
                checked={isUnactivatedSubstat}
                onChange={(e) =>
                  onChange(index, { key, value }, e.target.checked)
                }
                disabled={level > 0}
              />
            }
          />
        )}
      </Box>
      {!!error && (
        <Typography variant="caption" color="var(--artifact-editor-error)">
          {error}
        </Typography>
      )}
      {active && !!key && (
        <Box>
          <SliderWrapper
            value={value}
            marks={marks}
            setValue={(v) =>
              setSubstat(
                index,
                { key, value: (v as number) ?? 0 },
                isUnactivatedSubstat
              )
            }
            disabled={!key || (isUnactivatedSubstat && index === 3)}
            initialRollValues={initialRollValues}
            initialValue={initialValue}
            unit={unit}
            setInitialValue={(v) => setInitialSubstatValue(index, v)}
          />
        </Box>
      )}
    </Box>
  )
}

function SliderWrapper({
  value,
  setValue,
  marks,
  disabled = false,
  initialRollValues = [],
  initialValue,
  unit,
  setInitialValue,
}: {
  value: number
  setValue: (v: number) => void
  marks: Array<{ value: number }>
  disabled: boolean
  initialRollValues?: number[]
  initialValue?: number
  unit?: Unit
  setInitialValue?: (v: number | undefined) => void
}) {
  const [innerValue, setinnerValue] = useState(value)
  useEffect(() => setinnerValue(value), [value])
  const max = marks[marks.length - 1]?.value ?? 0
  return (
    <Box sx={{ position: 'relative' }}>
      <Slider
        value={innerValue}
        step={null}
        disabled={disabled}
        sx={{
          '&:not(.Mui-disabled)': { color: 'var(--artifact-editor-accent)' },
          '& .MuiSlider-rail': { bgcolor: '#536580', opacity: 1 },
          '& .MuiSlider-mark': { display: 'none' },
          '& .MuiSlider-markLabel': { display: 'none' },
          '& .MuiSlider-track': { border: 'none' },
        }}
        marks={marks}
        min={0}
        max={max}
        onChange={(_e, v) => setinnerValue(v as number)}
        onChangeCommitted={(_e, v) => setValue(v as number)}
        valueLabelDisplay="auto"
      />
      {!disabled && !!initialRollValues.length && max > 0 && (
        <InitialValueSlider
          initialRollValues={initialRollValues}
          initialValue={initialValue}
          unit={unit}
          max={max}
          setInitialValue={setInitialValue}
        />
      )}
    </Box>
  )
}

// An invisible slider layered on top of the substat slider. Only its thumb is
// shown, so the user can drag it to the first-roll dots to record/save the
// substat's `initialValue`. When no initial value is set the thumb is parked
// (grayed) at the minimum; dragging it back there clears the value again.
function InitialValueSlider({
  initialRollValues,
  initialValue,
  unit,
  max,
  setInitialValue,
}: {
  initialRollValues: number[]
  initialValue?: number
  unit?: Unit
  max: number
  setInitialValue?: (v: number | undefined) => void
}) {
  const { t } = useTranslation('artifact')
  const marks = useMemo(
    () => [{ value: 0 }, ...initialRollValues.map((v) => ({ value: v }))],
    [initialRollValues]
  )
  const defined = initialValue !== undefined
  const [innerValue, setInnerValue] = useState(initialValue ?? 0)
  useEffect(() => setInnerValue(initialValue ?? 0), [initialValue])
  return (
    <Slider
      value={innerValue}
      step={null}
      marks={marks}
      min={0}
      max={max}
      aria-label={t('editor.substat.initialRoll')}
      valueLabelDisplay="auto"
      valueLabelFormat={(v) => (v ? artDisplayValue(v, unit ?? '') : '—')}
      onChange={(_e, v) => setInnerValue(v as number)}
      onChangeCommitted={(_e, v) =>
        setInitialValue?.((v as number) === 0 ? undefined : (v as number))
      }
      sx={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        // Let clicks fall through to the substat slider underneath; only the
        // thumb itself stays interactive.
        pointerEvents: 'none',
        '& .MuiSlider-rail, & .MuiSlider-track, & .MuiSlider-mark': {
          display: 'none',
        },
        // Small diamond thumb. The diamond is drawn on a rotated ::before so it
        // can carry a real outline (a border on a clip-path'd thumb would be
        // clipped away), while the thumb keeps its centering transform.
        '& .MuiSlider-thumb': {
          pointerEvents: 'auto',
          width: 12,
          height: 12,
          backgroundColor: 'transparent',
          boxShadow: 'none',
          '&:hover, &.Mui-focusVisible, &.Mui-active': { boxShadow: 'none' },
          '&::before': {
            content: '""',
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: 9,
            height: 9,
            // Reset the thumb's inherited 50% radius, otherwise the rotated
            // square renders as a circle.
            borderRadius: 0,
            transform: 'translate(-50%, -50%) rotate(45deg)',
            boxShadow: 'none',
            border: '1px solid',
            borderColor: (theme) => theme.palette.common.black,
            backgroundColor: (theme) =>
              defined ? theme.palette.primary.main : theme.palette.grey[500],
          },
        },
      }}
    />
  )
}
