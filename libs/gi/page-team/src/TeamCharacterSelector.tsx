import { useBoolState } from '@genshin-optimizer/common/react-util'
import {
  BootstrapTooltip,
  CardThemed,
  ModalWrapper,
  TextFieldLazy,
} from '@genshin-optimizer/common/ui'
import type { CharacterKey, ElementKey } from '@genshin-optimizer/gi/consts'
import { useDatabase, useDBMeta, useTeam } from '@genshin-optimizer/gi/db-ui'
import { getCharEle } from '@genshin-optimizer/gi/stats'
import { CharacterName, CharIconSide, TeamIcon } from '@genshin-optimizer/gi/ui'
import BorderColorIcon from '@mui/icons-material/BorderColor'
import CloseIcon from '@mui/icons-material/Close'
import GroupsIcon from '@mui/icons-material/Groups'
import InsightsIcon from '@mui/icons-material/Insights'
import PersonIcon from '@mui/icons-material/Person'
import {
  Box,
  Button,
  CardContent,
  CardHeader,
  Divider,
  IconButton,
  Tab,
  Tabs,
  Typography,
  useTheme,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
export default function TeamCharacterSelector({
  teamId,
  characterKey,
  tab = '',
  dps = false,
}: {
  teamId: string
  characterKey?: CharacterKey
  tab?: string
  dps?: boolean
}) {
  const { t } = useTranslation('page_team')
  const navigate = useNavigate()
  const database = useDatabase()

  const { gender } = useDBMeta()
  const team = useTeam(teamId)!
  const { loadoutData } = team

  const elementArray: Array<ElementKey | undefined> = loadoutData.map(
    (loadoutDatum) => {
      if (!loadoutDatum) return
      const teamChar = database.teamChars.get(loadoutDatum.teamCharId)
      if (!teamChar) return
      return getCharEle(teamChar.key)
    }
  )
  const selectedIndex = loadoutData.findIndex(
    (loadoutDatum) =>
      loadoutDatum &&
      database.teamChars.get(loadoutDatum?.teamCharId)?.key === characterKey
  )
  const selectedEle = elementArray[selectedIndex]
  const theme = useTheme()
  const [showEditor, onShowEditor, onHideEditor] = useBoolState()

  return (
    <Box
      sx={{
        backgroundColor: 'contentLight.main',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        '& .MuiTab-root': {
          transition: 'background-color 0.25s ease',
          opacity: 0.72,
        },
        '& .MuiTab-root:hover': {
          backgroundColor: 'rgba(255,255,255,0.04)',
        },
        '& .MuiTab-root.Mui-selected': {
          opacity: 1,
          color: selectedEle
            ? `${theme.palette[selectedEle].light} !important`
            : 'white !important',
        },
        '& .MuiTabs-indicator': {
          height: '3px',
          borderRadius: '3px 3px 0 0',
          backgroundColor: selectedEle
            ? theme.palette[selectedEle].main
            : 'rgba(255,255,255,0.5)', // team settings
        },
      }}
    >
      <TeamEditorModal
        teamId={teamId}
        show={showEditor}
        onClose={onHideEditor}
      />
      <BootstrapTooltip
        placement="top"
        title={
          <Box>
            <Box
              sx={{
                display: 'flex',
                color: 'info.light',
                gap: 1,
              }}
            >
              <BorderColorIcon />
              <Typography>
                <strong>{t('team.editNameDesc')}</strong>
              </Typography>
            </Box>
            {!!team.description && <Typography>{team.description}</Typography>}
          </Box>
        }
      >
        <Button
          variant="outlined"
          fullWidth
          startIcon={<TeamIcon />}
          color="neutral200"
          sx={{
            borderBottomLeftRadius: 0,
            borderBottomRightRadius: 0,
          }}
          onClick={onShowEditor}
        >
          <Typography noWrap variant="h5">
            {team.name}
          </Typography>
        </Button>
      </BootstrapTooltip>
      <Tabs
        variant="fullWidth"
        value={dps ? 'dps' : (characterKey ?? 'team')}
        sx={{
          minHeight: 0,
          '& .MuiTab-root': {
            minHeight: '2em',
            py: 1,
          },
        }}
      >
        <Tab
          icon={<GroupsIcon />}
          iconPosition="start"
          value={'team'}
          label={t('teamSettings.tab.team')}
          onClick={() => navigate(`/teams/${teamId}/`)}
        />
        {loadoutData.map((loadoutDatum, ind) => {
          const teamCharKey =
            loadoutDatum &&
            database.teamChars.get(loadoutDatum?.teamCharId)?.key
          return (
            <Tab
              icon={
                teamCharKey ? (
                  <CharIconSide characterKey={teamCharKey} sideMargin />
                ) : (
                  <PersonIcon />
                )
              }
              iconPosition="start"
              value={teamCharKey ?? ind}
              key={ind}
              disabled={!loadoutData[ind]}
              label={
                teamCharKey ? (
                  <CharacterName characterKey={teamCharKey} gender={gender} />
                ) : (
                  t('teamSettings.tab.char', { count: ind + 1 })
                )
              }
              onClick={() =>
                // conserve the current tab when switching to another character
                teamCharKey &&
                navigate(`/teams/${teamId}/${teamCharKey}/${tab}`)
              }
            />
          )
        })}
        <Tab
          icon={<InsightsIcon />}
          iconPosition="start"
          value="dps"
          label={t('teamDps.tab')}
          onClick={() => navigate(`/teams/${teamId}/dps`)}
        />
      </Tabs>
    </Box>
  )
}
function TeamEditorModal({
  teamId,
  show,
  onClose,
}: {
  teamId: string
  show: boolean
  onClose: () => void
}) {
  const { t } = useTranslation('page_team')
  const database = useDatabase()
  const team = useTeam(teamId)!
  const handleName = (teamName: string): void => {
    database.teams.set(teamId, { name: teamName })
  }
  const handleDesc = (teamDesc: string): void => {
    database.teams.set(teamId, { description: teamDesc })
  }
  return (
    <ModalWrapper open={show} onClose={onClose}>
      <CardThemed>
        <CardHeader
          title={t('team.editNameDesc')}
          avatar={<TeamIcon />}
          action={
            <IconButton onClick={onClose}>
              <CloseIcon />
            </IconButton>
          }
          slotProps={{
            title: { variant: 'h6' },
          }}
        />
        <Divider />
        <CardContent>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              mt: 2,
            }}
          >
            <TextFieldLazy
              label={t('team.name')}
              value={team.name}
              onChange={(teamName) => handleName(teamName)}
              autoFocus
            />
            <TextFieldLazy
              label={t('team.desc')}
              value={team.description}
              onChange={(teamDesc) => handleDesc(teamDesc)}
              multiline
              minRows={4}
            />
          </Box>
        </CardContent>
      </CardThemed>
    </ModalWrapper>
  )
}
