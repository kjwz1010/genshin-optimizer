import type { IArtifact, IWeapon } from '@genshin-optimizer/gi/good'
import { getEquipmentLocations } from '@genshin-optimizer/gi/good'
import type { ArtCharDatabase } from '../ArtCharDatabase'
import { DataManager } from '../DataManager'

export class EquipmentDataManager<
  DataKey extends 'artifacts' | 'weapons',
  Stored extends IArtifact | IWeapon,
  Cached extends Stored,
> extends DataManager<string, DataKey, Cached, Stored, ArtCharDatabase> {
  override set(
    id: string,
    update: Partial<Stored> | ((old: Stored) => Partial<Stored> | void | false),
    notify = true
  ): boolean {
    // A single location equips one character. An explicit list replaces all wearers.
    const normalize = (patch: Partial<Stored>) => {
      if (patch.locations !== undefined || patch.location === undefined)
        return patch
      const current = this.get(id)
      const locations = current ? getEquipmentLocations(current) : []
      return {
        ...patch,
        locations: patch.location ? [...locations, patch.location] : [],
      }
    }
    if (typeof update !== 'function')
      return super.set(id, normalize(update), notify)
    return super.set(
      id,
      (old) => {
        const patch = update(old)
        return patch && normalize(patch)
      },
      notify
    )
  }
}
