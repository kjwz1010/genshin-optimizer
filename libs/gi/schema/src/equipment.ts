import type {
  LocationCharacterKey,
  LocationKey,
} from '@genshin-optimizer/gi/consts'

export function getEquipmentLocations({
  location,
  locations,
}: {
  location: LocationKey
  locations?: LocationCharacterKey[]
}) {
  return locations ?? (location ? [location] : [])
}
