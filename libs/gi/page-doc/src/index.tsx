import { CardThemed, CodeBlock, SqBadge } from '@genshin-optimizer/common/ui'
import {
  allArtifactSetKeys,
  allLocationCharacterKeys,
  allWeaponKeys,
  charKeyToLocGenderedCharKey,
} from '@genshin-optimizer/gi/consts'
import { useDatabase, useDBMeta } from '@genshin-optimizer/gi/db-ui'
import { allStats } from '@genshin-optimizer/gi/stats'
import { statPercent } from '@genshin-optimizer/gi/ui'
import ArrowRightAltIcon from '@mui/icons-material/ArrowRightAlt'
import {
  Box,
  CardContent,
  Divider,
  Grid,
  Link as MuiLink,
  Skeleton,
  Tab,
  Tabs,
  Typography,
} from '@mui/material'
import { Suspense } from 'react'
import ReactGA from 'react-ga4'
import { useTranslation } from 'react-i18next'
import { Link, Route, Routes, useMatch } from 'react-router-dom'

export default function PageDocumentation() {
  // const { t } = useTranslation("documentation")
  ReactGA.send({ hitType: 'pageview', page: '/doc' })

  const {
    params: { currentTab },
  } = useMatch('/doc/:currentTab') ?? { params: { currentTab: '' } }

  return (
    <CardThemed>
      <Grid container sx={{ px: 2, py: 1 }}>
        <Grid
          sx={{
            flexGrow: 1,
          }}
        >
          <Typography variant="h6">文档</Typography>
        </Grid>
        <Grid>
          <Typography variant="h6">
            <SqBadge color="info">版本 3</SqBadge>
          </Typography>
        </Grid>
      </Grid>
      <Divider />
      <CardContent>
        <Grid container spacing={1}>
          <Grid
            size={{
              xs: 12,
              md: 2,
            }}
          >
            <CardThemed bgt="light" sx={{ height: '100%' }}>
              <Tabs
                orientation="vertical"
                value={currentTab}
                aria-label="文档导航"
                sx={{ borderRight: 1, borderColor: 'divider' }}
              >
                <Tab
                  label="总览"
                  value=""
                  component={Link}
                  nativeButton={false}
                  to=""
                />
                <Tab
                  label={'键名规则'}
                  value="KeyNaming"
                  component={Link}
                  nativeButton={false}
                  to="KeyNaming"
                />
                <Tab
                  label={'属性键 StatKey'}
                  value="StatKey"
                  component={Link}
                  nativeButton={false}
                  to="StatKey"
                />
                <Tab
                  label={'套装键 ArtifactSetKey'}
                  value="ArtifactSetKey"
                  component={Link}
                  nativeButton={false}
                  to="ArtifactSetKey"
                />
                <Tab
                  label={'角色键 CharacterKey'}
                  value="CharacterKey"
                  component={Link}
                  nativeButton={false}
                  to="CharacterKey"
                />
                <Tab
                  label={'武器键 WeaponKey'}
                  value="WeaponKey"
                  component={Link}
                  nativeButton={false}
                  to="WeaponKey"
                />
                <Tab
                  label={'材料键 MaterialKey'}
                  value="MaterialKey"
                  component={Link}
                  nativeButton={false}
                  to="MaterialKey"
                />
                <Tab
                  label={'版本历史'}
                  value="VersionHistory"
                  component={Link}
                  nativeButton={false}
                  to="VersionHistory"
                />
              </Tabs>
            </CardThemed>
          </Grid>
          <Grid
            size={{
              xs: 12,
              md: 10,
            }}
          >
            <CardThemed bgt="light" sx={{ height: '100%' }}>
              <CardContent>
                <Suspense
                  fallback={
                    <Skeleton variant="rectangular" width="100%" height={600} />
                  }
                >
                  <Routes>
                    <Route index element={<Overview />} />
                    <Route
                      path="/VersionHistory"
                      element={<VersionHistoryPane />}
                    />
                    <Route path="/MaterialKey" element={<MaterialKeyPane />} />
                    <Route
                      path="/ArtifactSetKey"
                      element={<ArtifactSetKeyPane />}
                    />
                    <Route path="/WeaponKey" element={<WeaponKeyPane />} />
                    <Route
                      path="/CharacterKey"
                      element={<CharacterKeyPane />}
                    />
                    <Route path="/StatKey" element={<StatKeyPane />} />
                    <Route path="/KeyNaming" element={<KeyNamingPane />} />
                  </Routes>
                </Suspense>
              </CardContent>
            </CardThemed>
          </Grid>
        </Grid>
      </CardContent>
    </CardThemed>
  )
}

const goodCode = `interface IGOOD {
  format: "GOOD" // 用于识别此数据格式的标识。
  version: number // GOOD API 版本号。
  source: string // 生成此数据的应用。
  characters?: ICharacter[]
  artifacts?: IArtifact[]
  weapons?: IWeapon[]
  materials?: { // 版本 2 新增
    [key:MaterialKey]: number
  }
}`

const artifactCode = `interface IArtifact {
  setKey: SetKey //例如 "GladiatorsFinale"
  slotKey: SlotKey //例如 "plume"
  level: number //含 0-20
  rarity: number //含 1-5
  mainStatKey: StatKey
  location: CharacterKey|"" //"" 表示未装备。
  lock: boolean //该圣遗物是否在游戏内被锁定。
  substats: ISubstat[]
  // 以下为 GOOD 3 新增
  totalRolls?: number // 有效五星圣遗物为 3-9，包含初始词条数
  astralMark?: boolean // 游戏内的收藏星标
  elixirCrafted?: boolean // 标记该圣遗物是否由祝圣之霜制作。此类圣遗物必定拥有主词条，且前两个副词条各额外获得 2 次强化
  unactivatedSubstats?: ISubstat[] // 尚未激活的副词条。副词条一旦激活，就应移入 \`substats\`
}

interface ISubstat {
  key: StatKey //例如 "critDMG_"
  value: number //例如 19.4
  // 以下为 GOOD 3 新增
  initialValue?: number // 该圣遗物的初始强化数值（若已知）。它包含该属性的第一次强化，即使这次强化最初并未显示，例如来自 \`unactivatedSubstats\`
}

type SlotKey = "flower" | "plume" | "sands" | "goblet" | "circlet"`

const weaponCode = `interface IWeapon {
  key: WeaponKey //"CrescentPike"
  level: number //含 1-90
  ascension: number //含 0-6。用于区分 80/90 与 80/80
  refinement: number //含 1-5
  location: CharacterKey | "" //"" 表示未装备。
  lock: boolean //该武器是否在游戏内被锁定。
}`
const characterCode = `interface ICharacter {
  key: CharacterKey //例如 "Rosaria"
  level: number //含 1-100
  constellation: number //含 0-6
  ascension: number //含 0-6。用于区分 80/90 与 80/80
  talent: { //不含命之座提供的加成。含 1-15
    auto: number
    skill: number
    burst: number
  }
}`

function Overview() {
  return (
    <>
      <Typography gutterBottom variant="h4">
        Genshin Open Object Description (GOOD)
      </Typography>
      <Typography gutterBottom>
        <strong>GOOD</strong> 是一种数据格式描述，用于将原神数据映射为可解析的
        JSON。其目的是提供一套标准化格式，让原神开发者／程序员无需手动转换即可转移数据。
      </Typography>
      <Typography gutterBottom>
        自 6.0.0 版本起，Genshin Optimizer 的数据库导出数据符合此格式。
      </Typography>
      <CodeBlock text={goodCode} />
      <br />
      <Typography gutterBottom variant="h4">
        圣遗物数据表示
      </Typography>
      <CodeBlock text={artifactCode} />
      <br />
      <Typography gutterBottom variant="h4">
        武器数据表示
      </Typography>
      <CodeBlock text={weaponCode} />
      <br />
      <Typography gutterBottom variant="h4">
        角色数据表示
      </Typography>
      <CodeBlock text={characterCode} />
    </>
  )
}
function KeyNamingPane() {
  return (
    <CardThemed>
      <CardContent>
        <Typography>键名规则</Typography>
      </CardContent>
      <Divider />
      <CardContent>
        <Typography gutterBottom>
          GOOD 格式中的键，例如圣遗物套装键、武器键、角色键，全部采用{' '}
          <strong>PascalCase</strong>
          。在不发生重命名的情况下，这样的命名可以直接由游戏内文本推导出来。若确实需要重命名，则标准必须提升版本号。（最近一次变更是
          1.2 版本，当时原型系列武器被重命名）
        </Typography>
        <Typography gutterBottom>
          {' '}
          要从某个具体名称推导出 PascalCase
          键名，先去掉名称中的所有符号，再将每个单词的首字母大写：
        </Typography>
        <Typography>
          <code>Gladiator's Finale</code>{' '}
          <ArrowRightAltIcon sx={{ verticalAlign: 'bottom' }} />{' '}
          <code>GladiatorsFinale</code>
        </Typography>
        <Typography>
          <code>Spirit Locket of Boreas</code>{' '}
          <ArrowRightAltIcon sx={{ verticalAlign: 'bottom' }} />{' '}
          <code>SpiritLocketOfBoreas</code>
        </Typography>
        <Typography>
          <code>"The Catch"</code>{' '}
          <ArrowRightAltIcon sx={{ verticalAlign: 'bottom' }} />{' '}
          <code>TheCatch</code>
        </Typography>
      </CardContent>
    </CardThemed>
  )
}

function StatKeyPane() {
  const { t: tk } = useTranslation('statKey_gen')
  const statKeys = [
    'hp',
    'hp_',
    'atk',
    'atk_',
    'def',
    'def_',
    'eleMas',
    'enerRech_',
    'heal_',
    'critRate_',
    'critDMG_',
    'physical_dmg_',
    'anemo_dmg_',
    'geo_dmg_',
    'electro_dmg_',
    'hydro_dmg_',
    'pyro_dmg_',
    'cryo_dmg_',
    'dendro_dmg_',
  ] as const
  const statKeysCode = `type StatKey\n  = ${statKeys
    .map((k) => `"${k}" //${tk(k)}${statPercent(k)}`)
    .join('\n  | ')}`
  return (
    <>
      <Typography gutterBottom variant="h4">
        StatKey
      </Typography>
      <CodeBlock text={statKeysCode} />
    </>
  )
}
function ArtifactSetKeyPane() {
  const { t } = useTranslation('artifactNames_gen')
  const artSetKeysCode = `type ArtifactSetKey\n  = ${[
    ...new Set(allArtifactSetKeys),
  ]
    .sort()
    .map((k) => `"${k}" //${t(`artifactNames_gen:${k}`)}`)
    .join('\n  | ')}`
  return (
    <>
      <Typography gutterBottom variant="h4">
        ArtifactSetKey
      </Typography>
      <CodeBlock text={artSetKeysCode} />
    </>
  )
}
function CharacterKeyPane() {
  const { t } = useTranslation('charNames_gen')
  const database = useDatabase()
  const { gender } = useDBMeta()
  const charKeysCode = `type CharacterKey\n  = ${[
    ...new Set(allLocationCharacterKeys),
  ]
    .sort()
    .map(
      (k) =>
        `"${k}" //${t(
          `charNames_gen:${charKeyToLocGenderedCharKey(
            database.chars.LocationToCharacterKey(k),
            gender
          )}`
        )}`
    )
    .join('\n  | ')}`
  return (
    <>
      <Typography gutterBottom variant="h4">
        CharacterKey
      </Typography>
      <CodeBlock text={charKeysCode} />
    </>
  )
}
function WeaponKeyPane() {
  const { t } = useTranslation('weaponNames_gen')
  const weaponKeysCode = `type WeaponKey\n  = ${[...new Set(allWeaponKeys)]
    .sort()
    .map((k) => `"${k}" //${t(`weaponNames_gen:${k}`)}`)
    .join('\n  | ')}`
  return (
    <>
      <Typography gutterBottom variant="h4">
        WeaponKey
      </Typography>
      <CodeBlock text={weaponKeysCode} />
    </>
  )
}
function MaterialKeyPane() {
  const { t } = useTranslation('material_gen')
  const weaponKeysCode = `type MaterialKey\n  = ${Object.keys(allStats.material)
    .sort()
    .map((k) => `"${k}" // ${t(`${k}.name`)}`)
    .join('\n  | ')}`
  return (
    <>
      <Typography gutterBottom variant="h4">
        MaterialKey
      </Typography>
      <Typography gutterBottom>
        材料名称取自英文本地化的名称，再转换为{' '}
        <MuiLink component={Link} to="KeyNaming">
          <code>PascalCase</code>
        </MuiLink>
        。
      </Typography>
      <CodeBlock text={weaponKeysCode} />
    </>
  )
}

function VersionHistoryPane() {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <Typography gutterBottom variant="h4">
        版本历史
      </Typography>
      <CardThemed>
        <CardContent>
          <Typography>版本 1</Typography>
        </CardContent>
        <Divider />
        <CardContent>
          <Typography>
            创建通用的 <code>IGOOD</code> 格式，包含角色、武器、圣遗物字段。
          </Typography>
        </CardContent>
      </CardThemed>
      <CardThemed>
        <CardContent>
          <Typography>版本 2</Typography>
        </CardContent>
        <Divider />
        <CardContent>
          <Typography>
            为 <code>IGOOD</code> 新增 <code>materials</code>{' '}
            字段。其余字段保持不变。V2 向后兼容 V1。
          </Typography>
        </CardContent>
      </CardThemed>
      <CardThemed>
        <CardContent>
          <Typography>版本 3</Typography>
        </CardContent>
        <Divider />
        <CardContent>
          <Typography>
            为 <code>IArtifact</code>{' '}
            新增字段，用于表示游戏内的新属性、记录初始强化数值以支持重铸（reroll）信息，并帮助区分五星圣遗物的三词条与四词条初始状态。其余字段保持不变。V3
            向后兼容 V2。
            <br />
            <code>IArtifact</code> 的新增字段：{' '}
            <code>
              totalRolls, astralMark, elixirCrafted, unactivatedSubstats
            </code>
            <br />
            <code>ISubstat</code> 的新增字段： <code>initialValue</code>
          </Typography>
        </CardContent>
      </CardThemed>
    </Box>
  )
}
