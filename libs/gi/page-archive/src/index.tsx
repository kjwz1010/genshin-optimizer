import { AnvilIcon } from '@genshin-optimizer/common/svgicons'
import { CardThemed } from '@genshin-optimizer/common/ui'
import { FlowerIcon } from '@genshin-optimizer/gi/svgicons'
import { People } from '@mui/icons-material'
import { Divider, Skeleton, Tab, Tabs } from '@mui/material'
import type { ReactElement } from 'react'
import { Suspense, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Navigate,
  Route,
  Link as RouterLink,
  Routes,
  useMatch,
} from 'react-router-dom'
import TabArtifact from './TabArtifact'
import TabCharacter from './TabCharacter'
import TabWeapon from './TabWeapon'

type ArchiveTab = {
  i18Key: string
  icon: ReactElement
  value: string
  to: string
}
const artifacts: ArchiveTab = {
  i18Key: 'tabs.artifacts',
  icon: <FlowerIcon />,
  value: 'artifacts',
  to: '/artifacts',
}
const weapons: ArchiveTab = {
  i18Key: 'tabs.weapons',
  icon: <AnvilIcon />,
  value: 'weapons',
  to: '/weapons',
}

const characters: ArchiveTab = {
  i18Key: 'tabs.characters',
  icon: <People />,
  value: 'characters',
  to: '/characters',
}

const tabs = [artifacts, weapons, characters] as const
const tabValues = tabs.map(({ value }) => value)
export default function PageArchive() {
  const { t } = useTranslation('ui')

  const {
    params: { tab: tabRaw },
  } = useMatch({ path: '/archive/:tab', end: false }) ?? {
    params: {},
  }
  const tab = useMemo(() => {
    const tab = tabValues.find((tv) => tv === tabRaw)
    return tab ?? 'artifacts'
  }, [tabRaw])

  return (
    <CardThemed
      sx={{
        '--archive-field': '#172235',
        '--archive-border': '#344259',
        '--archive-text': '#E8EDF5',
        '--archive-muted': '#A7B4C8',
        '--archive-accent': '#7DB7FF',
        minWidth: 0,
        bgcolor: '#151E2E',
        borderColor: 'var(--archive-border)',
        color: 'var(--archive-text)',
        '& > .MuiDivider-root': { borderColor: 'var(--archive-border)' },
        '& .archive-filters': {
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1,
          px: { xs: 1, sm: 1.5 },
          pt: 1.5,
          '&:last-child': { pb: 1.5 },
          '& > .MuiTextField-root, & > .MuiAutocomplete-root': {
            flex: { xs: '1 1 100%', sm: '1 1 14rem' },
            minWidth: 0,
          },
          '& .MuiOutlinedInput-root': {
            bgcolor: 'var(--archive-field)',
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: 'var(--archive-border)',
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: 'var(--archive-accent)',
            },
          },
          '& .MuiToggleButtonGroup-root': {
            maxWidth: '100%',
            '& .MuiToggleButton-root': {
              minWidth: { xs: 36, sm: 40 },
              minHeight: 40,
              p: 0.75,
              bgcolor: 'var(--archive-field)',
              borderColor: 'var(--archive-border)',
              color: 'var(--archive-muted)',
              '&:hover': { bgcolor: '#26364D' },
            },
            '&:has(.MuiToggleButton-root:not(.Mui-selected)) .MuiToggleButton-root.Mui-selected':
              {
                bgcolor: '#2B405E',
                color: 'var(--archive-accent)',
                boxShadow: 'inset 0 -2px var(--archive-accent)',
              },
          },
        },
        '& .archive-table': {
          tableLayout: 'fixed',
          minWidth: 520,
          '&.archive-set-table': { minWidth: 720 },
          '& .MuiTableCell-root': {
            px: { xs: 1, sm: 1.5 },
            py: 1.25,
            borderColor: 'var(--archive-border)',
            fontSize: '0.875rem',
            lineHeight: 1.55,
            verticalAlign: 'middle',
            overflowWrap: 'anywhere',
          },
          '& .MuiTableCell-head': {
            bgcolor: '#1E293B',
            color: 'var(--archive-muted)',
            fontWeight: 600,
          },
          '& .MuiTableBody-root .MuiTableRow-root:nth-of-type(even)': {
            bgcolor: 'var(--archive-field)',
          },
          '& .MuiTableBody-root .MuiTableRow-hover:hover': {
            bgcolor: '#26364D',
          },
        },
      }}
    >
      <Tabs
        variant="fullWidth"
        value={tab}
        sx={{
          minHeight: 48,
          '& .MuiTab-root': {
            minWidth: 0,
            minHeight: 48,
            gap: { xs: 0.25, sm: 0.75 },
            px: 0.5,
            color: 'var(--archive-muted)',
            '& .MuiTab-icon': { mr: 0, fontSize: 19 },
            '&:hover': { bgcolor: '#26364D' },
            '&.Mui-selected': {
              bgcolor: '#263A55',
              color: 'var(--archive-accent)',
            },
          },
          '& .MuiTabs-indicator': {
            height: 2,
            bgcolor: 'var(--archive-accent)',
          },
        }}
      >
        {tabs.map(({ i18Key, icon, value, to }) => {
          return (
            <Tab
              icon={icon}
              iconPosition="start"
              value={value}
              key={value}
              label={t(i18Key)}
              component={RouterLink}
              nativeButton={false}
              to={`/archive${to}`}
            />
          )
        })}
      </Tabs>
      <Divider />
      <Suspense
        fallback={<Skeleton variant="rectangular" width="100%" height={1000} />}
      >
        <Routes>
          <Route path="artifacts" element={<TabArtifact />} />
          <Route path="weapons" element={<TabWeapon />} />
          <Route path="characters" element={<TabCharacter />} />
          <Route path="*" element={<Navigate to="artifacts" replace />} />
        </Routes>
      </Suspense>
    </CardThemed>
  )
}
