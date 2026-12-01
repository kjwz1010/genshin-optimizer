import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { allStats } from '@genshin-optimizer/gi/stats'
import {
  equal,
  greaterEq,
  infoMut,
  input,
  min,
  percent,
  prod,
  subscript,
  sum,
  target,
  unequal,
} from '@genshin-optimizer/gi/wr'
import { cond, stg } from '../../SheetUtil'
import { CharacterSheet } from '../CharacterSheet'
import { charTemplates } from '../charTemplates'
import {
  dataObjForCharacterSheet,
  dmgNode,
  plungingDmgNodes,
  stellarTalentDmgNode,
} from '../dataUtil'
import type { TalentSheet } from '../ICharacterSheet.d'

const key: CharacterKey = 'AnastasiaBeta'
const skillParam_gen = allStats.char.skillParam[key]
const ct = charTemplates(key)

let a = 0,
  s = 0,
  b = 0
const dm = {
  normal: {
    hitArr: [
      skillParam_gen.auto[a++],
      skillParam_gen.auto[a++],
      skillParam_gen.auto[a++],
      skillParam_gen.auto[a++],
      skillParam_gen.auto[a++],
    ],
  },
  charged: {
    aimed: skillParam_gen.auto[a++],
    aimedCharged: skillParam_gen.auto[a++],
  },
  plunging: {
    dmg: skillParam_gen.auto[a++],
    low: skillParam_gen.auto[a++],
    high: skillParam_gen.auto[a++],
  },
  skill: {
    tapDmg: skillParam_gen.skill[s++],
    holdDmg: skillParam_gen.skill[s++],
    coronaDmg: skillParam_gen.skill[s++],
    coronaStellarconductDmg: skillParam_gen.skill[s++],
    coronaStellarswirlDmg: skillParam_gen.skill[s++],
    spear1Dmg: skillParam_gen.skill[s++],
    spear2Dmg: skillParam_gen.skill[s++],
    spear3Dmg: skillParam_gen.skill[s++],
    spear4Dmg: skillParam_gen.skill[s++],
    spear5Dmg: skillParam_gen.skill[s++],
    spear1StellarconductDmg: skillParam_gen.skill[s++],
    spear1StellarswirlDmg: skillParam_gen.skill[s++],
    spear2StellarconductDmg: skillParam_gen.skill[s++],
    spear2StellarswirlDmg: skillParam_gen.skill[s++],
    spear3StellarconductDmg: skillParam_gen.skill[s++],
    spear3StellarswirlDmg: skillParam_gen.skill[s++],
    spear4StellarconductDmg: skillParam_gen.skill[s++],
    spear4StellarswirlDmg: skillParam_gen.skill[s++],
    spear5StellarconductDmg: skillParam_gen.skill[s++],
    spear5StellarswirlDmg: skillParam_gen.skill[s++],
    coronaDuration: skillParam_gen.skill[s++][0],
    gloryDuration: skillParam_gen.skill[s++][0],
    cd: skillParam_gen.skill[s++][0],
  },
  burst: {
    burstDmg: skillParam_gen.burst[b++],
    stellarswirl_dmg_: skillParam_gen.burst[b++],
    coronaExtraStellarconductDmg: skillParam_gen.burst[b++],
    coronaExtraStellarswirlDmg: skillParam_gen.burst[b++],
    triumphStellarconductDmg: skillParam_gen.burst[b++],
    triumphStellarswirlDmg: skillParam_gen.burst[b++],
    eternalStellarconductDmg: skillParam_gen.burst[b++],
    eternalStellarswirlDmg: skillParam_gen.burst[b++],
    decree1Dmg: skillParam_gen.burst[b++],
    decree1StellarconductDmg: skillParam_gen.burst[b++],
    decree1StellarswirlDmg: skillParam_gen.burst[b++],
    decree2StellarconductDmg: skillParam_gen.burst[b++],
    decree2StellarswirlDmg: skillParam_gen.burst[b++],
    decree3StellarconductDmg: skillParam_gen.burst[b++],
    decree3StellarswirlDmg: skillParam_gen.burst[b++],
    mercyDuration: skillParam_gen.burst[b++][0],
    gloryDuration: skillParam_gen.burst[b++][0],
    cd: skillParam_gen.burst[b++][0],
    enerCost: skillParam_gen.burst[b++][0],
  },
  passive1: {
    critDMG_: skillParam_gen.passive1[0][0],
    duration: skillParam_gen.passive1[0][1],
  },
  passive2: {
    baseReactionInc: skillParam_gen.passive2[0][1],
  },
  passive3: {
    atkPer100: skillParam_gen.passive3![0][1],
    maxBaseDmgInc: skillParam_gen.passive3![0][2],
  },
  constellation1: {
    cryoAtk_: skillParam_gen.constellation1[0],
    eleMas: skillParam_gen.constellation1[1],
  },
  constellation2: {
    stellarswirl_critDMG_: skillParam_gen.constellation2[0],
    gloryDmgMult: skillParam_gen.constellation2[2],
    stellarswirl_specialDmg_: skillParam_gen.constellation2[4],
  },
  constellation4: {
    honorMult: skillParam_gen.constellation4[0],
  },
  constellation6: {
    team_stellarswirl_specialDmg_: skillParam_gen.constellation6[3],
    self_stellarswirl_specialDmg_: skillParam_gen.constellation6[5],
    triumphMult: skillParam_gen.constellation6[2],
    decree3Mult: skillParam_gen.constellation6[4],
  },
} as const

const [condGloryPath, condGlory] = cond(key, 'gloryMode')

const honorMult = sum(
  1,
  greaterEq(input.constellation, 4, dm.constellation4.honorMult)
)

const a1Team_critDMG_ = prod(percent(dm.passive1.critDMG_), honorMult)
const a2Team_stellarswirl_mult_ = percent(dm.passive2.baseReactionInc)
const a3Team_baseDmg_ = min(
  prod(input.total.atk, dm.passive3.atkPer100 / 100),
  dm.passive3.maxBaseDmgInc
)

const c1Cryo_atk_ = equal(
  target.charEle,
  'cryo',
  greaterEq(input.constellation, 1, prod(percent(dm.constellation1.cryoAtk_), honorMult))
)
const c1Other_eleMas = unequal(
  target.charEle,
  'cryo',
  greaterEq(input.constellation, 1, prod(dm.constellation1.eleMas, honorMult))
)

const c2Team_stellarswirl_critDMG_ = greaterEq(
  input.constellation,
  2,
  unequal(
    condGlory,
    'on',
    percent(dm.constellation2.stellarswirl_critDMG_)
  )
)
const c2Team_stellarswirl_specialDmg_ = greaterEq(
  input.constellation,
  2,
  percent(dm.constellation2.stellarswirl_specialDmg_)
)
const c6Team_stellarswirl_specialDmg_ = greaterEq(
  input.constellation,
  6,
  percent(dm.constellation6.team_stellarswirl_specialDmg_)
)
const c6Self_stellarswirl_specialDmg_ = greaterEq(
  input.constellation,
  6,
  percent(dm.constellation6.self_stellarswirl_specialDmg_)
)
const teamStellarswirl_specialDmg_ = sum(
  c2Team_stellarswirl_specialDmg_,
  c6Team_stellarswirl_specialDmg_
)
const burstTeam_stellarswirl_dmg_ = subscript(
  input.total.burstIndex,
  dm.burst.stellarswirl_dmg_,
  { unit: '%' }
)

const c2GloryMult = sum(
  1,
  greaterEq(
    input.constellation,
    2,
    equal(condGlory, 'on', dm.constellation2.gloryDmgMult - 1)
  )
)
const c6TriumphMult = prod(
  dm.constellation6.triumphMult,
  greaterEq(input.constellation, 6, 1)
)
const c6Decree3Mult = prod(
  dm.constellation6.decree3Mult,
  greaterEq(input.constellation, 6, 1),
  c2GloryMult
)

const normalHit = (arr: number[]) =>
  dmgNode('atk', arr, 'normal', undefined, c2GloryMult)

const dmgFormulas = {
  normal: {
    0: normalHit(dm.normal.hitArr[0]),
    1: normalHit(dm.normal.hitArr[1]),
    2: normalHit(dm.normal.hitArr[2]),
    3: normalHit(dm.normal.hitArr[2]),
    4: normalHit(dm.normal.hitArr[3]),
    5: normalHit(dm.normal.hitArr[3]),
    6: normalHit(dm.normal.hitArr[3]),
    7: normalHit(dm.normal.hitArr[4]),
  },
  charged: {
    aimed: dmgNode('atk', dm.charged.aimed, 'charged'),
    aimedCharged: dmgNode('atk', dm.charged.aimedCharged, 'charged'),
  },
  plunging: plungingDmgNodes('atk', dm.plunging),
  skill: {
    skillDmg: dmgNode('atk', dm.skill.tapDmg, 'skill'),
    holdDmg: dmgNode('atk', dm.skill.holdDmg, 'skill'),
    coronaDmg: dmgNode('atk', dm.skill.coronaDmg, 'skill'),
    coronaStellarconductDmg: stellarTalentDmgNode(
      'atk',
      dm.skill.coronaStellarconductDmg,
      'skill',
      'stellarconduct',
      'cryo'
    ),
    coronaStellarswirlDmg: stellarTalentDmgNode(
      'atk',
      dm.skill.coronaStellarswirlDmg,
      'skill',
      'stellarswirl',
      'cryo'
    ),
    spear1Dmg: dmgNode('atk', dm.skill.spear1Dmg, 'skill'),
    spear2Dmg: dmgNode('atk', dm.skill.spear2Dmg, 'skill'),
    spear3Dmg: dmgNode('atk', dm.skill.spear3Dmg, 'skill'),
    spear4Dmg: dmgNode('atk', dm.skill.spear4Dmg, 'skill'),
    spear5Dmg: dmgNode('atk', dm.skill.spear5Dmg, 'skill'),
    spear1StellarconductDmg: stellarTalentDmgNode(
      'atk',
      dm.skill.spear1StellarconductDmg,
      'skill',
      'stellarconduct',
      'cryo'
    ),
    spear1StellarswirlDmg: stellarTalentDmgNode(
      'atk',
      dm.skill.spear1StellarswirlDmg,
      'skill',
      'stellarswirl',
      'cryo'
    ),
    spear2StellarconductDmg: stellarTalentDmgNode(
      'atk',
      dm.skill.spear2StellarconductDmg,
      'skill',
      'stellarconduct',
      'cryo'
    ),
    spear2StellarswirlDmg: stellarTalentDmgNode(
      'atk',
      dm.skill.spear2StellarswirlDmg,
      'skill',
      'stellarswirl',
      'cryo'
    ),
    spear3StellarconductDmg: stellarTalentDmgNode(
      'atk',
      dm.skill.spear3StellarconductDmg,
      'skill',
      'stellarconduct',
      'cryo'
    ),
    spear3StellarswirlDmg: stellarTalentDmgNode(
      'atk',
      dm.skill.spear3StellarswirlDmg,
      'skill',
      'stellarswirl',
      'cryo'
    ),
    spear4StellarconductDmg: stellarTalentDmgNode(
      'atk',
      dm.skill.spear4StellarconductDmg,
      'skill',
      'stellarconduct',
      'cryo'
    ),
    spear4StellarswirlDmg: stellarTalentDmgNode(
      'atk',
      dm.skill.spear4StellarswirlDmg,
      'skill',
      'stellarswirl',
      'cryo'
    ),
    spear5StellarconductDmg: stellarTalentDmgNode(
      'atk',
      dm.skill.spear5StellarconductDmg,
      'skill',
      'stellarconduct',
      'cryo'
    ),
    spear5StellarswirlDmg: stellarTalentDmgNode(
      'atk',
      dm.skill.spear5StellarswirlDmg,
      'skill',
      'stellarswirl',
      'cryo'
    ),
  },
  burst: {
    burstDmg: dmgNode('atk', dm.burst.burstDmg, 'burst'),
    coronaExtraStellarconductDmg: stellarTalentDmgNode(
      'atk',
      dm.burst.coronaExtraStellarconductDmg,
      'burst',
      'stellarconduct',
      'cryo'
    ),
    coronaExtraStellarswirlDmg: stellarTalentDmgNode(
      'atk',
      dm.burst.coronaExtraStellarswirlDmg,
      'burst',
      'stellarswirl',
      'cryo'
    ),
    triumphStellarconductDmg: stellarTalentDmgNode(
      'atk',
      dm.burst.triumphStellarconductDmg,
      'burst',
      'stellarconduct',
      'cryo'
    ),
    triumphStellarswirlDmg: stellarTalentDmgNode(
      'atk',
      dm.burst.triumphStellarswirlDmg,
      'burst',
      'stellarswirl',
      'cryo'
    ),
    eternalStellarconductDmg: stellarTalentDmgNode(
      'atk',
      dm.burst.eternalStellarconductDmg,
      'burst',
      'stellarconduct',
      'cryo',
      undefined,
      c2GloryMult
    ),
    eternalStellarswirlDmg: stellarTalentDmgNode(
      'atk',
      dm.burst.eternalStellarswirlDmg,
      'burst',
      'stellarswirl',
      'cryo',
      undefined,
      c2GloryMult
    ),
    decree1Dmg: dmgNode(
      'atk',
      dm.burst.decree1Dmg,
      'burst',
      undefined,
      c2GloryMult
    ),
    decree1StellarconductDmg: stellarTalentDmgNode(
      'atk',
      dm.burst.decree1StellarconductDmg,
      'burst',
      'stellarconduct',
      'cryo',
      undefined,
      c2GloryMult
    ),
    decree1StellarswirlDmg: stellarTalentDmgNode(
      'atk',
      dm.burst.decree1StellarswirlDmg,
      'burst',
      'stellarswirl',
      'cryo',
      undefined,
      c2GloryMult
    ),
    decree2StellarconductDmg: stellarTalentDmgNode(
      'atk',
      dm.burst.decree2StellarconductDmg,
      'burst',
      'stellarconduct',
      'cryo',
      undefined,
      c2GloryMult
    ),
    decree2StellarswirlDmg: stellarTalentDmgNode(
      'atk',
      dm.burst.decree2StellarswirlDmg,
      'burst',
      'stellarswirl',
      'cryo',
      undefined,
      c2GloryMult
    ),
    decree3StellarconductDmg: stellarTalentDmgNode(
      'atk',
      dm.burst.decree3StellarconductDmg,
      'burst',
      'stellarconduct',
      'cryo',
      undefined,
      c2GloryMult
    ),
    decree3StellarswirlDmg: stellarTalentDmgNode(
      'atk',
      dm.burst.decree3StellarswirlDmg,
      'burst',
      'stellarswirl',
      'cryo',
      undefined,
      c2GloryMult
    ),
    c6TriumphDmg: stellarTalentDmgNode(
      'atk',
      dm.burst.triumphStellarswirlDmg,
      'burst',
      'stellarswirl',
      'cryo',
      undefined,
      c6TriumphMult
    ),
    c6Decree3Dmg: stellarTalentDmgNode(
      'atk',
      dm.burst.decree3StellarswirlDmg,
      'burst',
      'stellarswirl',
      'cryo',
      undefined,
      c6Decree3Mult
    ),
  },
}
const skillC5 = greaterEq(input.constellation, 5, 3)
const burstC3 = greaterEq(input.constellation, 3, 3)

export const data = dataObjForCharacterSheet(key, dmgFormulas, {
  premod: {
    skillBoost: skillC5,
    burstBoost: burstC3,
    stellarswirl_specialDmg_: c6Self_stellarswirl_specialDmg_,
  },
  teamBuff: {
    premod: {
      critDMG_: a1Team_critDMG_,
      atk_: c1Cryo_atk_,
      eleMas: c1Other_eleMas,
      stellarswirl_mult_: a2Team_stellarswirl_mult_,
      stellarconduct_baseDmg_: a3Team_baseDmg_,
      stellarswirl_baseDmg_: a3Team_baseDmg_,
      stellarswirl_critDMG_: c2Team_stellarswirl_critDMG_,
      stellarswirl_specialDmg_: teamStellarswirl_specialDmg_,
      stellarswirl_dmg_: burstTeam_stellarswirl_dmg_,
    },
  },
})

const sheet: TalentSheet = {
  auto: ct.talentTem('auto', [
    { text: ct.chg('auto.fields.normal') },
    {
      fields: [
        ...([0, 1, 2, 3, 4, 5, 6, 7] as const).map((i) => ({
          node: infoMut(dmgFormulas.normal[i], {
            name: ct.chg(`auto.skillParams.${i}`),
          }),
        })),
      ],
    },
    { text: ct.chg('auto.fields.charged') },
    {
      fields: [
        {
          node: infoMut(dmgFormulas.charged.aimed, {
            name: ct.chg('auto.skillParams.8'),
          }),
        },
        {
          node: infoMut(dmgFormulas.charged.aimedCharged, {
            name: ct.chg('auto.skillParams.9'),
          }),
        },
      ],
    },
    { text: ct.chg('auto.fields.plunging') },
    {
      fields: [
        { node: infoMut(dmgFormulas.plunging.dmg, { name: stg('plunging.dmg') }) },
        { node: infoMut(dmgFormulas.plunging.low, { name: stg('plunging.low') }) },
        {
          node: infoMut(dmgFormulas.plunging.high, {
            name: stg('plunging.high'),
          }),
        },
      ],
    },
  ]),

  skill: ct.talentTem('skill', [
    {
      fields: [
        {
          node: infoMut(dmgFormulas.skill.skillDmg, {
            name: ct.chg('skill.skillParams.0'),
          }),
        },
        {
          node: infoMut(dmgFormulas.skill.holdDmg, {
            name: ct.chg('skill.skillParams.1'),
          }),
        },
        {
          node: infoMut(dmgFormulas.skill.coronaDmg, {
            name: ct.chg('skill.skillParams.2'),
          }),
        },
        {
          node: infoMut(dmgFormulas.skill.coronaStellarconductDmg, {
            name: ct.chg('skill.skillParams.3'),
          }),
        },
        {
          node: infoMut(dmgFormulas.skill.coronaStellarswirlDmg, {
            name: ct.chg('skill.skillParams.4'),
          }),
        },
        ...[
          ['spear1Dmg', 5],
          ['spear2Dmg', 6],
          ['spear3Dmg', 7],
          ['spear4Dmg', 8],
          ['spear5Dmg', 9],
          ['spear1StellarconductDmg', 10],
          ['spear1StellarswirlDmg', 11],
          ['spear2StellarconductDmg', 12],
          ['spear2StellarswirlDmg', 13],
          ['spear3StellarconductDmg', 14],
          ['spear3StellarswirlDmg', 15],
          ['spear4StellarconductDmg', 16],
          ['spear4StellarswirlDmg', 17],
          ['spear5StellarconductDmg', 18],
          ['spear5StellarswirlDmg', 19],
        ].map(([node, i]) => ({
          node: infoMut(
            dmgFormulas.skill[node as keyof typeof dmgFormulas.skill],
            { name: ct.chg(`skill.skillParams.${i}`) }
          ),
        })),
        {
          text: ct.chg('skill.skillParams.20'),
          value: dm.skill.coronaDuration,
          unit: 's',
        },
        {
          text: ct.chg('skill.skillParams.21'),
          value: dm.skill.gloryDuration,
          unit: 's',
        },
        { text: stg('cd'), value: dm.skill.cd, unit: 's' },
      ],
    },
    ct.condTem('skill', {
      path: condGloryPath,
      value: condGlory,
      name: ct.ch('gloryCondName'),
      states: {
        on: {
          fields: [{ text: ct.ch('gloryCondDesc') }],
        },
      },
    }),
  ]),

  burst: ct.talentTem('burst', [
    {
      fields: [
        {
          node: infoMut(dmgFormulas.burst.burstDmg, {
            name: ct.chg('burst.skillParams.0'),
          }),
        },
        {
          node: infoMut(dmgFormulas.burst.coronaExtraStellarconductDmg, {
            name: ct.chg('burst.skillParams.2'),
          }),
        },
        {
          node: infoMut(dmgFormulas.burst.coronaExtraStellarswirlDmg, {
            name: ct.chg('burst.skillParams.3'),
          }),
        },
        {
          node: infoMut(dmgFormulas.burst.triumphStellarconductDmg, {
            name: ct.chg('burst.skillParams.4'),
          }),
        },
        {
          node: infoMut(dmgFormulas.burst.triumphStellarswirlDmg, {
            name: ct.chg('burst.skillParams.5'),
          }),
        },
        {
          node: infoMut(dmgFormulas.burst.eternalStellarconductDmg, {
            name: ct.chg('burst.skillParams.6'),
          }),
        },
        {
          node: infoMut(dmgFormulas.burst.eternalStellarswirlDmg, {
            name: ct.chg('burst.skillParams.7'),
          }),
        },
        {
          node: infoMut(dmgFormulas.burst.decree1Dmg, {
            name: ct.chg('burst.skillParams.8'),
          }),
        },
        ...[
          ['decree1StellarconductDmg', 9],
          ['decree1StellarswirlDmg', 10],
          ['decree2StellarconductDmg', 11],
          ['decree2StellarswirlDmg', 12],
          ['decree3StellarconductDmg', 13],
          ['decree3StellarswirlDmg', 14],
        ].map(([node, i]) => ({
          node: infoMut(
            dmgFormulas.burst[node as keyof typeof dmgFormulas.burst],
            { name: ct.chg(`burst.skillParams.${i}`) }
          ),
        })),
        {
          node: infoMut(dmgFormulas.burst.c6TriumphDmg, {
            name: ct.ch('c6TriumphDmg'),
          }),
        },
        {
          node: infoMut(dmgFormulas.burst.c6Decree3Dmg, {
            name: ct.ch('c6Decree3Dmg'),
          }),
        },
        { text: stg('cd'), value: dm.burst.cd, unit: 's' },
        { text: stg('energyCost'), value: dm.burst.enerCost },
      ],
    },
    ct.headerTem('burst', {
      teamBuff: true,
      fields: [{ node: burstTeam_stellarswirl_dmg_ }],
    }),
  ]),

  passive1: ct.talentTem('passive1', [
    ct.headerTem('passive1', {
      teamBuff: true,
      fields: [{ node: a1Team_critDMG_ }],
    }),
  ]),
  passive2: ct.talentTem('passive2', [
    ct.headerTem('passive2', {
      teamBuff: true,
      fields: [{ node: a2Team_stellarswirl_mult_ }],
    }),
  ]),
  passive3: ct.talentTem('passive3', [
    ct.headerTem('passive3', {
      teamBuff: true,
      fields: [{ node: a3Team_baseDmg_ }],
    }),
  ]),
  passive: ct.talentTem('passive'),
  constellation1: ct.talentTem('constellation1', [
    ct.headerTem('constellation1', {
      teamBuff: true,
      fields: [{ node: c1Cryo_atk_ }, { node: c1Other_eleMas }],
    }),
  ]),
  constellation2: ct.talentTem('constellation2', [
    ct.headerTem('constellation2', {
      teamBuff: true,
      fields: [
        { node: c2Team_stellarswirl_critDMG_ },
        { node: c2Team_stellarswirl_specialDmg_ },
      ],
    }),
  ]),
  constellation3: ct.talentTem('constellation3', [
    { fields: [{ node: burstC3 }] },
  ]),
  constellation4: ct.talentTem('constellation4'),
  constellation5: ct.talentTem('constellation5', [
    { fields: [{ node: skillC5 }] },
  ]),
  constellation6: ct.talentTem('constellation6', [
    ct.headerTem('constellation6', {
      teamBuff: true,
      fields: [{ node: c6Team_stellarswirl_specialDmg_ }],
    }),
  ]),
}
export default new CharacterSheet(sheet, data)
