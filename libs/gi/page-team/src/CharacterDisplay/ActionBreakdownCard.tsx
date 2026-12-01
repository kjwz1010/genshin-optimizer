import { useDataEntryBase } from '@genshin-optimizer/common/database-ui'
import { CardThemed, ModalWrapper } from '@genshin-optimizer/common/ui'
import { objPathValue } from '@genshin-optimizer/common/util'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { CharacterContext, useDatabase } from '@genshin-optimizer/gi/db-ui'
import { DataContext, NodeFieldDisplayText } from '@genshin-optimizer/gi/ui'
import type { CalcResult } from '@genshin-optimizer/gi/uidata'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import {
  Box,
  Button,
  CardContent,
  CardHeader,
  Chip,
  Divider,
  IconButton,
  TextField,
  Typography,
} from '@mui/material'
import { useContext, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type {
  ActionRulesStore,
  TeamDpsCharacterRules,
  TeamDpsKind,
  TeamDpsRuleEntry,
} from '../TeamDps/actionRules'
import {
  effectiveCharacterRules,
  emptyCharacterRules,
  nextActionRulesStore,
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
  const store = (displayTool.actionRules ?? {}) as ActionRulesStore
  const [version, setVersion] = useState(0)
  const [editorOpen, setEditorOpen] = useState(false)
  const rules = useMemo(
    () => effectiveCharacterRules(store, character.key),
    // biome-ignore lint/correctness/useExhaustiveDependencies: version forces refresh after saving
    [store, character.key, version]
  )

  const hasAny =
    !!rules && teamDpsKinds.some((k) => segmentsOf(rules, k).length)

  return (
    <CardThemed>
      <CardHeader
        title={t('actionBreakdown.title')}
        subheader={t('actionBreakdown.hint')}
        action={
          <Button startIcon={<EditIcon />} onClick={() => setEditorOpen(true)}>
            {t('actionBreakdown.editRules')}
          </Button>
        }
        slotProps={{ title: { variant: 'h6' } }}
      />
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
      {editorOpen && (
        <ActionRulesModal
          characterKey={character.key}
          rules={rules}
          onClose={() => setEditorOpen(false)}
          onSave={(next) => {
            database.displayTool.set({
              actionRules: nextActionRulesStore(store, character.key, next),
            })
            setEditorOpen(false)
            setVersion((v) => v + 1)
          }}
        />
      )}
    </CardThemed>
  )
}

function ActionRulesModal({
  characterKey,
  rules,
  onClose,
  onSave,
}: {
  characterKey: CharacterKey
  rules?: TeamDpsCharacterRules
  onClose: () => void
  onSave: (rules: TeamDpsCharacterRules) => void
}) {
  const { t } = useTranslation('page_team')
  const { data } = useContext(DataContext)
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
    onSave(cleaned)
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
                      {draft[kind][segment].map((entry, entryIndex) => {
                        const n = entryNode(data, entry)
                        return (
                          <Box
                            key={entryIndex}
                            sx={{
                              display: 'flex',
                              gap: 1,
                              alignItems: 'center',
                              mt: 0.5,
                            }}
                          >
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
                          </Box>
                        )
                      })}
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
              <Button variant="contained" onClick={save}>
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
