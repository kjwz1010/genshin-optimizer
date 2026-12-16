import { useDataEntryBase } from '@genshin-optimizer/common/database-ui'
import { CardThemed } from '@genshin-optimizer/common/ui'
import { objPathValue } from '@genshin-optimizer/common/util'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type { TeamDpsConfig } from '@genshin-optimizer/gi/db'
import { defTeamDpsConfig } from '@genshin-optimizer/gi/db'
import { useDatabase, useDBMeta, useTeam } from '@genshin-optimizer/gi/db-ui'
import { getCharEle } from '@genshin-optimizer/gi/stats'
import type { TeamData } from '@genshin-optimizer/gi/ui'
import { CharacterName, NodeFieldDisplayText } from '@genshin-optimizer/gi/ui'
import type { CalcResult } from '@genshin-optimizer/gi/uidata'
import InsightsIcon from '@mui/icons-material/Insights'
import {
  Box,
  Button,
  CardContent,
  CardHeader,
  Chip,
  TextField,
  Typography,
  useTheme,
} from '@mui/material'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TeamDpsCharacterRules } from './actionRules'
import { parseActionToken, selectedActionPreset } from './actionRules'

export default function TeamDps({
  teamId,
  teamData,
}: {
  teamId: string
  teamData?: TeamData
}) {
  const { t, i18n } = useTranslation('page_team')
  const theme = useTheme()
  const numberFormat = useMemo(
    () =>
      new Intl.NumberFormat(i18n.language, {
        notation: 'compact',
        maximumFractionDigits: 2,
      }),
    [i18n.language]
  )
  const percentFormat = useMemo(
    () =>
      new Intl.NumberFormat(i18n.language, {
        style: 'percent',
        maximumFractionDigits: 1,
      }),
    [i18n.language]
  )
  const fmt = (n: number) => (Number.isFinite(n) ? numberFormat.format(n) : '—')
  const database = useDatabase()
  const displayTool = useDataEntryBase(database.displayTool)
  const { gender } = useDBMeta()
  const team = useTeam(teamId)!
  const dps = team.dps ?? defTeamDpsConfig()
  const [parseText, setParseText] = useState(dps.rotationText ?? '')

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

  const memberByName = useMemo(() => {
    const aliases = new Map<string, RotationMember>()
    for (const member of members) {
      const { rules } = selectedActionPreset(
        displayTool,
        dps,
        member.key,
        teamData
      )
      const name = i18n.t(`charNames_gen:${member.key}`)
      const entry = { ...member, name, rules }
      aliases.set(member.teamCharId, entry)
      aliases.set(member.key, entry)
      aliases.set(name, entry)
    }
    return aliases
  }, [members, displayTool, dps, teamData, i18n, i18n.language])

  // Older teams stored a draft and expanded hits without a separate committed script.
  const committedText =
    dps.parsedRotationText ??
    (dps.rotation.length && dps.rotationText ? dps.rotationText : undefined)
  const parsed = useMemo(
    () =>
      committedText === undefined
        ? undefined
        : parseRotation(committedText, memberByName),
    [committedText, memberByName]
  )
  // Keep legacy hits if no actions can be identified (e.g. another locale).
  // A recognized action missing from the selected preset must contribute zero.
  const rotation = parsed?.recognized ? parsed.rotation : dps.rotation
  const parseSkipped =
    parsed && !parsed.skipped.length && !rotation.length
      ? [t('teamDps.parseEmpty')]
      : (parsed?.skipped ?? [])

  const handleParseRotation = () => {
    const result = parseRotation(parseText, memberByName)
    updateDps((config) => {
      config.rotation = result.rotation
      config.rotationText = parseText
      config.parsedRotationText = result.normalizedText
    })
  }

  const stepDamage = (step: TeamDpsConfig['rotation'][number]) => {
    const node = stepNode(step)
    return (node?.value ?? 0) * step.hits
  }

  const perRound = rotation.reduce(
    (sum, step) =>
      sum + (Number.isFinite(stepDamage(step)) ? stepDamage(step) : 0),
    0
  )
  const roundTime = dps.roundTime > 0 ? dps.roundTime : 1
  const duration = dps.duration > 0 ? dps.duration : 0
  const dpsValue = perRound / roundTime
  const totalDamage = dpsValue * duration

  const perMemberMap = new Map<CharacterKey, number>()
  for (const step of rotation) {
    const key = memberKey(step.teamCharId)
    if (!key) continue
    perMemberMap.set(key, (perMemberMap.get(key) ?? 0) + stepDamage(step))
  }
  const perMember = [...perMemberMap.entries()].sort((a, b) => b[1] - a[1])

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, p: 1 }}>
      <CardThemed>
        <CardHeader
          avatar={<InsightsIcon fontSize="large" color="success" />}
          title={t('teamDps.title')}
          subheader={t('teamDps.notes')}
          slotProps={{ title: { variant: 'h6' } }}
        />
        <CardContent
          sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              columnGap: 5,
              rowGap: 2,
            }}
          >
            <Box>
              <Typography variant="overline" color="textSecondary">
                {t('teamDps.perRound')}
              </Typography>
              <Typography
                variant="h4"
                sx={{ fontWeight: 600, lineHeight: 1.2 }}
              >
                {fmt(perRound)}
              </Typography>
            </Box>
            <Box>
              <Typography variant="overline" color="textSecondary">
                {t('teamDps.dps')}
              </Typography>
              <Typography
                variant="h2"
                color="success"
                sx={{ fontWeight: 700, lineHeight: 1 }}
              >
                {fmt(dpsValue)}
              </Typography>
            </Box>
            <Box>
              <Typography variant="overline" color="textSecondary">
                {t('teamDps.totalDamage', { seconds: duration })}
              </Typography>
              <Typography
                variant="h4"
                sx={{ fontWeight: 600, lineHeight: 1.2 }}
              >
                {fmt(totalDamage)}
              </Typography>
            </Box>
          </Box>
          {!!perMember.length && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              <Typography variant="overline" color="textSecondary">
                {t('teamDps.byCharacter')}
              </Typography>
              {perMember.map(([key, value]) => {
                const pct = perRound > 0 ? value / perRound : 0
                const ele = getCharEle(key)
                return (
                  <Box
                    key={key}
                    sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}
                  >
                    <Box
                      sx={{
                        width: { xs: 110, sm: 150 },
                        flexShrink: 0,
                        overflow: 'hidden',
                        whiteSpace: 'nowrap',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      <CharacterName characterKey={key} gender={gender} />
                    </Box>
                    <Box
                      sx={{
                        flexGrow: 1,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: 'rgba(255,255,255,0.07)',
                        overflow: 'hidden',
                      }}
                    >
                      <Box
                        sx={{
                          width: `${Math.min(100, Math.max(0, pct * 100))}%`,
                          height: '100%',
                          borderRadius: 4,
                          backgroundColor: ele
                            ? theme.palette[ele].main
                            : 'primary.main',
                        }}
                      />
                    </Box>
                    <Typography
                      variant="body2"
                      sx={{
                        width: 88,
                        textAlign: 'right',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {fmt(value)}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="textSecondary"
                      sx={{
                        width: 48,
                        textAlign: 'right',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {percentFormat.format(pct)}
                    </Typography>
                  </Box>
                )
              })}
            </Box>
          )}
        </CardContent>
      </CardThemed>

      <CardThemed>
        <CardHeader
          title={t('teamDps.parseTitle')}
          subheader={t('teamDps.parseHint')}
          slotProps={{ title: { variant: 'h6' } }}
        />
        <CardContent
          sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}
        >
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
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
          </Box>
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
                if (config.rotation.length)
                  config.parsedRotationText ??= parsed?.normalizedText ?? ''
                config.rotationText = parseText
              })
            }}
          />
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <Button variant="contained" onClick={handleParseRotation}>
              {t('teamDps.parseBtn')}
            </Button>
            {!!parseSkipped.length && (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                  flexWrap: 'wrap',
                }}
              >
                <Typography variant="body2" color="warning">
                  {t('teamDps.parseSkippedLabel')}
                </Typography>
                {parseSkipped.map((item, idx) => (
                  <Chip
                    key={`${item}-${idx}`}
                    size="small"
                    color="warning"
                    variant="outlined"
                    label={item}
                  />
                ))}
              </Box>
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
        <CardContent>
          {!rotation.length && (
            <Typography color="textSecondary">{t('teamDps.empty')}</Typography>
          )}
          {rotation.map((step, index) => {
            const key = memberKey(step.teamCharId)
            const node = stepNode(step)
            return (
              <Box
                key={index}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  py: 0.75,
                  flexWrap: 'wrap',
                  borderBottom:
                    index < rotation.length - 1
                      ? '1px solid rgba(255,255,255,0.05)'
                      : 'none',
                }}
              >
                <Typography
                  variant="body2"
                  color="textDisabled"
                  sx={{
                    width: 20,
                    textAlign: 'right',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {index + 1}
                </Typography>
                {key && <CharacterName characterKey={key} gender={gender} />}
                {node ? (
                  <NodeFieldDisplayText node={node} />
                ) : (
                  <Typography color="textSecondary">
                    {step.target?.length
                      ? t('teamDps.missingEntry')
                      : t('teamDps.emptyStep')}
                  </Typography>
                )}
                <Chip
                  size="small"
                  variant="outlined"
                  label={t('actionBreakdown.hits', { hits: step.hits })}
                />
                <Box sx={{ flexGrow: 1 }} />
                <Typography
                  sx={{
                    fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {fmt(stepDamage(step))}
                </Typography>
              </Box>
            )
          })}
        </CardContent>
      </CardThemed>
    </Box>
  )
}

type RotationMember = {
  teamCharId: string
  key: CharacterKey
  name: string
  rules?: TeamDpsCharacterRules
}

function parseRotation(
  text: string,
  memberByName: Map<string, RotationMember>
) {
  const merged = new Map<string, TeamDpsConfig['rotation'][number]>()
  const skipped: string[] = []
  const normalized: string[] = []
  let recognized = false
  const fullRe =
    /^(.+?)\s*[:：\s]\s*([A-Za-z]+[0-9]{0,2}|重击|普攻)\s*(?:[×xX*]\s*(\d+))?$/
  const actionRe = /^([A-Za-z]+[0-9]{0,2}|重击|普攻)\s*(?:[×xX*]\s*(\d+))?$/
  for (const line of text.split(/\n/)) {
    let lineName: string | undefined
    for (const raw of line.split(/[，,;；、]+/)) {
      const item = raw.trim()
      if (!item) continue
      const full = item.match(fullRe)
      const name = full ? full[1].trim() : lineName
      if (full && name && memberByName.has(name)) lineName = name
      const member = name ? memberByName.get(name) : undefined
      const bare = full ? undefined : item.match(actionRe)
      const action = full ? full[2] : bare?.[1]
      const countText = full ? full[3] : bare?.[2]
      if (!member || !action) {
        skipped.push(item)
        normalized.push(item)
        continue
      }
      const count = Math.max(1, Number(countText ?? 1))
      // Commit stable character keys so changing language or cloning the team
      // does not invalidate the chosen actions.
      normalized.push(
        `${member.key}:${action}${countText ? `×${countText}` : ''}`
      )
      const target = parseActionToken(action)
      if (target) recognized = true
      const entries = target && member.rules?.[target.kind]?.[target.segment]
      if (!entries?.length || !Number.isSafeInteger(count)) {
        skipped.push(`${member.name}:${action}`)
        continue
      }
      for (const entry of entries) {
        const mergeKey = `${member.teamCharId}|${entry.section}/${entry.key}`
        const hits = entry.hits * count
        const current = merged.get(mergeKey)
        if (current) current.hits += hits
        else
          merged.set(mergeKey, {
            teamCharId: member.teamCharId,
            target: [entry.section, entry.key],
            hits,
          })
      }
    }
  }
  return {
    rotation: [...merged.values()],
    skipped,
    recognized,
    normalizedText: normalized.join('\n'),
  }
}
