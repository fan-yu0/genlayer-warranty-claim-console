import {
  BookOpenCheck,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  GitBranch,
  Info,
  ShieldCheck,
  WalletCards,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Header } from './components/Header'
import { ComparisonPanel } from './components/ComparisonPanel'
import { SubmissionPanel } from './components/SubmissionPanel'
import { SubmissionResult } from './components/SubmissionResult'
import { TaskPanel } from './components/TaskPanel'
import { TransactionBanner } from './components/TransactionBanner'
import {
  CONTRACT_SOURCE_URL,
  CONTRACT_URL,
  NEW_CLAIM,
  NEW_WARRANTY,
  SAMPLE_CLAIM,
  SAMPLE_CLAIM_ID,
  SAMPLE_EVIDENCE_URL,
  SAMPLE_TERMS_URL,
  SOURCE_URL,
} from './config'
import { useWallet } from './hooks/useWallet'
import {
  assessClaim,
  fileClaim,
  readApproved,
  readClaim,
  readPayoutAmount,
  readWarranty,
  registerWarranty,
  withdrawClaim,
} from './lib/contract'
import {
  hasErrors,
  validateClaim,
  validateClaimId,
  validateWarranty,
  type ClaimErrors,
  type WarrantyErrors,
} from './lib/validation'
import type {
  ClaimForm,
  ClaimRecord,
  Notice,
  TransactionState,
  WarrantyForm,
  WarrantyRecord,
} from './types'
import './App.css'

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback
}

function App() {
  const wallet = useWallet()
  const [taskForm, setTaskForm] = useState<WarrantyForm>(NEW_WARRANTY)
  const [taskErrors, setTaskErrors] = useState<WarrantyErrors>({})
  const [submissionForm, setSubmissionForm] = useState<ClaimForm>(NEW_CLAIM)
  const [submissionErrors, setSubmissionErrors] = useState<ClaimErrors>({})
  const [inspectId, setInspectId] = useState(SAMPLE_CLAIM_ID)
  const [inspectError, setInspectError] = useState<string>()
  const [submission, setSubmission] = useState<ClaimRecord | null>(null)
  const [task, setTask] = useState<WarrantyRecord | null>(null)
  const [award, setAward] = useState('0')
  const [accepted, setAccepted] = useState(false)
  const [reading, setReading] = useState(true)
  const [transaction, setTransaction] = useState<TransactionState>({
    phase: 'idle',
  })
  const [notice, setNotice] = useState<Notice | null>(null)
  const busy = ['preparing', 'signing', 'submitted'].includes(
    transaction.phase,
  )

  const loadRecord = useCallback(
    async (submissionId: string, announce = true) => {
      const error = validateClaimId(submissionId)
      if (error) {
        setInspectError(error)
        return
      }
      setInspectError(undefined)
      setReading(true)
      if (announce) setNotice(null)
      try {
        const nextSubmission = await readClaim(submissionId)
        setSubmission(nextSubmission)
        if (!nextSubmission) {
          setTask(null)
          setAward('0')
          setAccepted(false)
          if (announce) {
            setNotice({
              tone: 'info',
              message: 'No claim with this ID was found.',
            })
          }
          return
        }
        const [nextTask, nextAward, nextAccepted] = await Promise.all([
          readWarranty(nextSubmission.warrantyId),
          readPayoutAmount(submissionId),
          readApproved(submissionId),
        ])
        setTask(nextTask)
        setAward(nextAward)
        setAccepted(nextAccepted)
      } catch (cause) {
        setNotice({
          tone: 'error',
          message: errorMessage(cause, 'Could not read the contract.'),
        })
      } finally {
        setReading(false)
      }
    },
    [],
  )

  useEffect(() => {
    const timer = setTimeout(
      () => void loadRecord(SAMPLE_CLAIM_ID, false),
      0,
    )
    return () => clearTimeout(timer)
  }, [loadRecord])

  function updateTask(field: keyof WarrantyForm, value: string) {
    setTaskForm((current) => ({ ...current, [field]: value }))
    setTaskErrors((current) => ({ ...current, [field]: undefined }))
  }
  function updateSubmission(field: keyof ClaimForm, value: string) {
    setSubmissionForm((current) => ({ ...current, [field]: value }))
    setSubmissionErrors((current) => ({ ...current, [field]: undefined }))
  }
  function phaseHandler(action: TransactionState['action']) {
    return (
      phase: TransactionState['phase'],
      message: string,
      hash?: string,
    ) => {
      setTransaction({ phase, action, message, hash })
    }
  }
  function requireWallet(): boolean {
    if (wallet.address) return true
    setNotice({
      tone: 'error',
      message: 'Connect a wallet before submitting a transaction.',
    })
    return false
  }

  async function handleRegister() {
    const errors = validateWarranty(taskForm)
    setTaskErrors(errors)
    if (hasErrors(errors) || !requireWallet()) return
    setNotice(null)
    try {
      await registerWarranty(wallet.address!, taskForm, phaseHandler('register'))
      const warrantyId = taskForm.warrantyId.trim().toLowerCase()
      setSubmissionForm((current) => ({ ...current, warrantyId }))
      setNotice({
        tone: 'success',
        message: 'Warranty registered. A holder can now file a claim.',
      })
      setTask(await readWarranty(warrantyId))
    } catch (cause) {
      setTransaction({
        phase: 'error',
        action: 'register',
        message: errorMessage(cause, 'Warranty registration failed.'),
      })
    }
  }

  async function handleSubmit() {
    const errors = validateClaim(submissionForm)
    setSubmissionErrors(errors)
    if (hasErrors(errors) || !requireWallet()) return
    setNotice(null)
    try {
      await fileClaim(
        wallet.address!,
        submissionForm,
        phaseHandler('file'),
      )
      const submissionId = submissionForm.claimId.trim().toLowerCase()
      setInspectId(submissionId)
      setNotice({
        tone: 'success',
        message: 'Claim filed. Run adjudication when you are ready.',
      })
      await loadRecord(submissionId, false)
    } catch (cause) {
      setTransaction({
        phase: 'error',
        action: 'file',
        message: errorMessage(cause, 'Claim filing failed.'),
      })
    }
  }
  async function handleAssess() {
    const error = validateClaimId(inspectId)
    setInspectError(error)
    if (error || !requireWallet()) return
    setNotice(null)
    try {
      await assessClaim(wallet.address!, inspectId, phaseHandler('assess'))
      setNotice({
        tone: 'success',
        message: 'Adjudication finalized with a fresh on-chain verdict.',
      })
      await loadRecord(inspectId, false)
    } catch (cause) {
      setTransaction({
        phase: 'error',
        action: 'assess',
        message: errorMessage(cause, 'Adjudication failed.'),
      })
    }
  }
  async function handleWithdraw() {
    if (!task || !requireWallet()) return
    setNotice(null)
    try {
      await withdrawClaim(wallet.address!, task.warrantyId, phaseHandler('withdraw'))
      setNotice({
        tone: 'success',
        message: 'Warranty withdrawn by the issuer; the payout gate is closed.',
      })
      await loadRecord(submission?.claimId ?? inspectId, false)
    } catch (cause) {
      setTransaction({
        phase: 'error',
        action: 'withdraw',
        message: errorMessage(cause, 'Withdrawal failed.'),
      })
    }
  }

  const canWithdraw = Boolean(
    wallet.address &&
      task &&
      wallet.address.toLowerCase() === task.issuer.toLowerCase() &&
      task.state !== 2,
  )

  return (
    <div className="app-shell">
      <Header
        address={wallet.address}
        connecting={wallet.connecting}
        hasProvider={wallet.hasProvider}
        onConnect={wallet.connect}
        onDisconnect={wallet.disconnect}
      />
      {notice && (
        <div className={`notice notice-${notice.tone}`} role="status">
          {notice.tone === 'success' ? (
            <CheckCircle2 size={17} />
          ) : (
            <Info size={17} />
          )}
          <span>{notice.message}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss"
          >
            <X size={15} />
          </button>
        </div>
      )}
      <main className="main-content">
        <section className="page-heading">
          <div>
            <p className="eyebrow">Evidence-backed warranty claims</p>
            <h1>Warranty Claim Console</h1>
            <p>
              Register a public warranty terms page, required evidence,
              coverage, and claim deadline. Customers file public claims;
              GenLayer validators agree on what the evidence proves, and
              contract code prices a proportional payout.
            </p>
          </div>
          <div className="heading-meta">
            <span>
              <ShieldCheck size={16} /> Validator-read evidence
            </span>
            <span>
              <WalletCards size={16} /> Proportional payouts
            </span>
          </div>
        </section>
        <TransactionBanner state={transaction} />
        <div className="workbench-grid">
          <TaskPanel
            form={taskForm}
            errors={taskErrors}
            busy={busy}
            connected={Boolean(wallet.address)}
            onChange={updateTask}
            onReset={() => {
              setTaskForm(NEW_WARRANTY)
              setTaskErrors({})
            }}
            onSubmit={() => void handleRegister()}
          />
          <SubmissionPanel
            form={submissionForm}
            errors={submissionErrors}
            busy={busy}
            connected={Boolean(wallet.address)}
            inspectId={inspectId}
            inspectError={inspectError}
            onChange={updateSubmission}
            onInspectChange={(value) => {
              setInspectId(value)
              setInspectError(undefined)
            }}
            onRead={() => void loadRecord(inspectId)}
            onAssess={() => void handleAssess()}
            onSubmit={() => void handleSubmit()}
            onSample={() => {
              setInspectId(SAMPLE_CLAIM_ID)
              setSubmissionForm(SAMPLE_CLAIM)
              void loadRecord(SAMPLE_CLAIM_ID)
            }}
          />
        </div>
        <SubmissionResult
          submission={submission}
          task={task}
          award={award}
          accepted={accepted}
          reading={reading}
          busy={busy}
          canWithdraw={canWithdraw}
          onWithdraw={() => void handleWithdraw()}
        />
        <ComparisonPanel initialIds={SAMPLE_CLAIM_ID} />
        <section className="reference-band">
          <div className="reference-intro">
            <p className="eyebrow">Terms to payout gate</p>
            <h2>One evidence mask. Four clear outcomes.</h2>
            <p>
              Validators independently fetch the warranty terms and the
              claimant's evidence, then agree on a constrained evidence mask.
              Contract code, not an LLM, applies the deadline and prices the
              payout.
            </p>
          </div>
          <div className="policy-list">
            <div>
              <span className="policy-dot clear" />
              <div>
                <strong>Approved</strong>
                <p>Every required evidence item is proven; the payout gate opens.</p>
              </div>
            </div>
            <div>
              <span className="policy-dot review" />
              <div>
                <strong>Partial or review</strong>
                <p>
                  Proven evidence earns a proportional payout; unclear evidence
                  is never priced.
                </p>
              </div>
            </div>
            <div>
              <span className="policy-dot blocked" />
              <div>
                <strong>Denied or withdrawn</strong>
                <p>
                  Late or empty claims earn zero; withdrawal closes the payout
                  gate.
                </p>
              </div>
            </div>
          </div>
          <div className="reference-links">
            <a href={SOURCE_URL} target="_blank" rel="noreferrer">
              <GitBranch size={16} /> Console source
            </a>
            <a href={CONTRACT_SOURCE_URL} target="_blank" rel="noreferrer">
              <BookOpenCheck size={16} /> Contract & tests
            </a>
            <a href={CONTRACT_URL} target="_blank" rel="noreferrer">
              <ExternalLink size={16} /> Deployed contract
            </a>
          </div>
        </section>
        <section className="sample-note">
          <span className="sample-live" />
          Live sample terms:{' '}
          <a href={SAMPLE_TERMS_URL} target="_blank" rel="noreferrer">
            warranty-terms.md
          </a>
          <span aria-hidden="true">/</span>
          <a href={SAMPLE_EVIDENCE_URL} target="_blank" rel="noreferrer">
            claim-evidence.md
          </a>
        </section>
      </main>
      <footer className="app-footer">
        <span>
          <FileCheck2 size={13} /> Warranty Claim Console
        </span>
        <span>
          <WalletCards size={13} /> Public reads - wallet-signed writes -
          gasless StudioNet
        </span>
      </footer>
    </div>
  )
}

export default App
