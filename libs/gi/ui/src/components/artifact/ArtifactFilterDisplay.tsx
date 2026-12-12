import {
  BootstrapTooltip,
  SolidToggleButtonGroup,
  StarsDisplay,
} from '@genshin-optimizer/common/ui'
import {
  bulkCatTotal,
  handleMultiSelect,
  objKeyMap,
} from '@genshin-optimizer/common/util'
import {
  allArtifactRarityKeys,
  allArtifactSetKeys,
  allArtifactSlotKeys,
  allLocationCharacterKeys,
  allMainStatKeys,
  allSubstatKeys,
} from '@genshin-optimizer/gi/consts'
import { useDatabase, useDisplayArtifact } from '@genshin-optimizer/gi/db-ui'
import type { FilterOption } from '@genshin-optimizer/gi/schema'
import { getArtifactLocations } from '@genshin-optimizer/gi/util'
import BusinessCenterIcon from '@mui/icons-material/BusinessCenter'
import LockIcon from '@mui/icons-material/Lock'
import LockOpenIcon from '@mui/icons-material/LockOpen'
import PersonSearchIcon from '@mui/icons-material/PersonSearch'
import { Box, Card, Chip, ToggleButton, Typography } from '@mui/material'
import Stack from '@mui/system/Stack'
import { Suspense, useMemo } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { ExcludeIcon, OptimizationIcon } from '../../consts'
import { LocationFilterMultiAutocomplete } from '../character/LocationFilterMultiAutocomplete'
import { SubstatMultiAutocomplete } from '../SubstatMultiAutocomplete'
import { ArtifactSlotToggle } from '../toggles'
import { ArtifactLevelSlider } from './ArtifactLevelSlider'
import { ArtifactMainStatMultiAutocomplete } from './ArtifactMainStatMultiAutocomplete'
import { ArtifactSetMultiAutocomplete } from './ArtifactSetMultiAutocomplete'
import { RVSlide } from './RVSlide'
import { SubstatToggle } from './SubstatToggle'

const lockedValues = ['locked', 'unlocked'] as const
const excludedValues = ['excluded', 'included'] as const

const rarityHandler = handleMultiSelect([...allArtifactRarityKeys])
const lockedHandler = handleMultiSelect([...lockedValues])
const locationModeHandler = handleMultiSelect(['inventory', 'equipped'])
const lineHandler = handleMultiSelect([1, 2, 3, 4])
const excludedHandler = handleMultiSelect([...excludedValues])

interface ArtifactFilterDisplayProps {
  filterOption: FilterOption
  filterOptionDispatch: (option: Partial<FilterOption>) => void
  disableSlotFilter?: boolean
  filteredIds: string[]
  enableExclusionFilter?: boolean
  excludedIds?: string[]
}
export function ArtifactFilterDisplay({
  filterOption,
  filterOptionDispatch,
  filteredIds,
  disableSlotFilter = false,
  enableExclusionFilter = false,
  excludedIds = [],
}: ArtifactFilterDisplayProps) {
  const { t } = useTranslation(['artifact', 'ui'])

  const filteredIdMap = useMemo(
    () => objKeyMap(filteredIds, (_) => true),
    [filteredIds]
  )

  const {
    artSetKeys = [],
    mainStatKeys = [],
    rarity = [],
    slotKeys = [],
    levelLow = 0,
    levelHigh = 20,
    substats = [],
    locations,
    showEquipped,
    showInventory,
    locked = [...lockedValues],
    rvLow = 0,
    rvHigh = 900,
    useMaxRV = false,
    lines = [],
    excluded = [...excludedValues],
  } = filterOption
  const locationModes = [
    ...(showInventory ? ['inventory'] : []),
    ...(showEquipped ? ['equipped'] : []),
  ]
  const toggleLocationMode = (mode: 'inventory' | 'equipped') => {
    const next = locationModeHandler(locationModes, mode)
    filterOptionDispatch({
      showInventory: next.includes('inventory'),
      showEquipped: next.includes('equipped'),
    })
  }

  const database = useDatabase()

  const {
    rarityTotal,
    slotTotal,
    lockedTotal,
    linesTotal,
    equippedTotal,
    setTotal,
    mainStatTotal,
    subStatTotal,
    locationTotal,
    excludedTotal,
  } = useMemo(() => {
    const catKeys = {
      rarityTotal: allArtifactRarityKeys,
      slotTotal: allArtifactSlotKeys,
      lockedTotal: ['locked', 'unlocked'],
      linesTotal: [0, 1, 2, 3, 4],
      equippedTotal: ['equipped', 'unequipped'],
      setTotal: allArtifactSetKeys,
      mainStatTotal: allMainStatKeys,
      subStatTotal: allSubstatKeys,
      locationTotal: allLocationCharacterKeys,
      excludedTotal: ['excluded', 'included'],
    } as const
    return bulkCatTotal(catKeys, (ctMap) =>
      database.arts.entries.forEach(([id, art]) => {
        const { rarity, slotKey, location, setKey, mainStatKey, substats } = art
        const lock = art.lock ? 'locked' : 'unlocked'
        const lns = art.substats.filter((s) => s.value).length
        const equipped = location ? 'equipped' : 'unequipped'
        const equippedLocations = getArtifactLocations(art)
        const excluded = excludedIds.includes(id) ? 'excluded' : 'included'
        // The slot filter is disabled during artifact swapping, in which case our artifact total displayed by
        // the filter should reflect only the slot being swapped.
        if (!disableSlotFilter || art.slotKey === filterOption.slotKeys[0]) {
          ctMap['rarityTotal'][rarity].total++
          ctMap['slotTotal'][slotKey].total++
          ctMap['lockedTotal'][lock].total++
          ctMap['linesTotal'][lns].total++
          ctMap['equippedTotal'][equipped].total++
          ctMap['setTotal'][setKey].total++
          ctMap['mainStatTotal'][mainStatKey].total++
          substats.forEach((sub) => {
            const subKey = sub.key
            if (!subKey) return
            ctMap['subStatTotal'][subKey].total++
            if (filteredIdMap[id]) ctMap['subStatTotal'][subKey].current++
          })
          for (const owner of equippedLocations)
            ctMap['locationTotal'][owner].total++
          ctMap['excludedTotal'][excluded].total++
        }

        if (filteredIdMap[id]) {
          ctMap['rarityTotal'][rarity].current++
          ctMap['slotTotal'][slotKey].current++
          ctMap['lockedTotal'][lock].current++
          ctMap['linesTotal'][lns].current++
          ctMap['equippedTotal'][equipped].current++
          ctMap['setTotal'][setKey].current++
          ctMap['mainStatTotal'][mainStatKey].current++
          // substats handled above
          // substats handled above
          for (const owner of equippedLocations)
            ctMap['locationTotal'][owner].current++
          ctMap['excludedTotal'][excluded].current++
        }
      })
    )
  }, [database, disableSlotFilter, excludedIds, filteredIdMap, filterOption])

  const { effFilter } = useDisplayArtifact()

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
        gridTemplateAreas: {
          xs: `"gh1" "a1" "a2" "a3" "a4" "a5" "a6" "a7" "gh2" "b1" "b2" "b3" "gh3" "b4" "b5"`,
          md: `"gh1 gh2" "a1 b1" "a2 b2" "a3 b3" "a4 gh3" "a5 b4" "a6 b5" "a7 b5"`,
        },
        columnGap: 2,
        rowGap: 1,
        alignItems: 'start',
      }}
    >
      <Box sx={{ gridArea: 'gh1' }}>
        <Typography variant="overline" color="textSecondary">
          <Trans t={t} i18nKey="subheadings.general" />
        </Typography>
      </Box>
      <Box sx={{ gridArea: 'gh2' }}>
        <Typography variant="overline" color="textSecondary">
          <Trans t={t} i18nKey="subheadings.inventory" />
        </Typography>
      </Box>
      <Box sx={{ gridArea: 'gh3' }}>
        <Typography variant="overline" color="textSecondary">
          <Trans t={t} i18nKey="subheadings.rollvalue" />
        </Typography>
      </Box>

      {/* Artifact level filter */}
      <Box sx={{ gridArea: 'a1', minWidth: 0 }}>
        <Card>
          <ArtifactLevelSlider
            showLevelText
            levelLow={levelLow}
            levelHigh={levelHigh}
            setLow={(levelLow) => filterOptionDispatch({ levelLow })}
            setHigh={(levelHigh) => filterOptionDispatch({ levelHigh })}
            setBoth={(levelLow, levelHigh) =>
              filterOptionDispatch({ levelLow, levelHigh })
            }
          />
        </Card>
      </Box>
      {/* Artifact rarity filter */}
      <Box sx={{ gridArea: 'a2', minWidth: 0 }}>
        <SolidToggleButtonGroup fullWidth value={rarity} size="small">
          {allArtifactRarityKeys.map((star) => (
            <ToggleButton
              key={star}
              sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}
              value={star}
              onClick={() =>
                filterOptionDispatch({
                  rarity: rarityHandler(rarity, star),
                })
              }
            >
              <StarsDisplay stars={star} inline />
              <Chip label={rarityTotal[star]} size="small" />
            </ToggleButton>
          ))}
        </SolidToggleButtonGroup>
      </Box>
      {/* Number of Sub stats filter */}
      <Box sx={{ gridArea: 'a3', minWidth: 0 }}>
        <SolidToggleButtonGroup fullWidth value={lines} size="small">
          {[1, 2, 3, 4].map((line) => (
            <ToggleButton
              key={line}
              sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}
              value={line}
              onClick={() =>
                filterOptionDispatch({
                  lines: lineHandler(lines, line) as Array<1 | 2 | 3 | 4>,
                })
              }
            >
              <Box
                sx={{
                  whiteSpace: 'nowrap',
                }}
              >
                {t('sub', { count: line })}
              </Box>
              <Chip label={linesTotal[line]} size="small" />
            </ToggleButton>
          ))}
        </SolidToggleButtonGroup>
      </Box>
      {/* Artifact Slot */}
      <Box sx={{ gridArea: 'a4', minWidth: 0 }}>
        <ArtifactSlotToggle
          disabled={disableSlotFilter}
          onChange={(slotKeys) => filterOptionDispatch({ slotKeys })}
          totals={slotTotal}
          value={slotKeys}
        />
      </Box>
      {/* Artifact set dropdown */}
      <Box sx={{ gridArea: 'a5', minWidth: 0 }}>
        <ArtifactSetMultiAutocomplete
          totals={setTotal}
          artSetKeys={artSetKeys}
          setArtSetKeys={(artSetKeys) => filterOptionDispatch({ artSetKeys })}
        />
      </Box>
      {/* Main stat dropdown */}
      <Box sx={{ gridArea: 'a6', minWidth: 0 }}>
        <ArtifactMainStatMultiAutocomplete
          totals={mainStatTotal}
          mainStatKeys={mainStatKeys}
          setMainStatKeys={(mainStatKeys) =>
            filterOptionDispatch({ mainStatKeys })
          }
        />
      </Box>
      {/* Sub stat dropdown */}
      <Box sx={{ gridArea: 'a7', minWidth: 0 }}>
        <SubstatMultiAutocomplete
          fullWidth
          totals={subStatTotal}
          substatKeys={substats}
          setSubstatKeys={(substats) => filterOptionDispatch({ substats })}
          allSubstatKeys={[...allSubstatKeys]}
        />
      </Box>

      <Box sx={{ gridArea: 'b1', minWidth: 0 }}>
        <Stack spacing={1}>
          <SolidToggleButtonGroup fullWidth value={locked} size="small">
            {lockedValues.map((v, i) => (
              <ToggleButton
                key={v}
                value={v}
                sx={{ display: 'flex', gap: 1 }}
                onClick={() =>
                  filterOptionDispatch({ locked: lockedHandler(locked, v) })
                }
              >
                {i ? <LockOpenIcon /> : <LockIcon />}
                <Trans i18nKey={`ui:${v}`} t={t} />
                <Chip
                  label={lockedTotal[i ? 'unlocked' : 'locked']}
                  size="small"
                />
              </ToggleButton>
            ))}
          </SolidToggleButtonGroup>
          {enableExclusionFilter && (
            <SolidToggleButtonGroup fullWidth value={excluded} size="small">
              {excludedValues.map((v, i) => (
                <ToggleButton
                  key={v}
                  value={v}
                  sx={{ display: 'flex', gap: 1 }}
                  onClick={() =>
                    filterOptionDispatch({
                      excluded: excludedHandler(excluded, v),
                    })
                  }
                >
                  {i ? <OptimizationIcon /> : <ExcludeIcon />}
                  <Trans i18nKey={`ui:${v}`} t={t} />
                  <Chip
                    label={excludedTotal[i ? 'included' : 'excluded']}
                    size="small"
                  />
                </ToggleButton>
              ))}
            </SolidToggleButtonGroup>
          )}
        </Stack>
      </Box>
      <Box sx={{ gridArea: 'b2', minWidth: 0 }}>
        <SolidToggleButtonGroup fullWidth size="small" value={locationModes}>
          <ToggleButton
            value="inventory"
            sx={{ display: 'flex', gap: 1 }}
            onClick={() => toggleLocationMode('inventory')}
          >
            <BusinessCenterIcon />
            {t('artInInv')}
            <Chip label={equippedTotal['unequipped']} size="small" />
          </ToggleButton>
          <ToggleButton
            value="equipped"
            sx={{ display: 'flex', gap: 1 }}
            onClick={() => toggleLocationMode('equipped')}
          >
            <PersonSearchIcon />
            {t('equippedArt')}
            <Chip label={equippedTotal['equipped']} size="small" />
          </ToggleButton>
        </SolidToggleButtonGroup>
      </Box>
      <Box sx={{ gridArea: 'b3', minWidth: 0 }}>
        <Suspense fallback={null}>
          <BootstrapTooltip
            title={showEquipped ? t('locationsTooltip') : ''}
            placement="top"
          >
            <span>
              <LocationFilterMultiAutocomplete
                totals={locationTotal}
                locations={showEquipped ? [] : locations}
                setLocations={(locations) =>
                  filterOptionDispatch({ locations })
                }
                disabled={showEquipped}
              />
            </span>
          </BootstrapTooltip>
        </Suspense>
      </Box>
      <Box sx={{ gridArea: 'b4', minWidth: 0 }}>
        <RVSlide
          showLevelText
          rvLow={rvLow}
          rvHigh={rvHigh}
          useMaxRV={useMaxRV}
          switchFilter={(useMaxRV) => filterOptionDispatch({ useMaxRV })}
          setLow={(rvLow) => filterOptionDispatch({ rvLow })}
          setHigh={(rvHigh) => filterOptionDispatch({ rvHigh })}
          setBoth={(rvLow, rvHigh) => filterOptionDispatch({ rvLow, rvHigh })}
        />
      </Box>
      <Box sx={{ gridArea: 'b5', minWidth: 0 }}>
        <SubstatToggle
          selectedKeys={effFilter}
          onChange={(n) => database.displayArtifact.set({ effFilter: n })}
        />
      </Box>
    </Box>
  )
}
