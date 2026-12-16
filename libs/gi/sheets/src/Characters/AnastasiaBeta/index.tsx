import {
  allElementKeys,
  allStellarReactionKeys,
  type CharacterKey,
} from '@genshin-optimizer/gi/consts'
import { allStats } from '@genshin-optimizer/gi/stats'
import {
  type NumNode,
  compareEq,
  equal,
  frac,
  greaterEq,
  infoMut,
  input,
  max,
  min,
  percent,
  prod,
  subscript,
  sum,
  tally,
  target,
  threshold,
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
    stellar_dmg_: skillParam_gen.burst[b++],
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
    sharedHonorMult: skillParam_gen.constellation1[2],
  },
  constellation2: {
    stellar_critDMG_: skillParam_gen.constellation2[0],
    gloryDmgMult: skillParam_gen.constellation2[2],
    stellar_specialDmg_: skillParam_gen.constellation2[4],
  },
  constellation4: {
    honorMult: skillParam_gen.constellation4[0],
  },
  constellation6: {
    team_stellar_specialDmg_: skillParam_gen.constellation6[3],
    self_stellar_specialDmg_: skillParam_gen.constellation6[5],
    triumphMult: skillParam_gen.constellation6[2],
    decree3Mult: skillParam_gen.constellation6[4],
  },
} as const

const [condGloryPath, condGlory] = cond(key, 'gloryMode')

const [sealPath, sealed] = cond(key, 'sealed')
const partySize = sum(...allElementKeys.map((element) => tally[element]))
const otherMembers = sum(partySize, -1)
const otherCryo = sum(tally.cryo, -1)
const nonCryo = sum(partySize, prod(-1, tally.cryo))
const honorMult = greaterEq(
  input.asc,
  1,
  sum(1, greaterEq(input.constellation, 4, dm.constellation4.honorMult))
)
// Mercy shares Anastasia's Cryo Honor. Glory transfers each ally's
// original bonus, so a non-Cryo ally grants EM even to Anastasia.
const mercyShare = prod(
  threshold(input.constellation, 1, dm.constellation1.sharedHonorMult, 1),
  frac(1, max(0, sum(otherMembers, -1)))
)
const isSealed = greaterEq(partySize, 2, equal(sealed, 'on', 1))
const keepsOwnHonor = threshold(
  input.constellation,
  1,
  1,
  compareEq(
    isSealed,
    1,
    compareEq(
      condGlory,
      'on',
      equal(target.charKey, key, 1),
      unequal(target.charKey, key, 1)
    ),
    1
  )
)
const receivesFromTeam = prod(
  isSealed,
  equal(condGlory, 'on', 1),
  equal(target.charKey, key, 1)
)
const receivesFromAnna = prod(
  isSealed,
  unequal(condGlory, 'on', 1),
  unequal(target.charKey, key, mercyShare)
)
const a1Team_critDMG_ = prod(
  percent(dm.passive1.critDMG_),
  honorMult,
  sum(keepsOwnHonor, receivesFromAnna, prod(receivesFromTeam, otherMembers))
)
const polestarBonusStacks = greaterEq(input.asc, 4, 1)
const a2Team_stellarswirl_mult_ = greaterEq(
  input.asc,
  4,
  percent(dm.passive2.baseReactionInc)
)
const a3Team_baseDmg_ = min(
  prod(input.total.atk, dm.passive3.atkPer100 / 100),
  dm.passive3.maxBaseDmgInc
)
const honorAtk = greaterEq(
  input.constellation,
  1,
  prod(percent(dm.constellation1.cryoAtk_), honorMult)
)
const honorEM = greaterEq(
  input.constellation,
  1,
  prod(dm.constellation1.eleMas, honorMult)
)
const c1Cryo_atk_ = prod(
  honorAtk,
  sum(
    equal(target.charEle, 'cryo', 1),
    receivesFromAnna,
    prod(receivesFromTeam, otherCryo)
  )
)
const c1Other_eleMas = prod(
  honorEM,
  sum(unequal(target.charEle, 'cryo', 1), prod(receivesFromTeam, nonCryo))
)

const c2Team_stellar_critDMG_ = greaterEq(
  input.constellation,
  2,
  unequal(condGlory, 'on', percent(dm.constellation2.stellar_critDMG_))
)
const c2Team_stellar_specialDmg_ = greaterEq(
  input.constellation,
  2,
  percent(dm.constellation2.stellar_specialDmg_)
)
const c6Team_stellar_specialDmg_ = greaterEq(
  input.constellation,
  6,
  unequal(condGlory, 'on', percent(dm.constellation6.team_stellar_specialDmg_))
)
const c6Self_stellar_specialDmg_ = greaterEq(
  input.constellation,
  6,
  equal(condGlory, 'on', percent(dm.constellation6.self_stellar_specialDmg_))
)
const teamStellar_specialDmg_ = sum(
  c2Team_stellar_specialDmg_,
  c6Team_stellar_specialDmg_
)
const burstTeam_stellar_dmg_ = unequal(
  condGlory,
  'on',
  subscript(input.total.burstIndex, dm.burst.stellar_dmg_, { unit: '%' })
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
  greaterEq(input.constellation, 6, unequal(condGlory, 'on', 1))
)
const c6Decree3Mult = prod(
  dm.constellation6.decree3Mult,
  greaterEq(input.constellation, 6, equal(condGlory, 'on', 1)),
  c2GloryMult
)

// The extra Judgment borrows all Honors even before Glory seals the team.
const c6ExtraHonor = unequal(sealed, 'on', 1)
const c6JudgmentBonus = {
  premod: {
    atk_: prod(c6ExtraHonor, otherCryo, honorAtk),
    eleMas: prod(c6ExtraHonor, nonCryo, honorEM),
    critDMG_: prod(
      c6ExtraHonor,
      otherMembers,
      honorMult,
      percent(dm.passive1.critDMG_)
    ),
  },
}

const normalHit = (arr: number[]) =>
  dmgNode('atk', arr, 'normal', undefined, c2GloryMult)

function spearHit(
  multiplier: number[],
  reaction?: 'stellarconduct' | 'stellarswirl'
) {
  return reaction
    ? stellarTalentDmgNode(
        'atk',
        multiplier,
        'skill',
        reaction,
        'cryo',
        undefined,
        c2GloryMult
      )
    : dmgNode('atk', multiplier, 'skill', undefined, c2GloryMult)
}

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
    spear1Dmg: spearHit(dm.skill.spear1Dmg),
    spear2Dmg: spearHit(dm.skill.spear2Dmg),
    spear3Dmg: spearHit(dm.skill.spear3Dmg),
    spear4Dmg: spearHit(dm.skill.spear4Dmg),
    spear5Dmg: spearHit(dm.skill.spear5Dmg),
    spear1StellarconductDmg: spearHit(
      dm.skill.spear1StellarconductDmg,
      'stellarconduct'
    ),
    spear1StellarswirlDmg: spearHit(
      dm.skill.spear1StellarswirlDmg,
      'stellarswirl'
    ),
    spear2StellarconductDmg: spearHit(
      dm.skill.spear2StellarconductDmg,
      'stellarconduct'
    ),
    spear2StellarswirlDmg: spearHit(
      dm.skill.spear2StellarswirlDmg,
      'stellarswirl'
    ),
    spear3StellarconductDmg: spearHit(
      dm.skill.spear3StellarconductDmg,
      'stellarconduct'
    ),
    spear3StellarswirlDmg: spearHit(
      dm.skill.spear3StellarswirlDmg,
      'stellarswirl'
    ),
    spear4StellarconductDmg: spearHit(
      dm.skill.spear4StellarconductDmg,
      'stellarconduct'
    ),
    spear4StellarswirlDmg: spearHit(
      dm.skill.spear4StellarswirlDmg,
      'stellarswirl'
    ),
    spear5StellarconductDmg: spearHit(
      dm.skill.spear5StellarconductDmg,
      'stellarconduct'
    ),
    spear5StellarswirlDmg: spearHit(
      dm.skill.spear5StellarswirlDmg,
      'stellarswirl'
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
    c6TriumphStellarconductDmg: stellarTalentDmgNode(
      'atk',
      dm.burst.triumphStellarconductDmg,
      'burst',
      'stellarconduct',
      'cryo',
      undefined,
      c6TriumphMult
    ),
    c6Decree3StellarconductDmg: stellarTalentDmgNode(
      'atk',
      dm.burst.decree3StellarconductDmg,
      'burst',
      'stellarconduct',
      'cryo',
      c6JudgmentBonus,
      c6Decree3Mult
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
      c6JudgmentBonus,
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
    stellarconduct_specialDmg_: { ...c6Self_stellar_specialDmg_ },
    stellarswirl_specialDmg_: c6Self_stellar_specialDmg_,
  },
  teamBuff: {
    tally: { polestarBonusStacks },
    premod: {
      critDMG_: a1Team_critDMG_,
      atk_: c1Cryo_atk_,
      eleMas: c1Other_eleMas,
      stellarswirl_mult_: a2Team_stellarswirl_mult_,
      stellarconduct_baseDmg_: { ...a3Team_baseDmg_ },
      stellarswirl_baseDmg_: a3Team_baseDmg_,
      stellarconduct_critDMG_: { ...c2Team_stellar_critDMG_ },
      stellarswirl_critDMG_: c2Team_stellar_critDMG_,
      stellarconduct_specialDmg_: { ...teamStellar_specialDmg_ },
      stellarswirl_specialDmg_: teamStellar_specialDmg_,
      stellarconduct_dmg_: { ...burstTeam_stellar_dmg_ },
      stellarswirl_dmg_: burstTeam_stellar_dmg_,
    },
  },
})

function stellarFields(
  node: NumNode,
  stat: 'dmg_' | 'baseDmg_' | 'critDMG_' | 'specialDmg_',
  isTeamBuff = true
) {
  return allStellarReactionKeys.map((reaction) => ({
    node: {
      ...node,
      info: {
        ...input.premod[`${reaction}_${stat}`].info,
        prefix: undefined,
        isTeamBuff,
      },
    },
  }))
}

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
        {
          node: infoMut(dmgFormulas.plunging.dmg, {
            name: stg('plunging.dmg'),
          }),
        },
        {
          node: infoMut(dmgFormulas.plunging.low, {
            name: stg('plunging.low'),
          }),
        },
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
          node: infoMut(dmgFormulas.burst.c6TriumphStellarconductDmg, {
            name: ct.ch('c6TriumphStellarconductDmg'),
          }),
        },
        {
          node: infoMut(dmgFormulas.burst.c6Decree3StellarconductDmg, {
            name: ct.ch('c6Decree3StellarconductDmg'),
          }),
        },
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
      fields: stellarFields(burstTeam_stellar_dmg_, 'dmg_'),
    }),
  ]),

  passive1: ct.talentTem('passive1', [
    ct.condTem('passive1', {
      path: sealPath,
      value: sealed,
      name: ct.ch('sealName'),
      canShow: greaterEq(partySize, 2, 1),
      states: { on: { fields: [{ text: ct.ch('sealDesc') }] } },
    }),
    ct.headerTem('passive1', {
      teamBuff: true,
      fields: [{ node: a1Team_critDMG_ }],
    }),
  ]),
  passive2: ct.talentTem('passive2', [
    ct.headerTem('passive2', {
      teamBuff: true,
      fields: [
        { text: ct.ch('polestarBonus'), value: 1 },
        { node: a2Team_stellarswirl_mult_ },
      ],
    }),
  ]),
  passive3: ct.talentTem('passive3', [
    ct.headerTem('passive3', {
      teamBuff: true,
      fields: stellarFields(a3Team_baseDmg_, 'baseDmg_'),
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
        ...stellarFields(c2Team_stellar_critDMG_, 'critDMG_'),
        ...stellarFields(c2Team_stellar_specialDmg_, 'specialDmg_'),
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
    { fields: stellarFields(c6Self_stellar_specialDmg_, 'specialDmg_', false) },
    ct.headerTem('constellation6', {
      teamBuff: true,
      fields: stellarFields(c6Team_stellar_specialDmg_, 'specialDmg_'),
    }),
  ]),
}
export default new CharacterSheet(sheet, data)
