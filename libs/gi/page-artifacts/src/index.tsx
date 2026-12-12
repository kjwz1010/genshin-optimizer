import { useDataManagerValues } from '@genshin-optimizer/common/database-ui'
import {
  useBoolState,
  useMediaQueryUp,
} from '@genshin-optimizer/common/react-util'
import {
  CardThemed,
  ShowingAndSortOptionSelect,
  useInfScroll,
} from '@genshin-optimizer/common/ui'
import { filterFunction, sortFunction } from '@genshin-optimizer/common/util'
import type { SubstatKey } from '@genshin-optimizer/gi/consts'
import { useDatabase, useDisplayArtifact } from '@genshin-optimizer/gi/db-ui'
import {
  type ArtifactSortKey,
  artifactSortKeys,
} from '@genshin-optimizer/gi/schema'
import {
  AddArtInfo,
  ArtifactCard,
  ArtifactEditor,
  InfoComponent,
} from '@genshin-optimizer/gi/ui'
import {
  artifactFilterConfigs,
  artifactSortConfigs,
  artifactSortMap,
} from '@genshin-optimizer/gi/util'
import AddIcon from '@mui/icons-material/Add'
import DifferenceIcon from '@mui/icons-material/Difference'
import { Box, Button, CardContent, Grid, Skeleton } from '@mui/material'
import { Suspense, useDeferredValue, useEffect, useMemo, useState } from 'react'
import ReactGA from 'react-ga4'
import { useTranslation } from 'react-i18next'
import ArtifactFilter, { ArtifactRedButtons } from './ArtifactFilter'
import DupModal from './DupModal'
import ArtifactInfoDisplay from './InfoDisplay'

const columns = { xs: 1, sm: 2, md: 3, lg: 3, xl: 4 }
const numToShowMap = { xs: 5, sm: 6, md: 12, lg: 12, xl: 12 }

export default function PageArtifact() {
  const { t } = useTranslation(['artifact', 'ui'])
  const database = useDatabase()
  const artifactDisplayState = useDisplayArtifact()

  const [artifactIdToEdit, setArtifactIdToEdit] = useState<string | undefined>()

  const [showDup, onShowDup, onHideDup] = useBoolState(false)

  const brPt = useMediaQueryUp()

  const { sortType, effFilter, ascending } = artifactDisplayState

  const effFilterSet = useMemo(
    () => new Set(effFilter),
    [effFilter]
  ) as Set<SubstatKey>

  useEffect(() => {
    ReactGA.send({ hitType: 'pageview', page: '/artifact' })
  }, [])

  const noArtifact = !database.arts.values.length
  const sortConfigs = useMemo(
    () => artifactSortConfigs(effFilterSet),
    [effFilterSet]
  )
  const filterConfigs = useMemo(
    () => artifactFilterConfigs({ effFilterSet: effFilterSet }),
    [effFilterSet]
  )
  const deferredArtifactDisplayState = useDeferredValue(artifactDisplayState)
  const allArts = useDataManagerValues(database.arts)
  const totalArtNum = allArts.length

  const filteredArtIds = useMemo(() => {
    const {
      sortType = artifactSortKeys[0],
      ascending = false,
      filterOption,
    } = deferredArtifactDisplayState
    return allArts
      .filter(filterFunction(filterOption, filterConfigs))
      .sort(
        sortFunction(artifactSortMap[sortType] ?? [], ascending, sortConfigs)
      )
      .map((art) => art.id)
  }, [deferredArtifactDisplayState, allArts, filterConfigs, sortConfigs])

  const { numShow, setTriggerElement } = useInfScroll(
    numToShowMap[brPt],
    filteredArtIds.length
  )
  const artifactIdsToShow = useMemo(
    () => filteredArtIds.slice(0, numShow),
    [filteredArtIds, numShow]
  )
  //for pagination
  const totalShowing =
    filteredArtIds.length !== totalArtNum
      ? `${filteredArtIds.length}/${totalArtNum}`
      : `${totalArtNum}`
  const showingTextProps = {
    numShowing: artifactIdsToShow.length,
    total: totalShowing,
    t: t,
    namespace: 'artifact',
  }
  const sortByButtonProps = {
    sortKeys: [...artifactSortKeys],
    value: sortType,
    onChange: (sortType: ArtifactSortKey) =>
      database.displayArtifact.set({ sortType }),
    ascending: ascending,
    onChangeAsc: (ascending: boolean) =>
      database.displayArtifact.set({ ascending }),
  }
  return (
    <Box
      sx={{
        '--artifact-page-bg': '#151E2E',
        '--artifact-page-panel': '#1E293B',
        '--artifact-page-field': '#172235',
        '--artifact-page-border': '#344259',
        '--artifact-page-text': '#E8EDF5',
        '--artifact-page-muted': '#A7B4C8',
        '--artifact-page-accent': '#7DB7FF',
        '--artifact-page-error': '#FF9B94',
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        color: 'var(--artifact-page-text)',
        '& .artifact-page-panel': {
          bgcolor: 'var(--artifact-page-bg)',
          borderColor: 'var(--artifact-page-border)',
        },
      }}
    >
      <Suspense fallback={false}>
        <ArtifactEditor
          artifactIdToEdit={artifactIdToEdit}
          cancelEdit={() => setArtifactIdToEdit(undefined)}
          allowUpload
          allowEmpty
        />
      </Suspense>
      <Suspense fallback={false}>
        <DupModal
          show={showDup}
          onHide={onHideDup}
          setArtifactIdToEdit={setArtifactIdToEdit}
        />
      </Suspense>
      <Box
        sx={{
          '& > .MuiCard-root': {
            bgcolor: 'var(--artifact-page-bg)',
            borderColor: 'var(--artifact-page-border)',
            p: 0.5,
          },
          '& .MuiGrid-container': {
            alignItems: 'center',
            columnGap: 1,
          },
          '& .MuiTypography-caption': { color: 'var(--artifact-page-muted)' },
          '& .MuiButton-colorInfo': {
            bgcolor: 'var(--artifact-page-panel)',
            color: 'var(--artifact-page-accent)',
            boxShadow: 'none',
            '&:hover': { bgcolor: '#26364D' },
          },
        }}
      >
        <InfoComponent
          pageKey="artifactPage"
          modalTitle={t('info.title')}
          text={t('tipsOfTheDay', { returnObjects: true }) as string[]}
        >
          <ArtifactInfoDisplay />
        </InfoComponent>
      </Box>

      {noArtifact && <AddArtInfo />}

      <ArtifactFilter
        numShowing={filteredArtIds.length}
        total={totalArtNum}
        artifactIds={filteredArtIds}
      />
      <CardThemed className="artifact-page-panel">
        <CardContent
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 1.25,
            p: { xs: 1.25, sm: 1.75 },
            '&:last-child': { pb: { xs: 1.25, sm: 1.75 } },
          }}
        >
          <Box
            sx={{
              display: 'flex',
              gap: 1.25,
              alignItems: 'center',
              flexWrap: 'wrap',
              '& > .MuiTypography-root': {
                color: 'var(--artifact-page-muted)',
                flex: '1 1 auto',
              },
              '& .MuiButtonGroup-root .MuiButton-root': {
                bgcolor: 'var(--artifact-page-field)',
              },
            }}
          >
            <ShowingAndSortOptionSelect
              showingTextProps={showingTextProps}
              sortByButtonProps={sortByButtonProps}
            />
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                onClick={onShowDup}
                startIcon={<DifferenceIcon />}
                sx={{
                  borderColor: 'var(--artifact-page-border)',
                  bgcolor: 'var(--artifact-page-field)',
                }}
              >
                {t('showDup')}
              </Button>
              <Button
                variant="contained"
                onClick={() => setArtifactIdToEdit('new')}
                startIcon={<AddIcon />}
              >
                {t('addNew')}
              </Button>
            </Box>
          </Box>
          <ArtifactRedButtons artifactIds={filteredArtIds} />
        </CardContent>
      </CardThemed>
      <Suspense
        fallback={
          <Skeleton
            variant="rectangular"
            sx={{ width: '100%', height: '100%', minHeight: 5000 }}
          />
        }
      >
        <Grid container spacing={1} columns={columns}>
          {artifactIdsToShow.map((artId) => (
            <Grid key={artId} size={1}>
              <ArtifactCard
                artifactId={artId}
                effFilter={effFilterSet}
                onDelete={() => database.arts.remove(artId)}
                onEdit={() => setArtifactIdToEdit(artId)}
                setLocations={(locations) =>
                  database.arts.set(artId, { locations })
                }
                onLockToggle={() =>
                  database.arts.set(artId, ({ lock }) => ({ lock: !lock }))
                }
              />
            </Grid>
          ))}
        </Grid>
        {filteredArtIds.length !== artifactIdsToShow.length && (
          <Skeleton
            ref={(node) => {
              if (!node) return
              setTriggerElement(node)
            }}
            sx={{ borderRadius: 1 }}
            variant="rectangular"
            width="100%"
            height={100}
          />
        )}
      </Suspense>
    </Box>
  )
}
