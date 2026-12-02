import {
  useDataEntryBase,
  useDataManagerValues,
} from '@genshin-optimizer/common/database-ui'
import {
  useBoolState,
  useMediaQueryUp,
} from '@genshin-optimizer/common/react-util'
import {
  CardThemed,
  ModalWrapper,
  ShowingAndSortOptionSelect,
  useInfScroll,
  useTitle,
} from '@genshin-optimizer/common/ui'
import { filterFunction, sortFunction } from '@genshin-optimizer/common/util'
import type { TeamSortKey } from '@genshin-optimizer/gi/db'
import {
  teamSortKeys,
  validateCustomMultiTarget,
} from '@genshin-optimizer/gi/db'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import {
  CharacterMultiAutocomplete,
  listFilterCardStyles,
  listFilterContentStyles,
  listToolbarStyles,
  TeamCard,
} from '@genshin-optimizer/gi/ui'
import AddIcon from '@mui/icons-material/Add'
import SearchIcon from '@mui/icons-material/Search'
import UploadIcon from '@mui/icons-material/Upload'
import {
  Box,
  Button,
  CardContent,
  CardHeader,
  Divider,
  Grid,
  InputAdornment,
  Skeleton,
  TextField,
  Typography,
} from '@mui/material'
import { Suspense, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { teamFilterConfigs, teamSortConfigs, teamSortMap } from './TeamSort'

const columns = { xs: 1, sm: 2, md: 2, lg: 3, xl: 3 }
const numToShowMap = { xs: 6, sm: 12, md: 18, lg: 24, xl: 24 }

export default function PageTeams() {
  const { t } = useTranslation([
    'page_team',
    'page_teams',
    // Always load these 2 so character names are loaded for searching/sorting
    'sillyWisher_charNames',
    'charNames_gen',
  ])
  const database = useDatabase()
  const navigate = useNavigate()
  const location = useLocation()

  // Account for the case of switching from a team -> teams page, since they have the same base /teams url
  useTitle()

  const onAdd = () => {
    const newid = database.teams.new()
    navigate(newid)
  }
  const [showImport, onShowImport, onHideImport] = useBoolState()
  const [data, setData] = useState('')
  // Automatically open the import modal if the state indicates to do so
  useEffect(() => {
    if (location.state?.openImportModal) {
      setData(location.state?.teamData)
      onShowImport()
    }
  }, [location.state, onShowImport, setData])
  const importData = () => {
    try {
      const dataObj = JSON.parse(data)
      if (validateCustomMultiTarget(dataObj)) {
        window.alert(t('importForm.error.multiOpt'))
        return
      }
      if (!database.teams.import(dataObj))
        window.alert(t('importForm.error.verifi'))
      onHideImport()
    } catch (e) {
      window.alert(`${t('importForm.error.import')}\n${e}`)

      return
    }
  }
  const displayTeam = useDataEntryBase(database.displayTeam)
  const { sortType, ascending, charKeys } = displayTeam

  const [searchTerm, setSearchTerm] = useState(displayTeam.searchTerm)
  const deferredSearchTerm = useDeferredValue(searchTerm)
  useEffect(() => {
    database.displayTeam.set({ searchTerm: deferredSearchTerm })
  }, [database, deferredSearchTerm])

  const teamsDirty = useDataManagerValues(database.teams)
  const totalTeamNum = teamsDirty.length
  const filteredTeamIds = useMemo(
    () =>
      teamsDirty &&
      database.teams.keys
        .filter(
          filterFunction(
            { charKeys, name: deferredSearchTerm },
            teamFilterConfigs(database)
          )
        )
        .sort((k1, k2) => {
          return sortFunction(
            teamSortMap[sortType],
            ascending,
            teamSortConfigs()
          )(database.teams.get(k1)!, database.teams.get(k2)!)
        }),
    [teamsDirty, database, charKeys, deferredSearchTerm, sortType, ascending]
  )
  const brPt = useMediaQueryUp()

  const { numShow, setTriggerElement } = useInfScroll(
    numToShowMap[brPt],
    filteredTeamIds.length
  )

  const TeamIdsToShow = useMemo(
    () => filteredTeamIds.slice(0, numShow),
    [filteredTeamIds, numShow]
  )

  const totalShowing =
    filteredTeamIds.length !== totalTeamNum
      ? `${filteredTeamIds.length}/${totalTeamNum}`
      : `${totalTeamNum}`

  const showingTextProps = {
    numShowing: TeamIdsToShow.length,
    total: totalShowing,
    t: t,
    namespace: 'page_teams',
  }

  const sortByButtonProps = {
    sortKeys: [...teamSortKeys],
    value: sortType,
    onChange: (sortType: TeamSortKey) => database.displayTeam.set({ sortType }),
    ascending: ascending,
    onChangeAsc: (ascending: boolean) =>
      database.displayTeam.set({ ascending }),
  }

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
      }}
    >
      <CardThemed sx={listFilterCardStyles}>
        <CardContent sx={listFilterContentStyles}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                sm: 'repeat(2, minmax(0, 1fr))',
              },
              gap: 1,
            }}
          >
            <CharacterMultiAutocomplete
              teamIds={filteredTeamIds}
              charKeys={charKeys}
              setCharKey={(charKeys) => database.displayTeam.set({ charKeys })}
              acProps={{ size: 'small', fullWidth: true }}
            />
            <TextField
              size="small"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              label={t('searchLabel.team')}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Box>
          <Box sx={listToolbarStyles}>
            <ShowingAndSortOptionSelect
              showingTextProps={showingTextProps}
              sortByButtonProps={sortByButtonProps}
            />
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                onClick={onShowImport}
                startIcon={<UploadIcon />}
                sx={{ bgcolor: '#172235', borderColor: '#344259' }}
              >
                {t('importTeamBtn')}
              </Button>
              <Button
                variant="contained"
                onClick={onAdd}
                startIcon={<AddIcon />}
              >
                {t('addTeamBtn')}
              </Button>
            </Box>
          </Box>
        </CardContent>
      </CardThemed>
      <ModalWrapper open={showImport} onClose={onHideImport}>
        <CardThemed sx={listFilterCardStyles}>
          <CardHeader title={t('importForm.title')} />
          <Divider />
          <CardContent
            sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
          >
            <Typography>{t('importForm.desc')}</Typography>
            <TextField
              fullWidth
              label={t('importForm.label')}
              placeholder={t('importForm.placeholder')}
              value={data}
              onChange={(e) => setData(e.target.value)}
              multiline
              rows={4}
            />
            <Button
              variant="contained"
              startIcon={<UploadIcon />}
              disabled={!data}
              onClick={importData}
            >
              {t('importForm.importBtn')}
            </Button>
          </CardContent>
        </CardThemed>
      </ModalWrapper>
      <Suspense
        fallback={
          <Skeleton
            variant="rectangular"
            sx={{ width: '100%', height: '100%', minHeight: 5000 }}
          />
        }
      >
        <Grid container spacing={2} columns={columns}>
          {TeamIdsToShow.map((tid) => (
            <Grid
              key={tid}
              size={1}
              sx={{
                minWidth: 0,
                '& .MuiCardActionArea-root .MuiTypography-root': {
                  overflowWrap: 'anywhere',
                },
              }}
            >
              <Suspense
                fallback={
                  <Skeleton variant="rectangular" width="100%" height={150} />
                }
              >
                <TeamCard
                  teamId={tid}
                  bgt="light"
                  onClick={(cid) => navigate(`${tid}${cid ? `/${cid}` : ''}`)}
                />
              </Suspense>
            </Grid>
          ))}
        </Grid>
      </Suspense>
      {filteredTeamIds.length !== TeamIdsToShow.length && (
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
    </Box>
  )
}
