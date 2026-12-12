import type {
  CharacterKey,
  LocationCharacterKey,
  WeaponKey,
  WeaponTypeKey,
} from '@genshin-optimizer/gi/consts'
import {
  charKeyToLocCharKey,
  defaultWeaponAscension,
  defaultWeaponLevel,
} from '@genshin-optimizer/gi/consts'
import type { IGOOD, IWeapon } from '@genshin-optimizer/gi/good'
import { parseWeapon } from '@genshin-optimizer/gi/good'
import { allStats } from '@genshin-optimizer/gi/stats'
import { getWeaponLocations } from '@genshin-optimizer/gi/util'
import type { ArtCharDatabase } from '../ArtCharDatabase'
import type { IGO, ImportResult } from '../exim'
import { initialCharacter } from './CharacterDataManager'
import { EquipmentDataManager } from './EquipmentDataManager'

export interface ICachedWeapon extends IWeapon {
  id: string
}

export class WeaponDataManager extends EquipmentDataManager<
  'weapons',
  IWeapon,
  ICachedWeapon
> {
  constructor(database: ArtCharDatabase) {
    super(database, 'weapons')
    for (const key of this.database.storage.keys)
      if (key.startsWith('weapon_') && !this.set(key, {}))
        this.database.storage.remove(key)
  }
  ensureEquipments() {
    const weaponIds = new Set(this.keys)
    const newWeapons: IWeapon[] = []

    for (const charKey of this.database.chars.keys) {
      const newWeapon = this.ensureEquipment(charKey, weaponIds)
      if (newWeapon) newWeapons.push(newWeapon)
    }
    return newWeapons
  }
  ensureEquipment(
    charKey: CharacterKey,
    weaponIds: Set<string> = new Set(this.keys)
  ) {
    const char = this.database.chars.get(charKey)
    if (char?.equippedWeapon) return undefined
    const locKey = charKeyToLocCharKey(charKey)
    const weapon = defaultInitialWeapon(allStats.char.data[locKey].weaponType)
    const weaponId = this.generateKey(weaponIds)
    weaponIds.add(weaponId)
    this.set(weaponId, { ...weapon, location: locKey })
    return weapon
  }

  override validate(obj: unknown): IWeapon | undefined {
    return parseWeapon(obj)
  }
  // Replacing a weapon or deleting a character does not need a fallback weapon.
  detach(id: string, location: LocationCharacterKey) {
    const weapon = this.get(id)
    if (!weapon) return
    const locations = getWeaponLocations(weapon).filter(
      (key) => key !== location
    )
    this.setCached(id, { ...weapon, location: locations[0] ?? '', locations })
  }

  override toCache(storageObj: IWeapon, id: string): ICachedWeapon {
    const chars = this.database.chars
    const oldWeapon = this.get(id)
    const locations = getWeaponLocations(storageObj)
    if (oldWeapon) {
      for (const location of getWeaponLocations(oldWeapon)) {
        if (locations.includes(location)) continue
        // One-star weapons are capped below the global default level.
        const fallback = this.validate(
          defaultInitialWeapon(allStats.char.data[location].weaponType)
        )!
        const spare = this.values.find(
          (weapon) =>
            !weapon.location &&
            weapon.key === fallback.key &&
            weapon.level === fallback.level &&
            weapon.ascension === fallback.ascension &&
            weapon.refinement === fallback.refinement &&
            !weapon.lock
        )
        if (spare) this.set(spare.id, { location })
        else this.new({ ...fallback, location })
      }
    }

    for (const location of locations) {
      const characterKey = chars.LocationToCharacterKey(location)
      if (!chars.get(characterKey))
        chars.set(characterKey, initialCharacter(characterKey))
      const previousId = chars.get(characterKey)?.equippedWeapon
      if (previousId === id) {
        chars.triggerCharacter(location, 'update')
        continue
      }
      if (previousId) this.detach(previousId, location)
      chars.setEquippedWeapon(location, id)
    }
    return { ...storageObj, id }
  }
  override deCache(weapon: ICachedWeapon): IWeapon {
    const { id, ...stored } = weapon
    return stored
  }

  new(value: IWeapon): string {
    const id = this.generateKey()
    this.set(id, value)
    return id
  }
  override remove(id: string, notify?: boolean): ICachedWeapon | undefined {
    const weapon = this.get(id)
    if (!weapon || weapon.location) return undefined // Can't delete equipped weapon here
    const deletedWeapon = super.remove(id, notify)
    this.database.builds.entries.forEach(([buildId, { weaponId }]) => {
      weaponId === id && this.database.builds.set(buildId, {}) // use validator function to update
    })
    return deletedWeapon
  }
  override importGOOD(good: IGOOD & IGO, result: ImportResult) {
    result.weapons.beforeMerge = this.values.length

    // Match weapons for counter, metadata, and locations.
    const weapons = good.weapons

    if (!Array.isArray(weapons) || !weapons.length) {
      result.weapons.notInImport = this.values.length
      return
    }

    const takenIds = new Set(this.keys)
    weapons.forEach((a) => {
      const id = (a as ICachedWeapon).id
      if (!id) return
      takenIds.add(id)
    })

    result.weapons.import = weapons.length
    const idsToRemove = new Set(this.values.map((w) => w.id))
    const hasEquipment = weapons.some((w) => w.location)
    weapons.forEach((w): void => {
      const weapon = this.validate(w)
      if (!weapon) {
        result.weapons.invalid.push(w)
        return
      }

      let importWeapon = weapon
      let importId: string | undefined = (w as ICachedWeapon).id
      let foundDupOrUpgrade = false
      if (!result.ignoreDups) {
        const { duplicated, upgraded } = this.findDups(
          weapon,
          Array.from(idsToRemove)
        )
        if (duplicated[0] || upgraded[0]) {
          foundDupOrUpgrade = true
          // Favor upgrades with the same location, else use 1st dupe
          let [match, isUpgrade] =
            hasEquipment &&
            weapon.location &&
            upgraded[0]?.location === weapon.location
              ? [upgraded[0], true]
              : duplicated[0]
                ? [duplicated[0], false]
                : [upgraded[0], true]
          if (importId) {
            // favor exact id matches
            const up = upgraded.find((w) => w.id === importId)
            if (up) [match, isUpgrade] = [up, true]
            const dup = duplicated.find((w) => w.id === importId)
            if (dup) [match, isUpgrade] = [dup, false]
          }
          isUpgrade
            ? result.weapons.upgraded.push(weapon)
            : result.weapons.unchanged.push(weapon)
          idsToRemove.delete(match.id)

          //Imported weapon will be set to `importId` later, so remove the dup/upgrade now to avoid a duplicate
          for (const location of getWeaponLocations(match))
            this.database.chars.setEquippedWeapon(location, '')
          super.remove(match.id, false) // Do not notify, since this is a "replacement". Also use super to bypass the equipment check
          if (!importId) importId = match.id // always resolve some id
          importWeapon = {
            ...weapon,
            location: hasEquipment ? weapon.location : match.location,
            locations: hasEquipment ? weapon.locations : match.locations,
          }
        }
      }
      if (importId) {
        if (this.get(importId)) {
          // `importid` already in use, get a new id
          const newId = this.generateKey(takenIds)
          takenIds.add(newId)
          if (this.changeId(importId, newId)) {
            // Sync the id in `idsToRemove` due to the `changeId`
            if (idsToRemove.has(importId)) {
              idsToRemove.delete(importId)
              idsToRemove.add(newId)
            }
          }
        }
      } else {
        importId = this.generateKey(takenIds)
        takenIds.add(importId)
      }
      this.set(importId, importWeapon, !foundDupOrUpgrade)
    })

    // Shouldn't remove Somnia's signature
    const idtoRemoveArr = Array.from(idsToRemove).filter(
      (id) => this.get(id)?.key !== 'QuantumCatalyst'
    )
    if (result.keepWepArtiNotInImport || result.ignoreDups)
      result.weapons.notInImport = idtoRemoveArr.length
    else idtoRemoveArr.forEach((k) => this.remove(k))

    this.database.weapons.ensureEquipments()
  }

  findDups(
    weapon: IWeapon,
    idList = this.keys
  ): { duplicated: ICachedWeapon[]; upgraded: ICachedWeapon[] } {
    const { key, level, ascension, refinement } = weapon

    const weapons = idList
      .map((id) => this.get(id))
      .filter((a) => a) as ICachedWeapon[]
    const candidates = weapons.filter(
      (candidate) =>
        key === candidate.key &&
        level >= candidate.level &&
        ascension >= candidate.ascension &&
        refinement >= candidate.refinement
    )

    // Strictly upgraded weapons
    const upgraded = candidates
      .filter(
        (candidate) =>
          level > candidate.level ||
          ascension > candidate.ascension ||
          refinement > candidate.refinement
      )
      .sort((candidates) => (candidates.location === weapon.location ? -1 : 1))
    // Strictly duplicated weapons
    const duplicated = candidates
      .filter(
        (candidate) =>
          level === candidate.level &&
          ascension === candidate.ascension &&
          refinement === candidate.refinement
      )
      .sort((candidates) => (candidates.location === weapon.location ? -1 : 1))
    return { duplicated, upgraded }
  }
}

export function defaultInitialWeaponKey(type: WeaponTypeKey): WeaponKey {
  switch (type) {
    case 'sword':
      return 'DullBlade'
    case 'bow':
      return 'HuntersBow'
    case 'claymore':
      return 'WasterGreatsword'
    case 'polearm':
      return 'BeginnersProtector'
    case 'catalyst':
      return 'ApprenticesNotes'
    default:
      return 'DullBlade'
  }
}
export const defaultInitialWeapon = (
  type: WeaponTypeKey = 'sword'
): ICachedWeapon => initialWeapon(defaultInitialWeaponKey(type))

export const initialWeapon = (key: WeaponKey): ICachedWeapon => ({
  id: '',
  key,
  level: defaultWeaponLevel,
  ascension: defaultWeaponAscension,
  refinement: 1,
  location: '',
  lock: false,
})
