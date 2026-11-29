import type { Database } from '@genshin-optimizer/common/database'
import {
  allGenderKeys,
  type GenderKey,
  isCharacterKey,
} from '@genshin-optimizer/gi/consts'
import type { IGOOD } from '@genshin-optimizer/gi/good'
import { z } from 'zod'
import type { ArtCharDatabase } from '../ArtCharDatabase'
import { DataEntry } from '../DataEntry'
import type { IGO, ImportResult } from '../exim'

// Schema with defaults - single source of truth
// Uses .catch() to provide fallback values for invalid data
const createDbMetaSchema = (defaultName: string) =>
  z.object({
    name: z.string().catch(defaultName),
    lastEdit: z.number().catch(0),
    gender: z
      .enum(allGenderKeys as unknown as [GenderKey, ...GenderKey[]])
      .catch('F'),
    optCharKey: z
      .string()
      .optional()
      .transform((k) => (k && isCharacterKey(k) ? k : undefined)),
  })

// Type derived from schema
export type IDBMeta = z.infer<ReturnType<typeof createDbMetaSchema>>

export class DBMetaEntry extends DataEntry<
  'dbMeta',
  'dbMeta',
  IDBMeta,
  IDBMeta
> {
  constructor(database: ArtCharDatabase) {
    const defaultName = (db: Database) => `数据库 ${db.storage.getDBIndex()}`
    super(
      database,
      'dbMeta',
      (db) => createDbMetaSchema(defaultName(db)).parse({}),
      'dbMeta'
    )
  }
  override validate(obj: unknown): IDBMeta | undefined {
    const defaultName = `数据库 ${this.database.storage.getDBIndex()}`
    const result = createDbMetaSchema(defaultName).safeParse(obj)
    if (!result.success) return undefined
    // Translate default names stored by older versions of this fork.
    const legacy = result.data.name.match(/^Database (\d+)$/)
    if (legacy) result.data.name = `数据库 ${legacy[1]}`
    return result.data
  }
  override importGOOD(go: IGO & IGOOD, _result: ImportResult): void {
    const data = go[this.dataKey]
    if (data) {
      // Don't copy over lastEdit data
      const { lastEdit, ...rest } = data as IDBMeta
      this.set(rest)
    }
  }
}
