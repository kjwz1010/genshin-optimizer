import { SandboxStorage } from '@genshin-optimizer/common/database'
import { currentDBVersion, migrate, migrateGOOD } from './migrate'

const legacyDisplayTeam = {
  sortType: 'name',
  ascending: false,
  charKeys: [],
  searchTerm: '',
}

describe('migrate v27 team list sort default', () => {
  test('migrateGOOD switches the legacy name sort to created order', () => {
    const good = migrateGOOD({
      dbVersion: 26,
      display_team: legacyDisplayTeam,
    } as any)

    expect(good.dbVersion).toEqual(27)
    expect(good.display_team).toMatchObject({
      sortType: 'created',
      ascending: true,
    })
  })

  test('migrate switches the stored legacy name sort to created order', () => {
    const storage = new SandboxStorage({})
    storage.setDBVersion(26)
    storage.set('display_team', legacyDisplayTeam)

    migrate(storage)

    expect(storage.getDBVersion()).toEqual(27)
    expect(storage.get('display_team')).toMatchObject({
      sortType: 'created',
      ascending: true,
    })
  })

  test('keeps an explicitly chosen lastEdit sort', () => {
    const storage = new SandboxStorage({})
    storage.setDBVersion(26)
    storage.set('display_team', { ...legacyDisplayTeam, sortType: 'lastEdit' })

    migrate(storage)

    expect(storage.getDBVersion()).toEqual(currentDBVersion)
    expect(storage.get('display_team')).toMatchObject({
      sortType: 'lastEdit',
    })
  })
})
