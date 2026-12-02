import {
  CardThemed,
  ColorText,
  CustomNumberInput,
  ImgIcon,
} from '@genshin-optimizer/common/ui'
import { clamp, objMap } from '@genshin-optimizer/common/util'
import { imgAssets } from '@genshin-optimizer/gi/assets'
import CheckIcon from '@mui/icons-material/Check'
import {
  Alert,
  Box,
  Button,
  ButtonGroup,
  CardContent,
  Divider,
  Grid,
  Typography,
} from '@mui/material'
import type { ReactNode } from 'react'
import { useId, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'

const booksData = {
  advice: {
    exp: 1000,
    cost: 200,
    img: imgAssets.exp_books.advice,
  },
  experience: {
    exp: 5000,
    cost: 1000,
    img: imgAssets.exp_books.experience,
  },
  wit: {
    exp: 20000,
    cost: 4000,
    img: imgAssets.exp_books.wit,
  },
}
const levelExp = [
  0, 1000, 1325, 1700, 2150, 2625, 3150, 3725, 4350, 5000, 5700, 6450, 7225,
  8050, 8925, 9825, 10750, 11725, 12725, 13775, 14875, 16800, 18000, 19250,
  20550, 21875, 23250, 24650, 26100, 27575, 29100, 30650, 32250, 33875, 35550,
  37250, 38975, 40750, 42575, 44425, 46300, 50625, 52700, 54775, 56900, 59075,
  61275, 63525, 65800, 68125, 70475, 76500, 79050, 81650, 84275, 86950, 89650,
  92400, 95175, 98000, 100875, 108950, 112050, 115175, 118325, 121525, 124775,
  128075, 131400, 134775, 138175, 148700, 152375, 156075, 159825, 163600,
  167425, 171300, 175225, 179175, 183175, 216225, 243025, 273100, 306800,
  344600, 386950, 434425, 487625, 547200,
]
const milestone = [20, 40, 50, 60, 70, 80, 90]
const resultRowStyles = {
  p: 1,
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  flexWrap: 'wrap',
  gap: 0.75,
  fontVariantNumeric: 'tabular-nums',
  '& > :first-of-type': { color: 'var(--tools-muted)', fontSize: '0.875rem' },
} as const

function initExpCalc() {
  return {
    mora: 0,
    level: 1,
    curExp: 0,
    goUnder: false,
    books: { advice: 0, experience: 0, wit: 0 },
  }
}

export default function EXPCalc() {
  const { t } = useTranslation('page_tools')
  const [state, setState] = useState(() => initExpCalc())
  const {
    mora,
    level,
    curExp,
    goUnder,
    books,
    books: { advice, experience, wit },
  } = state

  const milestoneLvl = milestone.find((lvl) => lvl > level)!
  let expReq = -curExp
  for (let i = level; i < Math.min(milestoneLvl, levelExp.length); i++)
    expReq += levelExp[i]
  const bookResult =
    calculateBooks(wit, experience, advice, expReq, goUnder) || []
  const [numWit = 0, numExperience = 0, numAdvice = 0] = bookResult
  const bookResultObj = {
    advice: numAdvice,
    experience: numExperience,
    wit: numWit,
  }
  const expFromBooks = numWit * 20000 + numExperience * 5000 + numAdvice * 1000
  const moraCost = expFromBooks / 5
  const expDiff = expReq - expFromBooks
  const finalMora = mora - moraCost
  let finalExp = expFromBooks + curExp
  let finalLvl = level
  for (; finalLvl < Math.min(milestoneLvl, levelExp.length); finalLvl++) {
    if (levelExp[finalLvl] <= finalExp) finalExp -= levelExp[finalLvl]
    else break
  }
  if (finalLvl === milestoneLvl) finalExp = 0

  let invalidText: ReactNode = ''

  if (finalMora < 0)
    invalidText = (
      <Trans ns="page_tools" i18nKey="invalidMora">
        You don't have enough <strong>Mora</strong> for this operation.
      </Trans>
    )
  else if (bookResult.length === 0)
    invalidText = (
      <Trans ns="page_tools" i18nKey="invalidBooks">
        You don't have enough <strong>EXP. books</strong> to level to the next
        milestone.
      </Trans>
    )
  else if (level === 90) invalidText = t('invalidMaxLevel')
  return (
    <CardThemed className="tools-card" sx={{ gridColumn: '1 / -1' }}>
      <Box className="tools-heading">
        <ImgIcon src={booksData.wit.img} size={2} />
        <Typography component="h2" variant="h6" sx={{ flexGrow: 1 }}>
          {t('experienceCalculator')}
        </Typography>
        <ButtonGroup
          size="small"
          variant="outlined"
          sx={{
            minWidth: 0,
            '& .MuiButton-root.Mui-disabled': {
              bgcolor: '#263A55',
              color: 'var(--tools-accent)',
              borderColor: 'var(--tools-border)',
            },
          }}
        >
          <Button
            className="tools-secondary-action"
            aria-pressed={!goUnder}
            disabled={!goUnder}
            onClick={() => setState({ ...state, goUnder: false })}
          >
            {t('fullLevel')}
          </Button>
          <Button
            className="tools-secondary-action"
            aria-pressed={goUnder}
            disabled={goUnder}
            onClick={() => setState({ ...state, goUnder: true })}
          >
            {t('dontFullyLevel')}
          </Button>
        </ButtonGroup>
      </Box>
      <Divider />

      <CardContent>
        <Grid container spacing={1}>
          <Grid size={12}>
            <Typography
              variant="body2"
              color="var(--tools-muted)"
              sx={{ mb: 0.5 }}
            >
              {t('intro')} {goUnder ? t('introGoUnder') : t('introOverflow')}
            </Typography>
          </Grid>
          <Grid
            size={{
              xs: 12,
              sm: 6,
              lg: 3,
            }}
          >
            <CalculatorField
              label={t('currentLevel')}
              value={level}
              onChange={(val) =>
                setState({ ...state, level: clamp(val ?? 0, 0, 90) })
              }
            />
          </Grid>
          <Grid
            size={{
              xs: 12,
              sm: 6,
              lg: 3,
            }}
          >
            <CalculatorField
              label={t('currentExp')}
              value={curExp}
              onChange={(val) =>
                setState({
                  ...state,
                  curExp: clamp(val ?? 0, 0, (levelExp[level] || 1) - 1),
                })
              }
              endAdornment={`/${levelExp[level] || 0}`}
            />
          </Grid>
          <Grid
            size={{
              xs: 12,
              sm: 6,
              lg: 3,
            }}
          >
            <CardThemed className="tools-surface">
              <Box sx={resultRowStyles}>
                <Typography>{t('nextMilestone')}</Typography>
                <Typography>
                  <b>{milestoneLvl}</b>
                </Typography>
              </Box>
            </CardThemed>
          </Grid>
          <Grid
            size={{
              xs: 12,
              sm: 6,
              lg: 3,
            }}
          >
            <CardThemed className="tools-surface">
              <Box sx={resultRowStyles}>
                <Typography>{t('expToMilestone')}</Typography>
                <Typography>
                  <span>
                    <strong>{expFromBooks}</strong> / <strong>{expReq}</strong>
                  </span>
                </Typography>
              </Box>
            </CardThemed>
          </Grid>
          {Object.entries(books).map(([bookKey]) => {
            return (
              <Grid
                key={bookKey}
                size={{
                  xs: 12,
                  md: 4,
                }}
              >
                <BookDisplay
                  bookKey={bookKey}
                  value={books[bookKey]}
                  setValue={(b) =>
                    setState({ ...state, books: { ...books, [bookKey]: b } })
                  }
                  required={bookResultObj[bookKey]}
                />
              </Grid>
            )
          })}
          <Grid
            size={{
              xs: 12,
              md: 4,
            }}
          >
            <CalculatorField
              label={t('currentMora')}
              value={mora}
              onChange={(val) =>
                setState({ ...state, mora: Math.max(val ?? 0, 0) })
              }
            />
          </Grid>
          <Grid
            size={{
              xs: 12,
              md: 4,
            }}
          >
            <CardThemed className="tools-surface">
              <Box sx={resultRowStyles}>
                <Typography>{t('moraCost')}</Typography>
                <Typography>
                  <b>{moraCost}</b>
                </Typography>
              </Box>
            </CardThemed>
          </Grid>
          <Grid
            size={{
              xs: 12,
              md: 4,
            }}
          >
            <CardThemed className="tools-surface">
              <Box sx={resultRowStyles}>
                <Typography>
                  {goUnder ? t('expDiff') : t('expWaste')}
                </Typography>
                <Typography>
                  <b>
                    <ColorText color={expDiff < 0 ? 'error' : 'success'}>
                      {expDiff}
                    </ColorText>
                  </b>
                </Typography>
              </Box>
            </CardThemed>
          </Grid>
          <Grid
            size={{
              xs: 12,
              md: 4,
            }}
          >
            <CardThemed className="tools-surface">
              <Box sx={resultRowStyles}>
                <Typography>{t('finalMora')}</Typography>
                <Typography>
                  <b>
                    <ColorText color={finalMora < 0 ? 'error' : 'success'}>
                      {finalMora}
                    </ColorText>
                  </b>
                </Typography>
              </Box>
            </CardThemed>
          </Grid>
          <Grid
            size={{
              xs: 12,
              md: 4,
            }}
          >
            <CardThemed className="tools-surface">
              <Box sx={resultRowStyles}>
                <Typography>{t('finalLevel')}</Typography>
                <Typography>
                  <b>
                    <ColorText color="success">{finalLvl}</ColorText>
                  </b>
                </Typography>
              </Box>
            </CardThemed>
          </Grid>
          <Grid
            size={{
              xs: 12,
              md: 4,
            }}
          >
            <CardThemed className="tools-surface">
              <Box sx={resultRowStyles}>
                <Typography>{t('finalExp')}</Typography>
                <Typography>
                  <b>
                    <ColorText color={finalExp < 0 ? 'error' : 'success'}>
                      {finalExp}
                    </ColorText>
                  </b>
                </Typography>
              </Box>
            </CardThemed>
          </Grid>
        </Grid>
      </CardContent>
      <Divider />
      <CardContent sx={{ py: 1 }}>
        <Box
          sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}
        >
          {!!invalidText && (
            <Alert
              severity="info"
              role="status"
              sx={{
                flex: '1 1 12rem',
                p: 0,
                alignItems: 'center',
                bgcolor: 'transparent',
                color: 'var(--tools-muted)',
                '& .MuiAlert-icon': { color: 'inherit', fontSize: '1.125rem' },
              }}
            >
              {invalidText}
            </Alert>
          )}
          <Button
            disabled={!!invalidText}
            onClick={() =>
              setState({
                ...state,
                level: finalLvl,
                curExp: finalExp,
                books: objMap(
                  bookResultObj,
                  (val, bookKey) => books[bookKey] - val
                ) as any,
                mora: finalMora,
              })
            }
            variant="contained"
            startIcon={<CheckIcon />}
            sx={{ ml: 'auto' }}
          >
            {t('apply')}
          </Button>
        </Box>
      </CardContent>
    </CardThemed>
  )
}
function CalculatorField({
  label,
  accessibleLabel = label,
  value,
  onChange,
  endAdornment,
}: {
  label: string
  accessibleLabel?: string
  value: number
  onChange: (value: number | undefined) => void
  endAdornment?: string
}) {
  const inputId = useId()
  return (
    <Box
      className="tools-surface"
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 0.75,
        px: 1,
        minHeight: 40,
        border: '1px solid',
        borderRadius: 1,
        '&:focus-within': { borderColor: 'var(--tools-accent)' },
      }}
    >
      <Typography
        component="label"
        htmlFor={inputId}
        variant="body2"
        color="var(--tools-muted)"
      >
        {label}
      </Typography>
      <CustomNumberInput
        id={inputId}
        aria-label={accessibleLabel}
        inputProps={{ 'aria-label': accessibleLabel }}
        value={value}
        onChange={onChange}
        endAdornment={endAdornment}
        sx={{
          flex: '1 1 5rem',
          minWidth: 0,
          fontVariantNumeric: 'tabular-nums',
          bgcolor: 'transparent',
          '&:hover, &.Mui-focused': { bgcolor: 'transparent' },
          '& input': {
            textAlign: 'end',
            minWidth: 0,
            MozAppearance: 'textfield',
          },
          '& input::-webkit-inner-spin-button, & input::-webkit-outer-spin-button':
            { WebkitAppearance: 'none', m: 0 },
        }}
      />
    </Box>
  )
}

function BookDisplay({
  bookKey,
  value,
  setValue,
  required,
}: {
  bookKey: keyof typeof booksData
  value: number
  setValue: (value: number) => void
  required: number
}) {
  const { t } = useTranslation('page_tools')
  return (
    <CardThemed className="tools-surface">
      <CardContent sx={{ py: 1 }}>
        <Typography>{t(`books.${bookKey}`)}</Typography>
      </CardContent>
      <Divider />
      <CardContent>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'clamp(36px, 5vw, 56px) minmax(0, 1fr)',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <Box
            component="img"
            src={booksData[bookKey].img}
            alt=""
            sx={{ width: '100%' }}
          />
          <Box>
            <CalculatorField
              label={t('amount')}
              accessibleLabel={`${t(`books.${bookKey}`)} · ${t('amount')}`}
              value={value}
              onChange={(val) => setValue(Math.max(val ?? 0, 0))}
            />
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                mt: 1,
              }}
            >
              <Typography>{t('required')}</Typography>
              <Typography>
                <b>
                  <ColorText color={required ? 'success' : undefined}>
                    {required}
                  </ColorText>
                </b>
              </Typography>
            </Box>
          </Box>
        </Box>
      </CardContent>
    </CardThemed>
  )
}

function calculateBooks(
  c20000: number,
  c5000: number,
  c1000: number,
  required: number,
  goUnder: boolean
) {
  let current = goUnder
    ? Math.floor(required / 1000)
    : Math.ceil(required / 1000)

  const r20000 = Math.min(Math.floor(current / 20), c20000)
  current -= r20000 * 20
  const r5000 = Math.min(Math.floor(current / 5), c5000)
  current -= r5000 * 5
  const r1000 = Math.min(current, c1000)
  current -= r1000
  if (goUnder || current === 0) return [r20000, r5000, r1000]
  else if (r5000 === 3 && r20000 !== c20000) return [r20000 + 1, 0, 0]
  else if (r5000 !== c5000) return [r20000, r5000 + 1, 0]
  else if (r20000 !== c20000) return [r20000 + 1, 0, 0]
  return null
}
