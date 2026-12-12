import {
  deepClone,
  objKeyMap,
  objMap,
  range,
} from '@genshin-optimizer/common/util'
import type {
  ArtifactSetKey,
  ArtifactSlotKey,
  CharacterKey,
  MainStatKey,
} from '@genshin-optimizer/gi/consts'
import {
  allArtifactSlotKeys,
  allElementWithPhyKeys,
  charKeyToLocCharKey,
  isCharacterKey,
} from '@genshin-optimizer/gi/consts'
import type { IGOOD } from '@genshin-optimizer/gi/good'
import type { EleEnemyResKey } from '@genshin-optimizer/gi/keymap'
import type { ArtCharDatabase } from '../ArtCharDatabase'
import { DataManager } from '../DataManager'
import type { IGO, ImportResult } from '../exim'
import type { ICachedArtifact } from './ArtifactDataManager'
import type { ICachedWeapon } from './WeaponDataManager'
import { defaultInitialWeapon } from './WeaponDataManager'

const buildTypeKeys = ['equipped', 'real', 'tc'] as const
type BuildTypeKey = (typeof buildTypeKeys)[number]
export type LoadoutDatum = {
  teamCharId: string
  buildType: BuildTypeKey
  buildId: string
  buildTcId: string
  compare: boolean
  compareType: BuildTypeKey
  compareBuildId: string
  compareBuildTcId: string
}
export interface Team {
  name: string
  description: string

  enemyOverride: Partial<
    Record<
      EleEnemyResKey | 'enemyLevel' | 'enemyDefRed_' | 'enemyDefIgn_',
      number
    >
  >
  conditional: {
    resonance: { [key: string]: string }
    reaction: { [key: string]: string }
  }
  loadoutData: Array<LoadoutDatum | undefined>
  dps: TeamDpsConfig
  created: number
  lastEdit: number
}
export type TeamDpsRotationStep = {
  teamCharId: string
  target: string[]
  hits: number
}
export type TeamDpsConfig = {
  rotation: TeamDpsRotationStep[]
  roundTime: number
  duration: number
  rotationText: string
  parsedRotationText?: string
  actionPresetIds?: Partial<Record<CharacterKey, string>>
}
export const defTeamDpsConfig = (): TeamDpsConfig => ({
  rotation: [],
  roundTime: 20,
  duration: 120,
  rotationText: '',
  actionPresetIds: {},
})
export type LoadoutExportSetting = {
  convertEquipped: boolean
  convertbuilds: string[]
  convertTcBuilds: string[]
  exportCustomMultiTarget: number[]
}
// Translate default names stored by older versions of this fork.
function localizeLegacyName(name: string): string {
  if (name === 'Team Name') return '队伍'
  const match = name.match(/^Team Name (\d+)$/)
  return match ? `队伍 ${match[1]}` : name
}

export const defLoadoutExportSetting = (): LoadoutExportSetting => ({
  convertEquipped: false,
  convertbuilds: [],
  convertTcBuilds: [],
  exportCustomMultiTarget: [],
})
export type LoadoutDataExportSetting = Array<LoadoutExportSetting>
export class TeamDataManager extends DataManager<
  string,
  'teams',
  Team,
  Team,
  ArtCharDatabase
> {
  constructor(database: ArtCharDatabase) {
    super(database, 'teams')
    for (const key of this.database.storage.keys)
      if (key.startsWith('team_') && !this.set(key, {}))
        this.database.storage.remove(key)
  }
  newName() {
    const existing = this.values
    for (let num = existing.length + 1; num <= existing.length * 2; num++) {
      const name = `队伍 ${num}`
      if (existing.some((tc) => tc.name !== name)) return name
    }
    return '队伍'
  }
  override validate(obj: unknown): Team | undefined {
    let {
      name,
      description,
      enemyOverride,
      conditional,
      loadoutData,
      dps,
      created,
      lastEdit,
    } = obj as Team
    if (typeof name !== 'string') name = this.newName()
    else name = localizeLegacyName(name)
    if (typeof description !== 'string') description = ''
    // validate enemyOverride
    if (typeof enemyOverride !== 'object') enemyOverride = {}

    if (typeof enemyOverride.enemyLevel !== 'number')
      enemyOverride.enemyLevel = 100

    if (typeof enemyOverride.enemyDefRed_ !== 'number')
      enemyOverride.enemyDefRed_ = 0

    if (typeof enemyOverride.enemyDefIgn_ !== 'number')
      enemyOverride.enemyDefIgn_ = 0

    allElementWithPhyKeys.map((ele) => {
      const key = `${ele}_enemyRes_` as EleEnemyResKey
      if (typeof enemyOverride[key] !== 'number') enemyOverride[key] = 10
    })

    if (!conditional) conditional = { resonance: {}, reaction: {} }
    // validate teamCharIds
    if (!Array.isArray(loadoutData))
      loadoutData = range(0, 3).map(() => undefined)

    loadoutData = range(0, 3).map((ind) => {
      const loadoutDatum = loadoutData[ind]
      if (!loadoutDatum || typeof loadoutDatum !== 'object') return undefined
      const { teamCharId } = loadoutDatum
      let {
        buildType,
        buildId,
        buildTcId,
        compare,
        compareType,
        compareBuildId,
        compareBuildTcId,
      } = loadoutDatum
      const teamChar = this.database.teamChars.get(teamCharId)
      if (!teamChar) return undefined

      if (!buildTypeKeys.includes(buildType)) buildType = 'equipped'
      const build = this.database.builds.get(buildId)
      if (
        typeof buildId !== 'string' ||
        !build ||
        build.characterKey !== teamChar.key
      )
        buildId = ''

      const buildTc = this.database.buildTcs.get(buildTcId)
      if (
        typeof buildTcId !== 'string' ||
        !buildTc ||
        buildTc.characterKey !== teamChar.key
      )
        buildTcId = ''

      if (
        (!buildId && !buildTcId) ||
        (buildType === 'real' && !buildId) ||
        (buildType === 'tc' && !buildTcId)
      )
        buildType = 'equipped'

      if (typeof compare !== 'boolean') compare = false
      if (!buildTypeKeys.includes(compareType)) compareType = 'equipped'

      if (
        typeof compareBuildId !== 'string' ||
        !this.database.builds.get(compareBuildId) ||
        this.database.builds.get(compareBuildId)?.characterKey !==
          teamChar.key ||
        !this.database.builds.get(compareBuildId)?.weaponId
      ) {
        compareBuildId = ''
        if (compareType === 'real') compareType = 'equipped'
      }

      const compareBuildTc = this.database.buildTcs.get(compareBuildTcId)
      if (
        typeof compareBuildTcId !== 'string' ||
        !compareBuildTc ||
        compareBuildTc.characterKey !== teamChar.key
      ) {
        compareBuildTcId = ''
        if (compareType === 'tc') compareType = 'equipped'
      }

      return {
        teamCharId,
        buildType,
        buildId,
        buildTcId,
        compare,
        compareType,
        compareBuildId,
        compareBuildTcId,
      } as LoadoutDatum
    })

    // make sure there isnt a team without "Active" character, by shifting characters forward.
    if (!loadoutData[0] && loadoutData.some((loadoutData) => loadoutData)) {
      const index = loadoutData.findIndex((loadoutData) => !!loadoutData)
      loadoutData[0] = loadoutData[index]
      loadoutData[index] = undefined
    }

    if (typeof lastEdit !== 'number') lastEdit = Date.now()
    // Backfill creation time for teams saved before it was tracked
    if (typeof created !== 'number') created = lastEdit

    const defDps = defTeamDpsConfig()
    if (!dps || typeof dps !== 'object') dps = defDps
    else {
      const rotation = Array.isArray(dps.rotation)
        ? dps.rotation.filter(
            (step) =>
              step &&
              typeof step.teamCharId === 'string' &&
              !!this.database.teamChars.get(step.teamCharId) &&
              Array.isArray(step.target) &&
              step.target.every((key) => typeof key === 'string') &&
              typeof step.hits === 'number' &&
              step.hits > 0
          )
        : []
      const actionPresetIds: TeamDpsConfig['actionPresetIds'] = {}
      for (const [key, id] of Object.entries(dps.actionPresetIds ?? {})) {
        if (isCharacterKey(key) && typeof id === 'string' && id)
          actionPresetIds[key] = id
      }
      dps = {
        actionPresetIds,
        parsedRotationText:
          typeof dps.parsedRotationText === 'string'
            ? dps.parsedRotationText
            : undefined,
        rotation: rotation.map((step) => ({
          teamCharId: step.teamCharId,
          target: step.target,
          hits: Math.max(1, Math.round(step.hits)),
        })),
        roundTime:
          typeof dps.roundTime === 'number' && dps.roundTime > 0
            ? dps.roundTime
            : defDps.roundTime,
        duration:
          typeof dps.duration === 'number' && dps.duration > 0
            ? dps.duration
            : defDps.duration,
        rotationText:
          typeof dps.rotationText === 'string' ? dps.rotationText : '',
      }
    }

    return {
      name,
      description,
      enemyOverride,
      conditional,
      loadoutData,
      dps,
      created,
      lastEdit,
    }
  }
  new(value: Partial<Team> = {}): string {
    const id = this.generateKey()
    this.set(id, value)
    return id
  }
  override clear(): void {
    super.clear()
  }

  duplicate(teamId: string): string {
    const teamRaw = this.database.teams.get(teamId)
    if (!teamRaw) return ''
    const team = deepClone(teamRaw)
    team.name = `${team.name} (duplicated)`
    team.created = Date.now()
    return this.new(team)
  }
  export(
    teamId: string,
    loadoutDataExportSetting: LoadoutDataExportSetting
  ): object {
    const team = this.database.teams.get(teamId)
    if (!team) return {}
    const { loadoutData, ...rest } = team
    return {
      ...rest,
      loadoutData: loadoutData.map(
        (loadoutData, i) =>
          loadoutData?.teamCharId &&
          this.database.teamChars.export(
            loadoutData?.teamCharId,
            loadoutDataExportSetting[i]
          )
      ),
    }
  }
  import(data: object): string {
    const { loadoutData, ...rest } = data as Team & { loadoutData: object[] }
    const id = this.generateKey()
    if (
      !this.set(id, {
        ...rest,
        name: `${rest.name ?? ''} (Imported)`,
        created: Date.now(),
        loadoutData: loadoutData.map(
          (obj) =>
            obj && {
              teamCharId: this.database.teamChars.import(obj),
            }
        ),
      } as Team)
    )
      return ''
    return id
  }
  override importGOOD(good: IGOOD & IGO, result: ImportResult): void {
    result.teams.beforeImport = this.entries.length

    const teams = good[this.dataKey]
    if (teams && Array.isArray(teams)) {
      result.teams.import = teams.length
    }

    super.importGOOD(good, result)
  }

  getActiveTeamChar(teamId: string) {
    const team = this.database.teams.get(teamId)
    const teamCharId = team?.loadoutData[0]?.teamCharId
    return this.database.teamChars.get(teamCharId)
  }

  /**
   *
   * @param teamCharId
   */
  getLoadoutWeaponId({
    buildType,
    buildId,
    teamCharId,
  }: LoadoutDatum): string | undefined {
    return this.#getWeaponId(teamCharId, buildType, buildId)
  }

  getEditWeaponId(buildToEdit: string, teamCharId: string): string | undefined {
    const editType = buildToEdit === 'equipped' ? 'equipped' : 'real'
    return this.#getWeaponId(teamCharId, editType, buildToEdit)
  }

  #getWeaponId(
    teamCharId: string,
    buildType: BuildTypeKey,
    buildId: string
  ): string | undefined {
    const teamChar = this.database.teamChars.get(teamCharId)
    if (!teamChar) return undefined
    const { key: characterKey } = teamChar
    switch (buildType) {
      case 'equipped': {
        const char = this.database.chars.get(characterKey)
        if (!char) return undefined
        return char.equippedWeapon
      }
      case 'real': {
        const build = this.database.builds.get(buildId)
        if (!build) return undefined
        return build.weaponId
      }
    }
    return undefined
  }

  /**
   *
   * @param teamCharId
   * @returns a ICached weapon, because in WR a lack of a weapon can have strange effects
   */
  getLoadoutWeapon(loadoutDatum: LoadoutDatum): ICachedWeapon {
    const { buildType, buildTcId, teamCharId } = loadoutDatum
    const teamChar = this.database.teamChars.get(teamCharId)
    if (!teamChar) return defaultInitialWeapon()
    if (buildType === 'tc') {
      const buildTc = this.database.buildTcs.get(buildTcId)
      if (!buildTc) return defaultInitialWeapon()
      return {
        ...buildTc.weapon,
        location: charKeyToLocCharKey(teamChar.key),
        lock: false,
        id: 'invalid',
      }
    }
    return (
      this.database.weapons.get(this.getLoadoutWeaponId(loadoutDatum)) ??
      defaultInitialWeapon()
    )
  }
  getLoadoutDatum(teamId: string, teamCharId: string) {
    const team = this.get(teamId)
    if (!team) return undefined
    return team.loadoutData.find(
      (loadoutDatum) => loadoutDatum?.teamCharId === teamCharId
    )
  }
  setLoadoutDatum(
    teamId: string,
    teamCharId: string,
    data: Partial<LoadoutDatum>
  ) {
    this.set(teamId, (team) => {
      const loadoutDataInd = team.loadoutData.findIndex(
        (loadoutDatum) => loadoutDatum && loadoutDatum.teamCharId === teamCharId
      )
      if (loadoutDataInd < 0) return

      team.loadoutData[loadoutDataInd]! = {
        ...team.loadoutData[loadoutDataInd]!,
        ...data,
      }
    })
  }

  /**
   * Note: this doesnt return any artifacts(all undefined) when the current teamchar is using a TC Build.
   */
  getLoadoutArtifactIds({
    buildType,
    buildId,
    teamCharId,
  }: LoadoutDatum): Record<ArtifactSlotKey, string | undefined> {
    return this.#getArtifactIds(teamCharId, buildType, buildId)
  }

  getEditArtifactIds(
    buildToEdit: string | 'equipped',
    teamCharId: string
  ): Record<ArtifactSlotKey, string | undefined> {
    const editType = buildToEdit === 'equipped' ? 'equipped' : 'real'
    return this.#getArtifactIds(teamCharId, editType, buildToEdit)
  }

  #getArtifactIds(
    teamCharId: string,
    buildType: BuildTypeKey,
    buildId: string
  ): Record<ArtifactSlotKey, string | undefined> {
    const teamChar = this.database.teamChars.get(teamCharId)
    if (!teamChar) return objKeyMap(allArtifactSlotKeys, () => undefined)
    const { key: characterKey } = teamChar
    switch (buildType) {
      case 'equipped': {
        const char = this.database.chars.get(characterKey)
        if (!char) return objKeyMap(allArtifactSlotKeys, () => undefined)
        return char.equippedArtifacts
      }
      case 'real': {
        const build = this.database.builds.get(buildId)
        if (!build) return objKeyMap(allArtifactSlotKeys, () => undefined)
        return build.artifactIds
      }
    }
    return objKeyMap(allArtifactSlotKeys, () => undefined)
  }

  /**
   * Note: this doesnt return any artifacts(all undefined) when the current teamchar is using a TC Build.
   */
  getLoadoutArtifacts(
    loadouDatum: LoadoutDatum
  ): Record<ArtifactSlotKey, ICachedArtifact | undefined> {
    const artIds = this.getLoadoutArtifactIds(loadouDatum)
    return objMap(artIds, (id) => this.database.arts.get(id))
  }
  getLoadoutArtifactData(loadoutDatum: LoadoutDatum): ArtifactData {
    const { buildType, buildTcId } = loadoutDatum
    if (buildType === 'tc') {
      const buildTc = this.database.buildTcs.get(buildTcId)
      if (!buildTc) return { setNum: {}, mains: {} }
      return {
        setNum: buildTc.artifact.sets,
        mains: {
          sands: buildTc.artifact.slots.sands.statKey,
          goblet: buildTc.artifact.slots.goblet.statKey,
          circlet: buildTc.artifact.slots.circlet.statKey,
        },
      }
    }
    const artifacts = this.getLoadoutArtifacts(loadoutDatum)
    return {
      setNum: Object.values(artifacts).reduce(
        (acc, art) => {
          if (!art) return acc
          acc[art.setKey] = (acc[art.setKey] ?? 0) + 1
          return acc
        },
        {} as Exclude<ArtifactData['setNum'], undefined>
      ),
      mains: {
        sands: artifacts.sands?.mainStatKey,
        goblet: artifacts.goblet?.mainStatKey,
        circlet: artifacts.circlet?.mainStatKey,
      },
    }
  }

  followLoadoutDatum(
    { buildType, buildId, buildTcId }: LoadoutDatum,
    callback: () => void
  ) {
    if (buildType === 'real') {
      const build = this.database.builds.get(buildId)
      if (!build) return () => {}
      const unfollowBuild = this.database.builds.follow(buildId, callback)
      const unfollowWeapon = build.weaponId
        ? this.database.weapons.follow(build.weaponId, callback)
        : () => {}
      const unfollowArts = Object.values(build.artifactIds).map((id) =>
        id ? this.database.arts.follow(id, callback) : () => {}
      )
      return () => {
        unfollowBuild()
        unfollowWeapon()
        unfollowArts.forEach((unfollow) => unfollow())
      }
    } else if (buildType === 'tc')
      return this.database.buildTcs.follow(buildTcId, callback)
    return () => {}
  }
  followLoadoutDatumCompare(
    { compareType, compareBuildId, compareBuildTcId }: LoadoutDatum,
    callback: () => void
  ) {
    if (compareType === 'real') {
      const build = this.database.builds.get(compareBuildId)
      if (!build) return () => {}
      const unfollowBuild = this.database.builds.follow(
        compareBuildId,
        callback
      )
      const unfollowWeapon = build.weaponId
        ? this.database.weapons.follow(build.weaponId, callback)
        : () => {}
      const unfollowArts = Object.values(build.artifactIds).map((id) =>
        id ? this.database.arts.follow(id, callback) : () => {}
      )
      return () => {
        unfollowBuild()
        unfollowWeapon()
        unfollowArts.forEach((unfollow) => unfollow())
      }
    } else if (compareType === 'tc')
      return this.database.buildTcs.follow(compareBuildTcId, callback)
    return () => {}
  }
  getActiveBuildName(
    { buildType, buildId, buildTcId }: LoadoutDatum,
    equippedName = '已装备配装'
  ) {
    switch (buildType) {
      case 'equipped':
        return equippedName
      case 'real':
        return this.database.builds.get(buildId)?.name ?? ''
      case 'tc':
        return this.database.buildTcs.get(buildTcId)?.name ?? ''
    }
  }
}
export type ArtifactData = {
  setNum?: Partial<Record<ArtifactSetKey, number>>
  mains?: { sands?: MainStatKey; goblet?: MainStatKey; circlet?: MainStatKey }
}
