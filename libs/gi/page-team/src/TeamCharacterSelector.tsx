import { useBoolState } from '@genshin-optimizer/common/react-util'
import {
  BootstrapTooltip,
  CardThemed,
  ModalWrapper,
  TextFieldLazy,
} from '@genshin-optimizer/common/ui'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { useDatabase, useDBMeta, useTeam } from '@genshin-optimizer/gi/db-ui'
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

  const [showEditor, onShowEditor, onHideEditor] = useBoolState()

  return (
    <Box
      sx={{
        bgcolor: '#172235',
        borderBottom: '1px solid #344259',
        '& .MuiTab-root': {
          transition: 'background-color 0.25s ease',
          color: '#A7B4C8',
        },
        '& .MuiTab-root:hover': {
          bgcolor: '#26364D',
        },
        '& .MuiTab-root.Mui-selected': {
          bgcolor: '#2B405E',
          color: '#7DB7FF',
        },
        '& .MuiTabs-indicator': {
          height: '3px',
          borderRadius: '3px 3px 0 0',
          bgcolor: '#7DB7FF',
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
          variant="text"
          fullWidth
          startIcon={<TeamIcon />}
          color="inherit"
          sx={{
            justifyContent: 'flex-start',
            gap: 0.5,
            py: 1,
            px: { xs: 1.25, sm: 1.75 },
            minWidth: 0,
            borderRadius: 0,
            borderBottom: '1px solid #344259',
            '& .MuiButton-startIcon': { color: '#7DB7FF' },
          }}
          onClick={onShowEditor}
        >
          <Typography
            component="span"
            variant="h6"
            sx={{ overflowWrap: 'anywhere', minWidth: 0, textAlign: 'left' }}
          >
            {team.name}
          </Typography>
          <BorderColorIcon
            sx={{ ml: 0.75, fontSize: '1rem', flexShrink: 0, color: '#A7B4C8' }}
          />
        </Button>
      </BootstrapTooltip>
      <Tabs
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        value={dps ? 'dps' : (characterKey ?? 'team')}
        sx={{
          minHeight: 44,
          '& .MuiTab-root': {
            flex: { md: '1 1 auto' },
            minHeight: 44,
            minWidth: { xs: 'max-content', md: 0 },
            maxWidth: 'none',
            px: { xs: 1, md: 1.25 },
          },
          '& .MuiTabScrollButton-root': { width: 28 },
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
      <CardThemed sx={{ bgcolor: '#151E2E', borderColor: '#344259' }}>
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
