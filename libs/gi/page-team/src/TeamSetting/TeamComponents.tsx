import { CardThemed, ImgIcon, SqBadge } from '@genshin-optimizer/common/ui'
import {
  colorToRgbaString,
  deepClone,
  evalIfFunc,
  hexToColor,
  layeredAssignment,
  objPathValue,
} from '@genshin-optimizer/common/util'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { artifactAsset } from '@genshin-optimizer/gi/assets'
import type { LoadoutDatum } from '@genshin-optimizer/gi/db'
import type {
  CharacterContextObj,
  TeamCharacterContextObj,
} from '@genshin-optimizer/gi/db-ui'
import {
  CharacterContext,
  TeamCharacterContext,
  useBuildTc,
  useCharacter,
  useDatabase,
  useTeam,
  useTeamChar,
} from '@genshin-optimizer/gi/db-ui'
import type {
  CharacterSheet,
  DocumentSection,
} from '@genshin-optimizer/gi/sheets'
import {
  dataSetEffects,
  getArtSheet,
  MoonsignConditionalSection,
} from '@genshin-optimizer/gi/sheets'
import { getCharEle, getCharStat } from '@genshin-optimizer/gi/stats'
import type { UIData } from '@genshin-optimizer/gi/uidata'
import type { dataContextObj, TeamData } from '@genshin-optimizer/gi/ui'
import {
  ArtifactSetName,
  CharacterCardEquipmentRow,
  CharacterCardHeader,
  CharacterCardHeaderContent,
  DataContext,
  DocumentDisplay,
  FieldDisplayList,
  NodeFieldDisplay,
  WeaponFullCardObj,
} from '@genshin-optimizer/gi/ui'
import { input } from '@genshin-optimizer/gi/wr'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  CardActionArea,
  Divider,
  Skeleton,
  Typography,
} from '@mui/material'
import { Suspense, useContext, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

export function TeamBuffDisplay() {
  const { t } = useTranslation('page_team')
  const { data } = useContext(DataContext)
  const nodes = useMemo(() => {
    const teamBuffs = data.getTeamBuff()
    const nodes = [
      ...Object.values(teamBuffs.total ?? {}),
      ...Object.values(teamBuffs.premod ?? {}),
      ...Object.values(teamBuffs.enemy ?? {}),
    ] as const

    return nodes.filter((node) => !node.isEmpty && node.value !== 0)
  }, [data])

  if (!nodes.length) return null
  return (
    <Accordion
      sx={(theme) => ({
        bgcolor: theme.palette.contentLight.main,
        borderRadius: '4px',
        '&:before': {
          display: 'none',
        },
      })}
      disableGutters
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Typography>{t('teamComponents.teamBuffs')}</Typography>
          <SqBadge sx={{ ml: 1 }} color={nodes.length ? 'success' : 'info'}>
            {nodes.length}
          </SqBadge>
        </Box>
      </AccordionSummary>
      <AccordionDetails sx={{ p: 0 }}>
        <Divider />
        <FieldDisplayList bgt="light">
          {nodes.map((n) => (
            <NodeFieldDisplay key={JSON.stringify(n.info)} calcRes={n} />
          ))}
        </FieldDisplayList>
      </AccordionDetails>
    </Accordion>
  )
}
export function TeammateDisplay({
  teamCharId,
  dataContextValue,
  teamId,
}: {
  teamCharId: string
  teamId: string
  dataContextValue: dataContextObj
}) {
  const database = useDatabase()
  const { teamData } = dataContextValue
  const team = useTeam(teamId)!
  const teamChar = useTeamChar(teamCharId)!
  const loadoutDatum = database.teams.getLoadoutDatum(teamId, teamCharId)!
  const teamMateKey = teamChar?.key
  const character = useCharacter(teamMateKey)!
  const { key: characterKey } = character

  const dataBundle = teamData[teamMateKey]
  const teammateCharacterContext: TeamCharacterContextObj | undefined = useMemo(
    () =>
      dataBundle && {
        teamId,
        team,
        teamCharId,
        teamChar,
        loadoutDatum,
      },
    [teamId, team, teamCharId, teamChar, dataBundle, loadoutDatum]
  )
  const characterContext: CharacterContextObj | undefined = useMemo(
    () => ({
      character,
    }),
    [character]
  )
  const teamMateDataContext: dataContextObj | undefined = useMemo(
    () =>
      dataBundle && {
        data: dataBundle.target,
        teamData: teamData,
      },
    [dataBundle, teamData]
  )
  if (
    !teamMateKey ||
    !teammateCharacterContext ||
    !teamMateDataContext ||
    !characterContext
  )
    return null

  const isTCCharOverride =
    loadoutDatum.buildType === 'tc' &&
    !!database.buildTcs.get(loadoutDatum.buildTcId)?.character

  const elementKey = getCharEle(characterKey)
  return (
    <TeamCharacterContext.Provider value={teammateCharacterContext}>
      <DataContext.Provider value={teamMateDataContext}>
        <CharacterContext.Provider value={characterContext}>
          <Suspense
            fallback={
              <Skeleton variant="rectangular" width="100%" height={600} />
            }
          >
            <CardThemed
              bgt="light"
              sx={(theme) => {
                const color = elementKey && theme.palette[elementKey]?.main
                const colorrgb = color && hexToColor(color)
                const colorrbga = (alpha = 1) =>
                  (colorrgb && colorToRgbaString(colorrgb, alpha)) ??
                  `rgba(255,255,255,${alpha})`
                return {
                  border: `1px solid ${colorrbga(0.3)}`,
                  '&:hover': {
                    border: `1px solid ${colorrbga(0.8)}`,
                  },
                }
              }}
            >
              <CardActionArea
                component={Link}
                nativeButton={false}
                to={`${characterKey}`}
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              >
                <CharacterCardHeader characterKey={characterKey}>
                  <CharacterCardHeaderContent
                    characterKey={characterKey}
                    tcOverride={isTCCharOverride}
                  />
                </CharacterCardHeader>
              </CardActionArea>
            </CardThemed>

            <EquipmentRow loadoutDatum={loadoutDatum} />
            <CharacterCardWeaponFull loadoutDatum={loadoutDatum} />
            <TeamBuffDisplay />
            <CharArtifactCondDisplay />
            <CharWeaponCondDisplay />
            <CharTalentCondDisplay />
          </Suspense>
        </CharacterContext.Provider>
      </DataContext.Provider>
    </TeamCharacterContext.Provider>
  )
}
function EquipmentRow({
  loadoutDatum,
  loadoutDatum: { buildType },
}: {
  loadoutDatum: LoadoutDatum
}) {
  if (buildType !== 'tc') return <CharacterCardEquipmentRow hideWeapon />
  else return <TcEquipmentRow loadoutDatum={loadoutDatum} />
}
function TcEquipmentRow({
  loadoutDatum: { buildTcId },
}: {
  loadoutDatum: LoadoutDatum
}) {
  const { t } = useTranslation('page_team')
  const {
    artifact: { sets },
  } = useBuildTc(buildTcId)!
  return (
    <CardThemed bgt="light" sx={{ flexGrow: 1 }}>
      <Box
        sx={{
          p: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
        }}
      >
        <SqBadge color="info">{t('teamComponents.tcBadge')}</SqBadge>
        {Object.entries(sets).map(([setKey, number]) => (
          <Box
            key={setKey}
            sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
          >
            <ImgIcon size={2} src={artifactAsset(setKey, 'flower')} />
            <span>
              <ArtifactSetName setKey={setKey} />
            </span>
            <SqBadge>x{number}</SqBadge>
          </Box>
        ))}
      </Box>
    </CardThemed>
  )
}
function CharacterCardWeaponFull({
  loadoutDatum,
}: {
  loadoutDatum: LoadoutDatum
}) {
  const { data } = useContext(DataContext)
  const database = useDatabase()
  const weapon = useMemo(() => {
    const weaponId = data.get(input.weapon.id).value?.toString() ?? 'invalid'

    if (weaponId && weaponId !== 'invalid')
      return database.weapons.get(weaponId)
    else return database.teams.getLoadoutWeapon(loadoutDatum) // TC build
  }, [database, data, loadoutDatum])
  if (!weapon) return null
  return <WeaponFullCardObj weapon={weapon} bgt="light" />
}
type TeamMemberBundle = NonNullable<TeamData[CharacterKey]>

function teamBuffSections(
  data: UIData,
  bundle: TeamMemberBundle
): DocumentSection[] {
  const charKey = bundle.character.key
  const artifactSections: DocumentSection[] = Object.entries(
    dataSetEffects(data)
  ).flatMap(([setKey, setNums]) =>
    setNums.flatMap((sn) => getArtSheet(setKey).setEffectDocument(sn) ?? [])
  )
  const talentSections: DocumentSection[] = [
    ...(getCharStat(charKey).region === 'nodKrai'
      ? []
      : [MoonsignConditionalSection(charKey, bundle.characterSheet)]),
    ...Object.values(bundle.characterSheet.talent).flatMap(
      (sts) => sts.sections
    ),
  ]
  return [
    ...artifactSections,
    ...(bundle.weaponSheet.document ?? []),
    ...talentSections,
  ].filter((section) => section.teamBuff)
}

function collectTeamBuffDefaults(
  data: UIData,
  sections: DocumentSection[]
): Array<{ path: readonly string[]; value: string }> {
  const defaults: Array<{ path: readonly string[]; value: string }> = []
  for (const section of sections) {
    if (!('states' in section)) continue
    if (section.canShow && !data.get(section.canShow).value) continue
    const states = evalIfFunc(section.states, data)
    if ('path' in section) {
      const stateKeys = Object.keys(states)
      if (stateKeys.length)
        defaults.push({
          path: section.path,
          value: stateKeys[stateKeys.length - 1],
        })
    } else
      for (const [stateKey, state] of Object.entries(
        states as Record<string, { path: readonly string[] }>
      ))
        defaults.push({ path: state.path, value: stateKey })
  }
  return defaults
}

/**
 * Enable team-buff conditionals by default the first time they appear. A
 * conditional the user turned off is stored as `''` and is left untouched.
 */
export function useAutoEnableTeamBuffs(
  teamId: string,
  teamData: TeamData | undefined
) {
  const database = useDatabase()
  const team = useTeam(teamId)
  useEffect(() => {
    if (!team || !teamData) return
    for (const loadoutDatum of team.loadoutData) {
      if (!loadoutDatum) continue
      const teamChar = database.teamChars.get(loadoutDatum.teamCharId)
      const bundle = teamChar && teamData[teamChar.key]
      if (!teamChar || !bundle) continue
      const defaults = collectTeamBuffDefaults(
        bundle.target,
        teamBuffSections(bundle.target, bundle)
      )
      const missing = defaults.filter(
        ({ path }) => objPathValue(teamChar.conditional, path) === undefined
      )
      if (!missing.length) continue
      database.teamChars.set(loadoutDatum.teamCharId, (teamChar) => {
        const conditional = deepClone(teamChar.conditional)
        for (const { path, value } of missing)
          layeredAssignment(conditional, path, value)
        teamChar.conditional = conditional
      })
    }
  }, [database, team, teamData])
}

function CharArtifactCondDisplay() {
  const { data } = useContext(DataContext)
  const sections = useMemo(
    () =>
      Object.entries(dataSetEffects(data)).flatMap(([setKey, setNums]) =>
        setNums.flatMap((sn) => getArtSheet(setKey).setEffectDocument(sn) ?? [])
      ),
    [data]
  )
  if (!sections) return null
  return <DocumentDisplay bgt="light" sections={sections} teamBuffOnly={true} />
}
function CharWeaponCondDisplay() {
  const {
    character: { key: charKey },
  } = useContext(CharacterContext)
  const { teamData } = useContext(DataContext)
  const weaponSheet = teamData[charKey]!.weaponSheet
  if (!weaponSheet.document) return null
  return (
    <DocumentDisplay
      bgt="light"
      sections={weaponSheet.document}
      teamBuffOnly={true}
    />
  )
}
function CharTalentCondDisplay() {
  const {
    character: { key: charKey },
  } = useContext(CharacterContext)
  const { teamData } = useContext(DataContext)
  const characterSheet = teamData[charKey]!.characterSheet as CharacterSheet
  const charRegion = getCharStat(charKey).region
  const sections = [
    ...(charRegion === 'nodKrai'
      ? []
      : [MoonsignConditionalSection(charKey, characterSheet)]),
    ...Object.values(characterSheet.talent).flatMap((sts) => sts.sections),
  ]
  if (!sections) return null
  return <DocumentDisplay bgt="light" sections={sections} teamBuffOnly={true} />
}
