import type { ArtifactSetKey } from '@genshin-optimizer/gi/consts'
import { cmpGE } from '@genshin-optimizer/pando/engine'
import { allBoolConditionals, ownBuff, percent } from '../util'
import { artCount, registerArt } from './util'

const key: ArtifactSetKey = 'EpochalAdventBeta'
const count = artCount(key)
const { '4Starfire': starfire } = allBoolConditionals(key)

// Pando has no element/reaction crit-rate stats, so approximate with critRate_.
export default registerArt(
  key,
  ownBuff.premod.atk_.add(cmpGE(count, 2, percent(0.18))),
  ownBuff.premod.critRate_.add(starfire.ifOn(cmpGE(count, 4, percent(0.2))))
)
