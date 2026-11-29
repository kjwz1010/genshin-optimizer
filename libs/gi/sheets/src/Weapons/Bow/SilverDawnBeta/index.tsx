import type { WeaponKey } from '@genshin-optimizer/gi/consts'
import { input, subscript } from '@genshin-optimizer/gi/wr'
import { st } from '../../../SheetUtil'
import type { IWeaponSheet } from '../../IWeaponSheet'
import { dataObjForWeaponSheet } from '../../util'
import { headerTemplate, WeaponSheet } from '../../WeaponSheet'

const key: WeaponKey = 'SilverDawnBeta'

const atk_arr = [-1, 0.4, 0.52, 0.64, 0.76, 0.88]
const critDMG_arr = [-1, 0.4, 0.52, 0.64, 0.76, 0.88]

const atk_ = subscript(input.weapon.refinement, atk_arr)
const stellarswirl_critDMG_ = subscript(input.weapon.refinement, critDMG_arr)
const stellarconduct_critDMG_ = subscript(input.weapon.refinement, critDMG_arr)

const data = dataObjForWeaponSheet(key, {
  premod: {
    atk_,
    stellarswirl_critDMG_,
    stellarconduct_critDMG_,
  },
})

const sheet: IWeaponSheet = {
  document: [
    {
      header: headerTemplate(key, st('base')),
      fields: [
        { node: atk_ },
        { node: stellarswirl_critDMG_ },
        { node: stellarconduct_critDMG_ },
      ],
    },
  ],
}
export default new WeaponSheet(sheet, data)
