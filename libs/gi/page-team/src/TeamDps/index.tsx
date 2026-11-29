import { useDataEntryBase } from '@genshin-optimizer/common/database-ui'
import { CardThemed } from '@genshin-optimizer/common/ui'
import { objPathValue } from '@genshin-optimizer/common/util'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type { TeamDpsConfig } from '@genshin-optimizer/gi/db'
import { defTeamDpsConfig } from '@genshin-optimizer/gi/db'
import { useDatabase, useDBMeta, useTeam } from '@genshin-optimizer/gi/db-ui'
import { CharacterName, NodeFieldDisplayText } from '@genshin-optimizer/gi/ui'
import type { TeamData } from '@genshin-optimizer/gi/ui'
import type { CalcResult } from '@genshin-optimizer/gi/uidata'
import InsightsIcon from '@mui/icons-material/Insights'
import {
  Box,
  Button,
  CardContent,
  CardHeader,
  Divider,
  Grid,
  TextField,
  Typography,
} from '@mui/material'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ActionRulesStore } from './actionRules'
import { effectiveCharacterRules, parseActionToken } from './actionRules'

const fmt = (n: number) =>
  n >= 1000
    ? n.toLocaleString(undefined, { maximumFractionDigits: 0 })
    : n.toFixed(2)

export default function TeamDps({
  teamId,
  teamData,
}: {
  teamId: string
  teamData?: TeamData
}) {
  const { t, i18n } = useTranslation('page_team')
  const database = useDatabase()
  const displayTool = useDataEntryBase(database.displayTool)
  const actionRulesStore = (displayTool.actionRules ?? {}) as ActionRulesStore
  const { gender } = useDBMeta()
  const team = useTeam(teamId)!
  const dps = team.dps ?? defTeamDpsConfig()
  const [parseText, setParseText] = useState(dps.rotationText ?? '')
  const [parseSkipped, setParseSkipped] = useState<string[]>([])

  useEffect(() => {
    setParseText(team.dps?.rotationText ?? '')
    setParseSkipped([])
    // biome-ignore lint/correctness/useExhaustiveDependencies: reset only when switching teams
  }, [teamId])

  const members = useMemo(
    () =>
      team.loadoutData
        .map((loadoutDatum) => {
          if (!loadoutDatum) return undefined
          const teamChar = database.teamChars.get(loadoutDatum.teamCharId)
          if (!teamChar) return undefined
          return { teamCharId: loadoutDatum.teamCharId, key: teamChar.key }
        })
        .filter((m): m is { teamCharId: string; key: CharacterKey } => !!m),
    [team.loadoutData, database]
  )

  const memberKey = (teamCharId: string) =>
    members.find((m) => m.teamCharId === teamCharId)?.key

  const stepNode = (step: TeamDpsConfig['rotation'][number]) => {
    const key = memberKey(step.teamCharId)
    const data = key ? teamData?.[key]?.target : undefined
    if (!data || !step.target?.length) return undefined
    return objPathValue(data.getDisplay(), step.target) as
      | CalcResult
      | undefined
  }

  const updateDps = (recipe: (config: TeamDpsConfig) => void) =>
    database.teams.set(teamId, (team) => {
      const config = team.dps ?? defTeamDpsConfig()
      recipe(config)
      team.dps = config
    })

  const handleParseRotation = () => {
    const nameMap = new Map<string, (typeof members)[number]>()
    for (const m of members) {
      nameMap.set(m.teamCharId, m)
      nameMap.set(m.key, m)
      nameMap.set(i18n.t(`charNames_gen:${m.key}`), m)
    }
    const expanded: TeamDpsConfig['rotation'] = []
    const skipped: string[] = []
    const fullRe =
      /^(.+?)\s*[:：\s]\s*([A-Za-z]+[0-9]{0,2}|重击|普攻)\s*(?:[×xX*]\s*(\d+))?$/
    const actionRe = /^([A-Za-z]+[0-9]{0,2}|重击|普攻)\s*(?:[×xX*]\s*(\d+))?$/
    for (const line of parseText.split(/\n/)) {
      // A comma-separated run inherits the character name from the segment before it
      let lineName: string | undefined
      for (const raw of line.split(/[，,;；、]+/)) {
        const item = raw.trim()
        if (!item) continue
        const full = item.match(fullRe)
        let name = lineName
        let action: string
        let countStr: string | undefined
        if (full) {
          name = full[1].trim()
          action = full[2]
          countStr = full[3]
          if (nameMap.has(name)) lineName = name
        } else {
          const bare = item.match(actionRe)
          if (!bare) {
            skipped.push(item)
            continue
          }
          action = bare[1]
          countStr = bare[2]
        }
        const member = name ? nameMap.get(name) : undefined
        if (!member) {
          skipped.push(item)
          continue
        }
        const count = Math.max(1, Number(countStr ?? 1))
        const target = parseActionToken(action)
        const rules = effectiveCharacterRules(actionRulesStore, member.key)
        const entries =
          target && rules ? rules[target.kind]?.[target.segment] : undefined
        if (!entries?.length) {
          skipped.push(`${name}:${action}`)
          continue
        }
        for (let i = 0; i < count; i++)
          for (const entry of entries)
            expanded.push({
              teamCharId: member.teamCharId,
              target: [entry.section, entry.key],
              hits: entry.hits,
            })
      }
    }
    if (!expanded.length) {
      setParseSkipped(skipped.length ? skipped : [t('teamDps.parseEmpty')])
      updateDps((config) => {
        config.rotationText = parseText
      })
      return
    }
    const merged = new Map<string, TeamDpsConfig['rotation'][number]>()
    for (const step of expanded) {
      const mergeKey = `${step.teamCharId}|${step.target.join('/')}`
      const cur = merged.get(mergeKey)
      if (cur) cur.hits += step.hits
      else merged.set(mergeKey, { ...step, target: [...step.target] })
    }
    setParseSkipped(skipped)
    updateDps((config) => {
      config.rotation = [...merged.values()]
      config.rotationText = parseText
    })
  }

  const stepDamage = (step: TeamDpsConfig['rotation'][number]) => {
    const node = stepNode(step)
    return (node?.value ?? 0) * step.hits
  }

  const perRound = dps.rotation.reduce(
    (sum, step) =>
      sum + (Number.isFinite(stepDamage(step)) ? stepDamage(step) : 0),
    0
  )
  const roundTime = dps.roundTime > 0 ? dps.roundTime : 1
  const duration = dps.duration > 0 ? dps.duration : 0
  const dpsValue = perRound / roundTime
  const totalDamage = dpsValue * duration

  const perMemberMap = new Map<CharacterKey, number>()
  for (const step of dps.rotation) {
    const key = memberKey(step.teamCharId)
    if (!key) continue
    perMemberMap.set(key, (perMemberMap.get(key) ?? 0) + stepDamage(step))
  }
  const perMember = [...perMemberMap.entries()]

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, p: 1 }}>
      <CardThemed>
        <CardHeader
          avatar={<InsightsIcon fontSize="large" />}
          title={t('teamDps.title')}
          subheader={t('teamDps.notes')}
          slotProps={{ title: { variant: 'h6' } }}
        />
        <Divider />
        <CardContent sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
          <TextField
            type="number"
            size="small"
            label={t('teamDps.roundTime')}
            value={dps.roundTime}
            sx={{ width: 160 }}
            slotProps={{ htmlInput: { min: 1, step: 1 } }}
            onChange={(e) =>
              updateDps((config) => {
                config.roundTime = Math.max(1, Number(e.target.value) || 1)
              })
            }
          />
          <TextField
            type="number"
            size="small"
            label={t('teamDps.duration')}
            value={dps.duration}
            sx={{ width: 160 }}
            slotProps={{ htmlInput: { min: 1, step: 1 } }}
            onChange={(e) =>
              updateDps((config) => {
                config.duration = Math.max(1, Number(e.target.value) || 1)
              })
            }
          />
        </CardContent>
      </CardThemed>

      <CardThemed>
        <CardHeader
          title={t('teamDps.parseTitle')}
          subheader={t('teamDps.parseHint')}
          slotProps={{ title: { variant: 'h6' } }}
        />
        <Divider />
        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <TextField
            multiline
            minRows={3}
            fullWidth
            placeholder={t('teamDps.parsePlaceholder')}
            value={parseText}
            onChange={(e) => setParseText(e.target.value)}
            onBlur={() => {
              if (parseText === (dps.rotationText ?? '')) return
              updateDps((config) => {
                config.rotationText = parseText
              })
            }}
          />
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <Button variant="contained" onClick={handleParseRotation}>
              {t('teamDps.parseBtn')}
            </Button>
            {!!parseSkipped.length && (
              <Typography color="warning.main">
                {t('teamDps.parseSkipped', { list: parseSkipped.join('、') })}
              </Typography>
            )}
          </Box>
        </CardContent>
      </CardThemed>

      <CardThemed>
        <CardHeader
          title={t('teamDps.rotation')}
          subheader={t('teamDps.rotationHint')}
          slotProps={{ title: { variant: 'h6' } }}
        />
        <Divider />
        <CardContent>
          {!dps.rotation.length && (
            <Typography color="text.secondary">{t('teamDps.empty')}</Typography>
          )}
          {dps.rotation.map((step, index) => {
            const key = memberKey(step.teamCharId)
            const node = stepNode(step)
            return (
              <Box
                key={index}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  mb: 1,
                  flexWrap: 'wrap',
                }}
              >
                {key && <CharacterName characterKey={key} gender={gender} />}
                {node ? (
                  <NodeFieldDisplayText node={node} />
                ) : (
                  <Typography color="text.secondary">
                    {step.target?.length
                      ? t('teamDps.missingEntry')
                      : t('teamDps.emptyStep')}
                  </Typography>
                )}
                <Typography variant="body2" color="text.secondary">
                  {t('actionBreakdown.hits', { hits: step.hits })}
                </Typography>
                <Box sx={{ flexGrow: 1 }} />
                <Typography>
                  <b>{fmt(stepDamage(step))}</b>
                </Typography>
              </Box>
            )
          })}
        </CardContent>
      </CardThemed>

      <CardThemed>
        <CardHeader
          title={t('teamDps.result')}
          slotProps={{ title: { variant: 'h6' } }}
        />
        <Divider />
        <CardContent>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Typography color="text.secondary">
                {t('teamDps.perRound')}
              </Typography>
              <Typography variant="h4">
                <b>{fmt(perRound)}</b>
              </Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Typography color="text.secondary">{t('teamDps.dps')}</Typography>
              <Typography variant="h4" color="success.main">
                <b>{fmt(dpsValue)}</b>
              </Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Typography color="text.secondary">
                {t('teamDps.totalDamage', { seconds: duration })}
              </Typography>
              <Typography variant="h4">
                <b>{fmt(totalDamage)}</b>
              </Typography>
            </Grid>
          </Grid>
          {!!perMember.length && (
            <>
              <Divider sx={{ my: 2 }} />
              <Typography color="text.secondary" gutterBottom>
                {t('teamDps.byCharacter')}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                {perMember.map(([key, value]) => (
                  <Box key={key} sx={{ display: 'flex', gap: 1 }}>
                    <CharacterName characterKey={key} gender={gender} />
                    <b>{fmt(value)}</b>
                  </Box>
                ))}
              </Box>
            </>
          )}
        </CardContent>
      </CardThemed>
    </Box>
  )
}
