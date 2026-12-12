import {
  zodBoolean,
  zodBoundedNumber,
  zodClampedNumber,
  zodEnum,
  zodEnumWithDefault,
  zodFilteredArray,
} from '@genshin-optimizer/common/database'
import {
  type AscensionKey,
  allLocationCharacterKeys,
  allWeaponKeys,
  type RefinementKey,
  validateWeaponLevelAsc,
  type WeaponKey,
} from '@genshin-optimizer/gi/consts'
import { allStats } from '@genshin-optimizer/gi/stats'
import { z } from 'zod'
import { getEquipmentLocations } from '../equipment'

const weaponBaseSchema = z
  .object({
    key: zodEnum(allWeaponKeys),
    level: zodClampedNumber(1, 90, 1),
    ascension: zodClampedNumber(0, 6, 0) as z.ZodType<AscensionKey>,
    refinement: zodBoundedNumber(1, 5, 1) as z.ZodType<RefinementKey>,
    location: zodEnumWithDefault(
      [...allLocationCharacterKeys, ''] as const,
      ''
    ),
    locations: zodFilteredArray(allLocationCharacterKeys, []).optional(),
    lock: zodBoolean(),
  })
  .passthrough()

export const weaponSchema = weaponBaseSchema
  .refine((data) => !!allStats.weapon.data[data.key], {
    message: 'Invalid weapon key',
  })
  .refine(
    (data) => {
      const weaponData = allStats.weapon.data[data.key]
      return getEquipmentLocations(data).every(
        (location) =>
          allStats.char.data[location]?.weaponType === weaponData?.weaponType
      )
    },
    { message: 'Weapon type does not match character' }
  )
  .transform((data) => {
    const rarity = allStats.weapon.data[data.key]?.rarity
    if (!rarity) throw new Error('Invalid weapon key')
    const { level, ascension } = validateWeaponLevelAsc(
      data.level,
      data.ascension,
      rarity
    )

    const locations = [...new Set(getEquipmentLocations(data))]
    return {
      key: data.key as WeaponKey,
      level,
      ascension,
      refinement: data.refinement,
      location: locations.length ? locations[0] : ('' as const),
      ...(locations.length > 1 ? { locations } : {}),
      lock: data.lock,
    }
  })

export type IWeapon = z.infer<typeof weaponSchema>

export function parseWeapon(obj: unknown): IWeapon | undefined {
  const result = weaponSchema.safeParse(obj)
  return result.success ? result.data : undefined
}
