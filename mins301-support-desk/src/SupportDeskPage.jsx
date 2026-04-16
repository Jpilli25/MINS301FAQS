import { useEffect, useMemo, useState } from 'react'
import './App.css'
import { supabase } from './supabaseClient'

function SupportDeskPage() {
  const [platforms, setPlatforms] = useState([])
  const [assignments, setAssignments] = useState([])
  const [steps, setSteps] = useState([])
  const [tasks, setTasks] = useState([])
  const [problems, setProblems] = useState([])
  const [solutions, setSolutions] = useState([])

  const [platformId, setPlatformId] = useState('')
  const [assignmentId, setAssignmentId] = useState('')
  const [stepId, setStepId] = useState('')
  const [taskId, setTaskId] = useState('')
  const [problemId, setProblemId] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [newSolutionTitle, setNewSolutionTitle] = useState('')
  const [newSolutionDescription, setNewSolutionDescription] = useState('')
  const [newSolutionType, setNewSolutionType] = useState('')
  const [newLinkNotes, setNewLinkNotes] = useState('')

  const [copyStatus, setCopyStatus] = useState({ solutionId: null, state: 'idle', message: '' })

  const envOk = useMemo(() => {
    return Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
  }, [])

  function solutionToClipboardText(row) {
    const title = row.solution?.title ?? ''
    const type = row.solution?.solution_type ?? ''
    const description = row.solution?.description ?? ''
    const notes = row.notes ?? ''

    const lines = []
    lines.push(`Solution: ${title}`)
    if (type) lines.push(`Type: ${type}`)
    lines.push('')
    lines.push(description)

    if (notes) {
      lines.push('')
      lines.push(`Notes: ${notes}`)
    }

    return lines.join('\n')
  }

  async function writeClipboardText(text) {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return
    }

    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'absolute'
    ta.style.left = '-9999px'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }

  async function onCopySolution(row) {
    try {
      setCopyStatus({ solutionId: row.solution_id, state: 'copying', message: '' })
      await writeClipboardText(solutionToClipboardText(row))
      setCopyStatus({ solutionId: row.solution_id, state: 'success', message: 'Copied' })
      window.setTimeout(() => {
        setCopyStatus((prev) => (prev.solutionId === row.solution_id ? { solutionId: null, state: 'idle', message: '' } : prev))
      }, 1600)
    } catch (e) {
      setCopyStatus({ solutionId: row.solution_id, state: 'error', message: 'Copy failed' })
      window.setTimeout(() => {
        setCopyStatus((prev) => (prev.solutionId === row.solution_id ? { solutionId: null, state: 'idle', message: '' } : prev))
      }, 2000)
    }
  }

  async function loadPlatforms() {
    setError('')
    setLoading(true)
    const { data, error: err } = await supabase
      .from('platform')
      .select('platform_id,name,description')
      .order('name')
    setLoading(false)

    if (err) {
      setError(err.message)
      return
    }
    setPlatforms(data ?? [])
  }

  async function loadAssignments(nextPlatformId) {
    setError('')
    setLoading(true)
    const { data, error: err } = await supabase
      .from('assignment')
      .select('assignment_id,title,description,due_date')
      .eq('platform_id', nextPlatformId)
      .order('due_date', { ascending: true, nullsFirst: false })
      .order('title')
    setLoading(false)

    if (err) {
      setError(err.message)
      return
    }
    setAssignments(data ?? [])
  }

  async function loadSteps(nextAssignmentId) {
    setError('')
    setLoading(true)
    const { data, error: err } = await supabase
      .from('step')
      .select('step_id,step_name,step_number')
      .eq('assignment_id', nextAssignmentId)
      .order('step_number', { ascending: true })
    setLoading(false)

    if (err) {
      setError(err.message)
      return
    }
    setSteps(data ?? [])
  }

  async function loadTasks(nextStepId) {
    setError('')
    setLoading(true)
    if (!nextStepId) {
      setTasks([])
      setLoading(false)
      return
    }

    const { data, error: err } = await supabase
      .from('task')
      .select('task_id,step_id,task_number')
      .eq('step_id', nextStepId)
      .order('task_number', { ascending: true })

    setLoading(false)
    if (err) {
      setError(err.message)
      return
    }
    setTasks(data ?? [])
  }

  async function loadProblems(nextTaskId) {
    setError('')
    setLoading(true)

    if (!nextTaskId) {
      setProblems([])
      setLoading(false)
      return
    }

    const { data, error: err } = await supabase
      .from('problem')
      .select('problem_id,task_id,title,description,active')
      .eq('active', true)
      .eq('task_id', nextTaskId)
      .order('title')

    setLoading(false)
    if (err) {
      setError(err.message)
      return
    }
    setProblems(data ?? [])
  }

  async function loadSolutions(nextProblemId) {
    setError('')
    setLoading(true)
    const { data, error: err } = await supabase
      .from('problem_solution')
      .select(
        'problem_id,solution_id,rank_order,effectiveness_score,notes,solution:solution_id(solution_id,title,description,solution_type,active)'
      )
      .eq('problem_id', nextProblemId)
      .order('rank_order', { ascending: true })
    setLoading(false)

    if (err) {
      setError(err.message)
      return
    }
    setSolutions(data ?? [])
  }

  useEffect(() => {
    if (!envOk) return
    loadPlatforms()
  }, [envOk])

  async function onSelectPlatform(nextPlatformId) {
    setPlatformId(nextPlatformId)
    setAssignmentId('')
    setStepId('')
    setTaskId('')
    setProblemId('')
    setAssignments([])
    setSteps([])
    setTasks([])
    setProblems([])
    setSolutions([])
    if (nextPlatformId) {
      await loadAssignments(nextPlatformId)
    }
  }

  async function onSelectAssignment(nextAssignmentId) {
    setAssignmentId(nextAssignmentId)
    setStepId('')
    setTaskId('')
    setProblemId('')
    setSteps([])
    setTasks([])
    setProblems([])
    setSolutions([])
    if (nextAssignmentId) await loadSteps(nextAssignmentId)
  }

  async function onSelectStep(nextStepId) {
    setStepId(nextStepId)
    setTaskId('')
    setProblemId('')
    setTasks([])
    setProblems([])
    setSolutions([])
    if (nextStepId) {
      await loadTasks(nextStepId)
    }
  }

  async function onSelectTask(nextTaskId) {
    setTaskId(nextTaskId)
    setProblemId('')
    setProblems([])
    setSolutions([])
    if (nextTaskId) {
      await loadProblems(nextTaskId)
    }
  }

  async function onSelectProblem(nextProblemId) {
    setProblemId(nextProblemId)
    setSolutions([])
    if (nextProblemId) await loadSolutions(nextProblemId)
  }

  async function onAddSolution(e) {
    e.preventDefault()
    if (!problemId) return
    if (!newSolutionTitle.trim() || !newSolutionDescription.trim()) return

    setError('')
    setLoading(true)

    const { data: maxRankRows, error: maxRankErr } = await supabase
      .from('problem_solution')
      .select('rank_order')
      .eq('problem_id', problemId)
      .order('rank_order', { ascending: false })
      .limit(1)

    if (maxRankErr) {
      setLoading(false)
      setError(maxRankErr.message)
      return
    }

    const nextRank = (maxRankRows?.[0]?.rank_order ?? 0) + 1

    const { data: newSolutionRows, error: insertSolutionErr } = await supabase
      .from('solution')
      .insert({
        title: newSolutionTitle.trim(),
        description: newSolutionDescription.trim(),
        solution_type: newSolutionType.trim() || null,
        active: true,
      })
      .select('solution_id')
      .limit(1)

    if (insertSolutionErr) {
      setLoading(false)
      setError(insertSolutionErr.message)
      return
    }

    const solution_id = newSolutionRows?.[0]?.solution_id
    if (!solution_id) {
      setLoading(false)
      setError('Failed to create solution (missing solution_id).')
      return
    }

    const { error: linkErr } = await supabase.from('problem_solution').insert({
      problem_id: problemId,
      solution_id,
      rank_order: nextRank,
      effectiveness_score: null,
      notes: newLinkNotes.trim() || null,
    })

    setLoading(false)
    if (linkErr) {
      setError(linkErr.message)
      return
    }

    setNewSolutionTitle('')
    setNewSolutionDescription('')
    setNewSolutionType('')
    setNewLinkNotes('')
    await loadSolutions(problemId)
  }

  async function updateSolutionLink(solutionId, patch) {
    if (!problemId || !solutionId) return
    setError('')
    setLoading(true)
    const { error: err } = await supabase
      .from('problem_solution')
      .update(patch)
      .eq('problem_id', problemId)
      .eq('solution_id', solutionId)
    setLoading(false)
    if (err) {
      setError(err.message)
      return
    }
    await loadSolutions(problemId)
  }

  async function moveSolution(solutionId, direction) {
    const idx = solutions.findIndex((s) => s.solution_id === solutionId)
    if (idx === -1) return

    const swapWith = direction === 'up' ? idx - 1 : idx + 1
    if (swapWith < 0 || swapWith >= solutions.length) return

    const a = solutions[idx]
    const b = solutions[swapWith]
    await updateTwoRankOrders(a.solution_id, a.rank_order, b.solution_id, b.rank_order)
  }

  async function updateTwoRankOrders(solutionIdA, rankA, solutionIdB, rankB) {
    if (!problemId) return
    setError('')
    setLoading(true)
    const { error: err1 } = await supabase
      .from('problem_solution')
      .update({ rank_order: rankB })
      .eq('problem_id', problemId)
      .eq('solution_id', solutionIdA)
    if (err1) {
      setLoading(false)
      setError(err1.message)
      return
    }
    const { error: err2 } = await supabase
      .from('problem_solution')
      .update({ rank_order: rankA })
      .eq('problem_id', problemId)
      .eq('solution_id', solutionIdB)
    setLoading(false)
    if (err2) {
      setError(err2.message)
      return
    }
    await loadSolutions(problemId)
  }

  return (
    <div className="app">
      <header className="header">
        <div className="headerTitle">
          <h1>MIS Support Desk</h1>
          <p className="subtitle">Lookup solutions by platform, assignment, step, and problem</p>
        </div>
        <div className="headerActions">
          <button type="button" onClick={() => loadPlatforms()} disabled={loading || !envOk}>
            Refresh
          </button>
        </div>
      </header>

      {!envOk && (
        <div className="panel error">
          Missing Supabase configuration. Ensure <code>VITE_SUPABASE_URL</code> and{' '}
          <code>VITE_SUPABASE_ANON_KEY</code> exist in your <code>.env</code>.
        </div>
      )}

      {error && <div className="panel error">{error}</div>}

      <div className="grid">
        <section className="panel">
          <h2>Lookup</h2>
          <div className="formGrid">
            <label>
              <span>Platform</span>
              <select value={platformId} onChange={(e) => onSelectPlatform(e.target.value)} disabled={loading || !envOk}>
                <option value="">Select…</option>
                {platforms.map((p) => (
                  <option key={p.platform_id} value={p.platform_id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Assignment</span>
              <select
                value={assignmentId}
                onChange={(e) => onSelectAssignment(e.target.value)}
                disabled={loading || !platformId}
              >
                <option value="">Select…</option>
                {assignments.map((a) => (
                  <option key={a.assignment_id} value={a.assignment_id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Step</span>
              <select value={stepId} onChange={(e) => onSelectStep(e.target.value)} disabled={loading || !assignmentId}>
                <option value="">Select…</option>
                {steps.map((s) => (
                  <option key={s.step_id} value={s.step_id}>
                    {s.step_number}. {s.step_name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Task</span>
              <select value={taskId} onChange={(e) => onSelectTask(e.target.value)} disabled={loading || !stepId}>
                <option value="">Select…</option>
                {tasks.map((t) => {
                  const stepNum = steps.find((s) => s.step_id === t.step_id)?.step_number
                  const label = stepNum ? `${stepNum}.${t.task_number}` : t.task_number
                  return (
                    <option key={t.task_id} value={t.task_id}>
                      {label}
                    </option>
                  )
                })}
              </select>
            </label>

            <label>
              <span>Problem</span>
              <select value={problemId} onChange={(e) => onSelectProblem(e.target.value)} disabled={loading || !taskId}>
                <option value="">Select…</option>
                {problems.map((p) => (
                  <option key={p.problem_id} value={p.problem_id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="hint">
            {loading
              ? 'Loading…'
              : problemId
                ? `Solutions found: ${solutions.length}`
                : 'Select a problem to view solutions.'}
          </div>
        </section>

        <section className="panel">
          <h2>Solutions</h2>
          {!problemId ? (
            <div className="empty">No problem selected.</div>
          ) : solutions.length === 0 ? (
            <div className="empty">No solutions yet. Add one below.</div>
          ) : (
            <div className="solutions">
              {solutions.map((row, idx) => (
                <div key={row.solution_id} className="solutionCard">
                  <div className="solutionTop">
                    <div className="solutionTitle">
                      <div className="rank">#{row.rank_order}</div>
                      <div>
                        <div className="titleLine">{row.solution?.title ?? '(missing solution)'}</div>
                        <div className="metaLine">{row.solution?.solution_type ?? 'Unspecified type'}</div>
                      </div>
                    </div>
                    <div className="solutionActions">
                      <button type="button" onClick={() => onCopySolution(row)} disabled={loading}>
                        {copyStatus.solutionId === row.solution_id && copyStatus.state === 'success' ? 'Copied' : 'Copy'}
                      </button>
                      <button type="button" onClick={() => moveSolution(row.solution_id, 'up')} disabled={loading || idx === 0}>
                        Up
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSolution(row.solution_id, 'down')}
                        disabled={loading || idx === solutions.length - 1}
                      >
                        Down
                      </button>
                    </div>
                  </div>

                  <div className="solutionBody">
                    <div className="desc">{row.solution?.description}</div>

                    {copyStatus.solutionId === row.solution_id && copyStatus.message && (
                      <div className={`copyFeedback ${copyStatus.state}`}>{copyStatus.message}</div>
                    )}

                    <div className="inlineForm">
                      <label>
                        <span>Effectiveness</span>
                        <input
                          inputMode="decimal"
                          value={row.effectiveness_score ?? ''}
                          onChange={(e) => {
                            const value = e.target.value
                            setSolutions((prev) =>
                              prev.map((s) =>
                                s.solution_id === row.solution_id
                                  ? {
                                      ...s,
                                      effectiveness_score: value === '' ? null : Number(value),
                                    }
                                  : s
                              )
                            )
                          }}
                          onBlur={() => updateSolutionLink(row.solution_id, { effectiveness_score: row.effectiveness_score })}
                          disabled={loading}
                          placeholder="(optional)"
                        />
                      </label>

                      <label className="notes">
                        <span>Notes</span>
                        <input
                          value={row.notes ?? ''}
                          onChange={(e) => {
                            const value = e.target.value
                            setSolutions((prev) =>
                              prev.map((s) =>
                                s.solution_id === row.solution_id
                                  ? {
                                      ...s,
                                      notes: value,
                                    }
                                  : s
                              )
                            )
                          }}
                          onBlur={() => updateSolutionLink(row.solution_id, { notes: row.notes || null })}
                          disabled={loading}
                          placeholder="Support staff notes"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="divider" />

          <h3>Add a new solution</h3>
          <form onSubmit={onAddSolution} className="addForm">
            <label>
              <span>Title</span>
              <input value={newSolutionTitle} onChange={(e) => setNewSolutionTitle(e.target.value)} disabled={loading || !problemId} />
            </label>
            <label>
              <span>Type</span>
              <input
                value={newSolutionType}
                onChange={(e) => setNewSolutionType(e.target.value)}
                disabled={loading || !problemId}
                placeholder="Excel / Salesforce / Tableau / SAP / LinkedIn"
              />
            </label>
            <label className="full">
              <span>Description</span>
              <textarea
                value={newSolutionDescription}
                onChange={(e) => setNewSolutionDescription(e.target.value)}
                disabled={loading || !problemId}
                rows={4}
              />
            </label>
            <label className="full">
              <span>Notes (optional)</span>
              <input value={newLinkNotes} onChange={(e) => setNewLinkNotes(e.target.value)} disabled={loading || !problemId} />
            </label>
            <div className="actions full">
              <button type="submit" disabled={loading || !problemId || !newSolutionTitle.trim() || !newSolutionDescription.trim()}>
                Add solution
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  )
}

export default SupportDeskPage
