import {
  useDataEntryBase,
  useDataManagerEntries,
} from '@genshin-optimizer/common/database-ui'
import { CardThemed, ModalWrapper } from '@genshin-optimizer/common/ui'
import { arrayMove, objPathValue } from '@genshin-optimizer/common/util'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import {
  CharacterContext,
  TeamCharacterContext,
  useDatabase,
  useTeam,
} from '@genshin-optimizer/gi/db-ui'
import { DataContext, NodeFieldDisplayText } from '@genshin-optimizer/gi/ui'
import type { CalcResult } from '@genshin-optimizer/gi/uidata'
import AddIcon from '@mui/icons-material/Add'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import DeleteIcon from '@mui/icons-material/Delete'
import DragIndicatorIcon from '@mui/icons-material/DragIndicator'
import EditIcon from '@mui/icons-material/Edit'
import {
  Box,
  Button,
  CardContent,
  CardHeader,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  IconButton,
  TextField,
  Typography,
} from '@mui/material'
import { useContext, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type {
  TeamDpsCharacterRules,
  TeamDpsKind,
  TeamDpsRuleEntry,
} from '../TeamDps/actionRules'
import {
  selectedActionPreset,
  emptyCharacterRules,
  recommendedTeamDpsRules,
  segmentsOf,
  teamDpsKinds,
} from '../TeamDps/actionRules'
import { TargetSelectorModal } from './Tabs/TabOptimize/Components/TargetSelectorModal'

const fmt = (n: number) =>
  n >= 1000
    ? n.toLocaleString(undefined, { maximumFractionDigits: 0 })
    : n.toFixed(2)

const kindLabelKey: Record<TeamDpsKind, string> = {
  A: 'actionBreakdown.kindA',
  Z: 'actionBreakdown.kindZ',
  E: 'actionBreakdown.kindE',
  Q: 'actionBreakdown.kindQ',
}

function entryNode(data: { getDisplay: () => any }, entry: TeamDpsRuleEntry) {
  return objPathValue(data.getDisplay() as any, [entry.section, entry.key]) as
    | CalcResult
    | undefined
}

export default function ActionBreakdownCard() {
  const { t } = useTranslation('page_team')
  const { character } = useContext(CharacterContext)
  const { data } = useContext(DataContext)
  const database = useDatabase()
  const displayTool = useDataEntryBase(database.displayTool)
  const { teamId } = useContext(TeamCharacterContext)
  const team = useTeam(teamId)!
  const teams = useDataManagerEntries(database.teams)
  const key = character.key
  const presets = displayTool.actionPresets[key] ?? []
  const selected = selectedActionPreset(displayTool, team.dps, key)
  const rules = selected.rules
  const defaultName =
    displayTool.defaultActionPresetNames[key] ??
    t('actionBreakdown.defaultPreset')
  const [editor, setEditor] = useState<'create' | 'copy' | 'edit'>()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const sharedTeams = teams.filter(
    ([id, other]) =>
      id !== teamId &&
      other.loadoutData.some(
        (slot) => slot && database.teamChars.get(slot.teamCharId)?.key === key
      ) &&
      selectedActionPreset(displayTool, other.dps, key).id === selected.id
  )

  const selectPreset = (id: string) => {
    database.teams.set(teamId, (current) => {
      current.dps.actionPresetIds ??= {}
      if (id) current.dps.actionPresetIds[key] = id
      else delete current.dps.actionPresetIds[key]
    })
  }

  const savePresets = (next: typeof presets) =>
    database.displayTool.set({
      actionPresets: { ...displayTool.actionPresets, [key]: next },
    })

  const saveRules = (next: TeamDpsCharacterRules, name: string) => {
    if (editor !== 'edit') {
      const id = Date.now().toString(36)
      if (savePresets([...presets, { id, name, rules: next }])) selectPreset(id)
    } else if (selected.id) {
      savePresets(
        presets.map((preset) =>
          preset.id === selected.id ? { ...preset, name, rules: next } : preset
        )
      )
    } else {
      database.displayTool.set({
        defaultActionPresetNames: {
          ...displayTool.defaultActionPresetNames,
          [key]: name,
        },
        actionRules: { ...displayTool.actionRules, [key]: next },
      })
    }
    setEditor(undefined)
  }

  const hasAny =
    !!rules && teamDpsKinds.some((k) => segmentsOf(rules, k).length)

  return (
    <CardThemed>
      <CardHeader
        title={t('actionBreakdown.title')}
        subheader={t('actionBreakdown.hint')}
        slotProps={{ title: { variant: 'h6' } }}
      />
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 1,
          alignItems: 'center',
          px: 2,
          pb: 2,
        }}
      >
        <TextField
          select
          size="small"
          label={t('actionBreakdown.teamPreset')}
          value={selected.id || 'default'}
          onChange={(event) =>
            selectPreset(
              event.target.value === 'default' ? '' : event.target.value
            )
          }
          sx={{ width: { xs: '100%', sm: 260 } }}
        >
          <MenuItem value="default">{defaultName}</MenuItem>
          {presets.map(({ id, name }) => (
            <MenuItem key={id} value={id}>
              {name}
            </MenuItem>
          ))}
        </TextField>
        <Button
          variant="contained"
          startIcon={<EditIcon />}
          onClick={() => setEditor('edit')}
        >
          {t('actionBreakdown.editRules')}
        </Button>
        <Button
          startIcon={<ContentCopyIcon />}
          onClick={() => setEditor('copy')}
        >
          {t('actionBreakdown.copyPreset')}
        </Button>
        <Button startIcon={<AddIcon />} onClick={() => setEditor('create')}>
          {t('actionBreakdown.newPreset')}
        </Button>
        {!!selected.id && (
          <Button
            color="error"
            startIcon={<DeleteIcon />}
            onClick={() => setConfirmDelete(true)}
          >
            {t('actionBreakdown.deletePreset')}
          </Button>
        )}
      </Box>
      <Divider />
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {!hasAny ? (
          <Typography color="textSecondary">
            {t('actionBreakdown.empty')}
          </Typography>
        ) : (
          teamDpsKinds.map((kind) => {
            const segments = segmentsOf(rules, kind)
            if (!segments.length) return null
            return (
              <Box key={kind}>
                <Typography color="primary" sx={{ fontWeight: 600 }}>
                  {t(kindLabelKey[kind])}
                </Typography>
                {segments.map((segment) => (
                  <Box key={segment} sx={{ pl: 1, pt: 0.5 }}>
                    <Typography variant="body2" color="textSecondary">
                      {`${t(kindLabelKey[kind])} · ${segment}`}
                    </Typography>
                    {rules[kind][segment].map((entry, index) => {
                      const n = entryNode(data, entry)
                      return (
                        <Box
                          key={index}
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            flexWrap: 'wrap',
                          }}
                        >
                          {n ? (
                            <NodeFieldDisplayText node={n} />
                          ) : (
                            <Typography>
                              {`${entry.section}/${entry.key}`}
                            </Typography>
                          )}
                          <Typography variant="body2" color="textSecondary">
                            {t('actionBreakdown.perHit', {
                              value: fmt(n?.value ?? 0),
                            })}
                            {entry.hits > 1
                              ? ` ${t('actionBreakdown.hits', { hits: entry.hits })}`
                              : ''}
                            {entry.hits > 1
                              ? ` · ${t('actionBreakdown.subtotal', {
                                  value: fmt((n?.value ?? 0) * entry.hits),
                                })}`
                              : ''}
                          </Typography>
                        </Box>
                      )
                    })}
                  </Box>
                ))}
              </Box>
            )
          })
        )}
      </CardContent>
      {editor && (
        <ActionRulesModal
          characterKey={key}
          rules={editor === 'create' ? undefined : rules}
          initialName={editor === 'edit' ? selected.name || defaultName : ''}
          takenNames={[
            ...(editor === 'edit' && !selected.id ? [] : [defaultName]),
            ...presets
              .filter(({ id }) => editor !== 'edit' || id !== selected.id)
              .map(({ name }) => name),
          ]}
          sharedCount={editor === 'edit' ? sharedTeams.length : 0}
          onClose={() => setEditor(undefined)}
          onSave={saveRules}
        />
      )}
      <Dialog open={confirmDelete} onClose={() => setConfirmDelete(false)}>
        <DialogTitle>{t('actionBreakdown.deletePreset')}</DialogTitle>
        <DialogContent>
          {sharedTeams.length
            ? t('actionBreakdown.inUse', {
                teams: sharedTeams.map(([, other]) => other.name).join(', '),
              })
            : t('actionBreakdown.confirmDelete', {
                name: selected.name,
                defaultName,
              })}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDelete(false)}>
            {t('actionBreakdown.cancel')}
          </Button>
          {!sharedTeams.length && (
            <Button
              color="error"
              onClick={() => {
                selectPreset('')
                savePresets(presets.filter(({ id }) => id !== selected.id))
                setConfirmDelete(false)
              }}
            >
              {t('actionBreakdown.deletePreset')}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </CardThemed>
  )
}

function ActionRulesModal({
  characterKey,
  rules,
  initialName,
  takenNames,
  sharedCount,
  onClose,
  onSave,
}: {
  characterKey: CharacterKey
  initialName: string
  takenNames: string[]
  sharedCount: number
  rules?: TeamDpsCharacterRules
  onClose: () => void
  onSave: (rules: TeamDpsCharacterRules, name: string) => void
}) {
  const { t } = useTranslation('page_team')
  const { data } = useContext(DataContext)
  const [name, setName] = useState(initialName)
  const duplicate = takenNames.includes(name.trim())
  const [draft, setDraft] = useState<TeamDpsCharacterRules>(() =>
    rules
      ? (JSON.parse(JSON.stringify(rules)) as TeamDpsCharacterRules)
      : emptyCharacterRules()
  )
  const [picker, setPicker] = useState<
    { kind: TeamDpsKind; segment: string; entryIndex: number } | undefined
  >(undefined)

  const setEntries = (
    kind: TeamDpsKind,
    segment: string,
    entries: TeamDpsRuleEntry[]
  ) =>
    setDraft((d) => ({
      ...d,
      [kind]: { ...d[kind], [segment]: entries },
    }))

  const addSegment = (kind: TeamDpsKind) => {
    const segments = segmentsOf(draft, kind)
    const next = segments.length
      ? String(Number(segments[segments.length - 1]) + 1)
      : '1'
    setDraft((d) => ({ ...d, [kind]: { ...d[kind], [next]: [] } }))
    setPicker({ kind, segment: next, entryIndex: 0 })
  }

  const removeSegment = (kind: TeamDpsKind, segment: string) =>
    setDraft((d) => {
      const next = { ...d[kind] }
      delete next[segment]
      return { ...d, [kind]: next }
    })

  const save = () => {
    const cleaned = emptyCharacterRules()
    for (const kind of teamDpsKinds)
      for (const segment of segmentsOf(draft, kind)) {
        const entries = draft[kind][segment].filter(
          (e) => e && e.section && e.key
        )
        if (entries.length) cleaned[kind][segment] = entries
      }
    onSave(cleaned, name.trim())
  }

  return (
    <ModalWrapper open onClose={onClose}>
      <>
        <CardThemed
          sx={{
            width: 'min(900px, 95vw)',
            maxHeight: '90vh',
            overflow: 'auto',
          }}
        >
          <CardHeader
            title={t('actionBreakdown.editorTitle')}
            subheader={t('actionBreakdown.editorHint')}
            slotProps={{ title: { variant: 'h6' } }}
          />
          <Divider />
          <CardContent
            sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
          >
            <TextField
              label={t('actionBreakdown.presetName')}
              size="small"
              autoFocus
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              error={duplicate}
              helperText={
                duplicate ? t('actionBreakdown.duplicateName') : undefined
              }
            />
            {sharedCount > 0 && (
              <Typography variant="body2" color="warning.main">
                {t('actionBreakdown.shared', { count: sharedCount })}
              </Typography>
            )}
            {teamDpsKinds.map((kind) => (
              <CardThemed bgt="light" key={kind}>
                <CardContent
                  sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                    }}
                  >
                    <Typography sx={{ fontWeight: 600, flexGrow: 1 }}>
                      {t(kindLabelKey[kind])}
                    </Typography>
                    <Button
                      size="small"
                      startIcon={<AddIcon />}
                      onClick={() => addSegment(kind)}
                    >
                      {t('actionBreakdown.addSegment')}
                    </Button>
                  </Box>
                  {!segmentsOf(draft, kind).length && (
                    <Typography variant="body2" color="textSecondary">
                      {t('actionBreakdown.noSegment')}
                    </Typography>
                  )}
                  {segmentsOf(draft, kind).map((segment) => (
                    <Box key={segment}>
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1,
                        }}
                      >
                        <Chip
                          size="small"
                          label={`${t(kindLabelKey[kind])} · ${segment}`}
                        />
                        <Box sx={{ flexGrow: 1 }} />
                        <IconButton
                          size="small"
                          onClick={() => removeSegment(kind, segment)}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Box>
                      <DamageEntryList
                        entries={draft[kind][segment]}
                        onChange={(entries) =>
                          setEntries(kind, segment, entries)
                        }
                      >
                        {(entry, entryIndex) => {
                          const n = entryNode(data, entry)
                          return (
                            <>
                              <Button
                                variant="outlined"
                                color="neutral200"
                                sx={{
                                  flexGrow: 1,
                                  justifyContent: 'flex-start',
                                  textTransform: 'none',
                                }}
                                onClick={() =>
                                  setPicker({ kind, segment, entryIndex })
                                }
                              >
                                {n ? (
                                  <NodeFieldDisplayText node={n} />
                                ) : (
                                  t('teamDps.pickTarget')
                                )}
                              </Button>
                              <TextField
                                type="number"
                                size="small"
                                label={t('teamDps.hits')}
                                value={entry.hits}
                                sx={{ width: 110 }}
                                slotProps={{ htmlInput: { min: 1, step: 1 } }}
                                onChange={(e) => {
                                  const hits = Math.max(
                                    1,
                                    Math.round(Number(e.target.value) || 1)
                                  )
                                  setEntries(
                                    kind,
                                    segment,
                                    draft[kind][segment].map((en, ei) =>
                                      ei === entryIndex ? { ...en, hits } : en
                                    )
                                  )
                                }}
                              />
                              <IconButton
                                onClick={() =>
                                  setEntries(
                                    kind,
                                    segment,
                                    draft[kind][segment].filter(
                                      (_, ei) => ei !== entryIndex
                                    )
                                  )
                                }
                              >
                                <DeleteIcon />
                              </IconButton>
                            </>
                          )
                        }}
                      </DamageEntryList>
                      <Box>
                        <Button
                          startIcon={<AddIcon />}
                          size="small"
                          onClick={() =>
                            setPicker({
                              kind,
                              segment,
                              entryIndex: draft[kind][segment].length,
                            })
                          }
                        >
                          {t('actionBreakdown.addEntry')}
                        </Button>
                      </Box>
                    </Box>
                  ))}
                </CardContent>
              </CardThemed>
            ))}

            <Divider />
            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
              {!!recommendedTeamDpsRules[characterKey] && (
                <Button
                  onClick={() =>
                    setDraft(
                      JSON.parse(
                        JSON.stringify(recommendedTeamDpsRules[characterKey])
                      ) as TeamDpsCharacterRules
                    )
                  }
                >
                  {t('actionBreakdown.loadRecommended')}
                </Button>
              )}
              <Button onClick={() => setDraft(emptyCharacterRules())}>
                {t('actionBreakdown.clearRules')}
              </Button>
              <Button onClick={onClose}>{t('actionBreakdown.cancel')}</Button>
              <Button
                variant="contained"
                disabled={!name.trim() || duplicate}
                onClick={save}
              >
                {t('actionBreakdown.save')}
              </Button>
            </Box>
          </CardContent>
        </CardThemed>
        {picker && (
          <DataContext.Provider
            value={{ data, teamData: {} as never, compareData: undefined }}
          >
            <TargetSelectorModal
              show
              onClose={() => setPicker(undefined)}
              excludeSections={[
                'basic',
                'character',
                'bonusStats',
                'teamBuff',
                'custom',
                'moonsign',
              ]}
              excludeHeal
              flatOnly
              nodeFilter={(n) => {
                const unit = n.info?.unit
                if (unit === 's') return false
                return (
                  !!n.info?.variant &&
                  n.info.variant !== 'heal' &&
                  n.info.variant !== 'invalid'
                )
              }}
              setTarget={(target) => {
                const nextEntry: TeamDpsRuleEntry = {
                  section: target[0],
                  key: target[1],
                  hits: 1,
                }
                setDraft((d) => {
                  const entries = [...(d[picker.kind][picker.segment] ?? [])]
                  entries[picker.entryIndex] = nextEntry
                  return {
                    ...d,
                    [picker.kind]: {
                      ...d[picker.kind],
                      [picker.segment]: entries,
                    },
                  }
                })
                setPicker(undefined)
              }}
            />
          </DataContext.Provider>
        )}
      </>
    </ModalWrapper>
  )
}

function DamageEntryList({
  entries,
  onChange,
  children,
}: {
  entries: TeamDpsRuleEntry[]
  onChange: (entries: TeamDpsRuleEntry[]) => void
  children: (entry: TeamDpsRuleEntry, index: number) => React.ReactNode
}) {
  const { t } = useTranslation('page_team')
  const handles = useRef<(HTMLButtonElement | null)[]>([])
  const [drag, setDrag] = useState<{ from: number; to: number }>()
  const preview = drag ? arrayMove([...entries], drag.from, drag.to) : entries
  const label = t('actionBreakdown.reorderEntry')

  return (
    <Box>
      {preview.map((entry, index) => (
        <Box
          key={index}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            mt: 0.5,
            borderRadius: 1,
            bgcolor: drag?.to === index ? 'action.selected' : undefined,
            userSelect: drag ? 'none' : undefined,
          }}
        >
          <IconButton
            size="small"
            ref={(button: HTMLButtonElement | null) => {
              handles.current[index] = button
            }}
            aria-label={label}
            title={label}
            disabled={entries.length < 2}
            sx={{ touchAction: 'none', cursor: drag ? 'grabbing' : 'grab' }}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0) return
              event.currentTarget.setPointerCapture(event.pointerId)
              setDrag({ from: index, to: index })
            }}
            onPointerMove={(event) => {
              if (
                !drag ||
                !event.currentTarget.hasPointerCapture(event.pointerId)
              )
                return
              let to = drag.to
              let closest = Infinity
              handles.current.forEach((handle, position) => {
                if (!handle) return
                const { top, height } = handle.getBoundingClientRect()
                const distance = Math.abs(event.clientY - (top + height / 2))
                if (distance < closest) {
                  closest = distance
                  to = position
                }
              })
              if (to !== drag.to) setDrag({ ...drag, to })
            }}
            onPointerUp={(event) => {
              if (
                !drag ||
                !event.currentTarget.hasPointerCapture(event.pointerId)
              )
                return
              if (drag.from !== drag.to) onChange(preview)
              setDrag(undefined)
            }}
            onLostPointerCapture={() => setDrag(undefined)}
            onKeyDown={(event) => {
              if (drag || !['ArrowUp', 'ArrowDown'].includes(event.key)) return
              event.preventDefault()
              const to = index + (event.key === 'ArrowUp' ? -1 : 1)
              if (to < 0 || to >= entries.length) return
              onChange(arrayMove([...entries], index, to))
              handles.current[to]?.focus()
            }}
          >
            <DragIndicatorIcon fontSize="small" />
          </IconButton>
          {children(entry, index)}
        </Box>
      ))}
    </Box>
  )
}
