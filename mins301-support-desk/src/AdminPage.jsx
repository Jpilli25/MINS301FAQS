import { useEffect, useMemo, useState } from 'react'
import './App.css'
import { supabase } from './supabaseClient'

function emptyRowFor(table) {
  switch (table) {
    case 'platform':
      return { name: '', description: '' }
    case 'assignment':
      return { platform_id: '', title: '', description: '', due_date: '' }
    case 'step':
      return { assignment_id: '', step_name: '', step_order: 1, description: '' }
    case 'problem':
      return {
        scope: 'step',
        platform_id: '',
        assignment_id: '',
        step_id: '',
        title: '',
        description: '',
        active: true,
      }
    case 'solution':
      return { title: '', description: '', solution_type: '', active: true }
    case 'problem_solution':
      return { problem_id: '', solution_id: '', rank_order: 1, effectiveness_score: '', notes: '' }
    default:
      return {}
  }
}

function AdminPage() {
  const envOk = useMemo(() => {
    return Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
  }, [])

  const [table, setTable] = useState('platform')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [platforms, setPlatforms] = useState([])
  const [assignments, setAssignments] = useState([])
  const [steps, setSteps] = useState([])
  const [problems, setProblems] = useState([])
  const [solutions, setSolutions] = useState([])

  const [createRow, setCreateRow] = useState(() => emptyRowFor('platform'))

  const [editRow, setEditRow] = useState(null)

  function configFor(t) {
    switch (t) {
      case 'platform':
        return {
          label: 'Platform',
          pk: ['platform_id'],
          columns: [
            { name: 'platform_id', label: 'ID', readOnly: true },
            { name: 'name', label: 'Name', required: true },
            { name: 'description', label: 'Description', type: 'textarea' },
            { name: 'created_at', label: 'Created', readOnly: true },
            { name: 'updated_at', label: 'Updated', readOnly: true },
          ],
          select: 'platform_id,name,description,created_at,updated_at',
          order: { column: 'name', ascending: true },
        }
      case 'assignment':
        return {
          label: 'Assignment',
          pk: ['assignment_id'],
          columns: [
            { name: 'assignment_id', label: 'ID', readOnly: true },
            { name: 'platform_id', label: 'Platform', required: true, type: 'platform' },
            { name: 'title', label: 'Title', required: true },
            { name: 'description', label: 'Description', type: 'textarea' },
            { name: 'due_date', label: 'Due Date', type: 'datetime' },
            { name: 'created_at', label: 'Created', readOnly: true },
            { name: 'updated_at', label: 'Updated', readOnly: true },
          ],
          select: 'assignment_id,platform_id,title,description,due_date,created_at,updated_at',
          order: { column: 'created_at', ascending: false },
        }
      case 'step':
        return {
          label: 'Step',
          pk: ['step_id'],
          columns: [
            { name: 'step_id', label: 'ID', readOnly: true },
            { name: 'assignment_id', label: 'Assignment', required: true, type: 'assignment' },
            { name: 'step_name', label: 'Step Name', required: true },
            { name: 'step_order', label: 'Order', required: true, type: 'number' },
            { name: 'description', label: 'Description', type: 'textarea' },
            { name: 'created_at', label: 'Created', readOnly: true },
            { name: 'updated_at', label: 'Updated', readOnly: true },
          ],
          select: 'step_id,assignment_id,step_name,step_order,description,created_at,updated_at',
          order: { column: 'created_at', ascending: false },
        }
      case 'problem':
        return {
          label: 'Problem',
          pk: ['problem_id'],
          columns: [
            { name: 'problem_id', label: 'ID', readOnly: true },
            { name: 'scope', label: 'Scope', required: true, type: 'problem_scope', virtual: true },
            { name: 'platform_id', label: 'Platform', type: 'platform' },
            { name: 'assignment_id', label: 'Assignment', type: 'assignment' },
            { name: 'step_id', label: 'Step', type: 'step' },
            { name: 'title', label: 'Title', required: true },
            { name: 'description', label: 'Description', type: 'textarea' },
            { name: 'active', label: 'Active', type: 'boolean' },
            { name: 'created_at', label: 'Created', readOnly: true },
            { name: 'updated_at', label: 'Updated', readOnly: true },
          ],
          select: 'problem_id,platform_id,assignment_id,step_id,title,description,active,created_at,updated_at',
          order: { column: 'created_at', ascending: false },
        }
      case 'solution':
        return {
          label: 'Solution',
          pk: ['solution_id'],
          columns: [
            { name: 'solution_id', label: 'ID', readOnly: true },
            { name: 'title', label: 'Title', required: true },
            { name: 'solution_type', label: 'Type' },
            { name: 'description', label: 'Description', required: true, type: 'textarea' },
            { name: 'active', label: 'Active', type: 'boolean' },
            { name: 'created_at', label: 'Created', readOnly: true },
            { name: 'updated_at', label: 'Updated', readOnly: true },
          ],
          select: 'solution_id,title,description,solution_type,active,created_at,updated_at',
          order: { column: 'created_at', ascending: false },
        }
      case 'problem_solution':
        return {
          label: 'Problem ↔ Solution',
          pk: ['problem_id', 'solution_id'],
          columns: [
            { name: 'problem_id', label: 'Problem', required: true, type: 'problem' },
            { name: 'solution_id', label: 'Solution', required: true, type: 'solution' },
            { name: 'rank_order', label: 'Rank', required: true, type: 'number' },
            { name: 'effectiveness_score', label: 'Effectiveness', type: 'number' },
            { name: 'notes', label: 'Notes' },
            { name: 'created_at', label: 'Created', readOnly: true },
          ],
          select: 'problem_id,solution_id,rank_order,effectiveness_score,notes,created_at',
          order: { column: 'rank_order', ascending: true },
        }
      default:
        return { label: t, pk: [], columns: [], select: '*', order: { column: 'created_at', ascending: false } }
    }
  }

  const cfg = configFor(table)

  function deriveProblemScope(row) {
    if (row?.step_id) return 'step'
    if (row?.assignment_id) return 'assignment'
    if (row?.platform_id) return 'platform'
    return 'step'
  }

  function keyForRow(r) {
    return cfg.pk.map((k) => r[k]).join('::')
  }

  async function loadReferenceData() {
    const [{ data: pData }, { data: aData }, { data: sData }, { data: prData }, { data: soData }] = await Promise.all([
      supabase.from('platform').select('platform_id,name').order('name'),
      supabase.from('assignment').select('assignment_id,title').order('title'),
      supabase.from('step').select('step_id,step_name,step_order').order('step_order'),
      supabase.from('problem').select('problem_id,title').order('title'),
      supabase.from('solution').select('solution_id,title').order('title'),
    ])

    setPlatforms(pData ?? [])
    setAssignments(aData ?? [])
    setSteps(sData ?? [])
    setProblems(prData ?? [])
    setSolutions(soData ?? [])
  }

  async function loadRows(nextTable) {
    setError('')
    setLoading(true)
    const nextCfg = configFor(nextTable)
    const { data, error: err } = await supabase
      .from(nextTable)
      .select(nextCfg.select)
      .order(nextCfg.order.column, { ascending: nextCfg.order.ascending })
      .limit(200)
    setLoading(false)

    if (err) {
      setError(err.message)
      return
    }
    setRows(data ?? [])
  }

  useEffect(() => {
    if (!envOk) return
    loadReferenceData()
  }, [envOk])

  useEffect(() => {
    if (!envOk) return
    if (table === 'problem') {
      setCreateRow(emptyRowFor('problem'))
    } else {
      setCreateRow(emptyRowFor(table))
    }
    setEditRow(null)
    loadRows(table)
  }, [envOk, table])

  function applyProblemFieldChange(setter, field, value) {
    setter((prev) => {
      if (!prev) return prev

      if (field === 'scope') {
        const nextScope = value || 'step'
        if (nextScope === 'platform') return { ...prev, scope: nextScope, platform_id: '', assignment_id: '', step_id: '' }
        if (nextScope === 'assignment') return { ...prev, scope: nextScope, platform_id: '', assignment_id: '', step_id: '' }
        return { ...prev, scope: nextScope, platform_id: '', assignment_id: '', step_id: '' }
      }

      if (field === 'platform_id') {
        return { ...prev, scope: 'platform', platform_id: value, assignment_id: '', step_id: '' }
      }
      if (field === 'assignment_id') {
        return { ...prev, scope: 'assignment', platform_id: '', assignment_id: value, step_id: '' }
      }
      if (field === 'step_id') {
        return { ...prev, scope: 'step', platform_id: '', assignment_id: '', step_id: value }
      }

      return { ...prev, [field]: value }
    })
  }

  function normalizeValue(col, value) {
    if (col.type === 'number') {
      if (value === '' || value === null || typeof value === 'undefined') return null
      const num = Number(value)
      return Number.isNaN(num) ? null : num
    }
    if (col.type === 'boolean') {
      return Boolean(value)
    }
    if (col.type === 'datetime') {
      if (!value) return null
      return value
    }
    if (value === '') return null
    return value
  }

  function pickWritable(rowObj) {
    const out = {}
    for (const col of cfg.columns) {
      if (col.readOnly) continue
      if (col.virtual) continue
      out[col.name] = normalizeValue(col, rowObj[col.name])
    }
    return out
  }

  function renderInput(col, value, setValue, disabled) {
    if (col.readOnly) {
      return <input value={value ?? ''} disabled />
    }

    if (col.type === 'textarea') {
      return <textarea rows={3} value={value ?? ''} onChange={(e) => setValue(e.target.value)} disabled={disabled} />
    }

    if (col.type === 'boolean') {
      return (
        <select value={String(Boolean(value))} onChange={(e) => setValue(e.target.value === 'true')} disabled={disabled}>
          <option value="true">true</option>
          <option value="false">false</option>
        </select>
      )
    }

    if (col.type === 'number') {
      return <input inputMode="numeric" value={value ?? ''} onChange={(e) => setValue(e.target.value)} disabled={disabled} />
    }

    if (col.type === 'datetime') {
      return (
        <input
          type="datetime-local"
          value={value ? String(value).slice(0, 16) : ''}
          onChange={(e) => setValue(e.target.value)}
          disabled={disabled}
        />
      )
    }

    if (col.type === 'problem_scope') {
      return (
        <select value={value ?? 'step'} onChange={(e) => setValue(e.target.value)} disabled={disabled}>
          <option value="platform">Platform-wide</option>
          <option value="assignment">Assignment-wide</option>
          <option value="step">Step-specific</option>
        </select>
      )
    }

    if (col.type === 'platform') {
      return (
        <select value={value ?? ''} onChange={(e) => setValue(e.target.value)} disabled={disabled}>
          <option value="">Select…</option>
          {platforms.map((p) => (
            <option key={p.platform_id} value={p.platform_id}>
              {p.name}
            </option>
          ))}
        </select>
      )
    }

    if (col.type === 'assignment') {
      return (
        <select value={value ?? ''} onChange={(e) => setValue(e.target.value)} disabled={disabled}>
          <option value="">Select…</option>
          {assignments.map((a) => (
            <option key={a.assignment_id} value={a.assignment_id}>
              {a.title}
            </option>
          ))}
        </select>
      )
    }

    if (col.type === 'step') {
      return (
        <select value={value ?? ''} onChange={(e) => setValue(e.target.value)} disabled={disabled}>
          <option value="">Select…</option>
          {steps.map((s) => (
            <option key={s.step_id} value={s.step_id}>
              {s.step_order}. {s.step_name}
            </option>
          ))}
        </select>
      )
    }

    if (col.type === 'problem') {
      return (
        <select value={value ?? ''} onChange={(e) => setValue(e.target.value)} disabled={disabled}>
          <option value="">Select…</option>
          {problems.map((p) => (
            <option key={p.problem_id} value={p.problem_id}>
              {p.title}
            </option>
          ))}
        </select>
      )
    }

    if (col.type === 'solution') {
      return (
        <select value={value ?? ''} onChange={(e) => setValue(e.target.value)} disabled={disabled}>
          <option value="">Select…</option>
          {solutions.map((s) => (
            <option key={s.solution_id} value={s.solution_id}>
              {s.title}
            </option>
          ))}
        </select>
      )
    }

    return <input value={value ?? ''} onChange={(e) => setValue(e.target.value)} disabled={disabled} />
  }

  async function onCreate(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const payload = pickWritable(createRow)
    const { error: err } = await supabase.from(table).insert(payload)
    setLoading(false)
    if (err) {
      setError(err.message)
      return
    }
    setCreateRow(emptyRowFor(table))
    await loadReferenceData()
    await loadRows(table)
  }

  async function onStartEdit(r) {
    if (table === 'problem') {
      setEditRow({ ...r, scope: deriveProblemScope(r) })
      return
    }
    setEditRow({ ...r })
  }

  async function onCancelEdit() {
    setEditRow(null)
  }

  async function onSaveEdit(e) {
    e.preventDefault()
    if (!editRow) return

    setError('')
    setLoading(true)

    const patch = pickWritable(editRow)
    let q = supabase.from(table).update(patch)
    for (const pkCol of cfg.pk) {
      q = q.eq(pkCol, editRow[pkCol])
    }

    const { error: err } = await q
    setLoading(false)

    if (err) {
      setError(err.message)
      return
    }

    setEditRow(null)
    await loadReferenceData()
    await loadRows(table)
  }

  async function onDelete(r) {
    const ok = window.confirm('Delete this record? This cannot be undone.')
    if (!ok) return

    setError('')
    setLoading(true)

    let q = supabase.from(table).delete()
    for (const pkCol of cfg.pk) {
      q = q.eq(pkCol, r[pkCol])
    }

    const { error: err } = await q
    setLoading(false)

    if (err) {
      setError(err.message)
      return
    }

    await loadReferenceData()
    await loadRows(table)
  }

  return (
    <div className="app">
      <header className="header">
        <div className="headerTitle">
          <h1>Database Maintenance</h1>
          <p className="subtitle">CRUD operations for all tables (Option A requires permissive Supabase access)</p>
        </div>
        <div className="headerActions">
          <button type="button" onClick={() => loadRows(table)} disabled={loading || !envOk}>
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

      <div className="panel">
        <div className="adminBar">
          <label>
            <span>Table</span>
            <select value={table} onChange={(e) => setTable(e.target.value)} disabled={loading}>
              <option value="platform">platform</option>
              <option value="assignment">assignment</option>
              <option value="step">step</option>
              <option value="problem">problem</option>
              <option value="solution">solution</option>
              <option value="problem_solution">problem_solution</option>
            </select>
          </label>
          <div className="adminHint">Showing up to {rows.length} rows</div>
        </div>
      </div>

      <div className="grid">
        <section className="panel">
          <h2>Create {cfg.label}</h2>
          <form onSubmit={onCreate} className="adminForm">
            {cfg.columns
              .filter((c) => !c.readOnly)
              .map((col) => (
                <label key={col.name} className={col.type === 'textarea' ? 'full' : ''}>
                  <span>
                    {col.label}
                    {col.required ? ' *' : ''}
                  </span>
                  {renderInput(
                    col,
                    createRow[col.name],
                    (v) =>
                      table === 'problem'
                        ? applyProblemFieldChange(setCreateRow, col.name, v)
                        : setCreateRow((prev) => ({ ...prev, [col.name]: v })),
                    loading
                  )}
                </label>
              ))}
            <div className="actions full">
              <button type="submit" disabled={loading}>
                Create
              </button>
            </div>
          </form>
        </section>

        <section className="panel">
          <h2>Existing {cfg.label}</h2>
          <div className="adminList">
            {rows.map((r) => {
              const k = keyForRow(r)
              return (
                <div key={k} className="adminCard">
                  <div className="adminCardTop">
                    <div className="adminCardTitle">
                      {cfg.pk.map((pk) => (
                        <div key={pk} className="adminPk">
                          <span className="adminPkLabel">{pk}</span>
                          <span className="adminPkValue">{String(r[pk])}</span>
                        </div>
                      ))}
                    </div>
                    <div className="adminCardActions">
                      <button type="button" onClick={() => onStartEdit(r)} disabled={loading}>
                        Edit
                      </button>
                      <button type="button" onClick={() => onDelete(r)} disabled={loading}>
                        Delete
                      </button>
                    </div>
                  </div>
                  <div className="adminCardBody">
                    {cfg.columns
                      .filter((c) => !cfg.pk.includes(c.name))
                      .map((col) => (
                        <div key={col.name} className="adminField">
                          <div className="adminFieldLabel">{col.label}</div>
                          <div className="adminFieldValue">{String(r[col.name] ?? '')}</div>
                        </div>
                      ))}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      {editRow && (
        <div className="panel" style={{ marginTop: 16 }}>
          <h2>Edit {cfg.label}</h2>
          <form onSubmit={onSaveEdit} className="adminForm">
            {cfg.columns.map((col) => (
              <label key={col.name} className={col.type === 'textarea' ? 'full' : ''}>
                <span>
                  {col.label}
                  {col.required ? ' *' : ''}
                </span>
                {renderInput(
                  col,
                  editRow[col.name],
                  (v) =>
                    table === 'problem'
                      ? applyProblemFieldChange(setEditRow, col.name, v)
                      : setEditRow((prev) => ({ ...prev, [col.name]: v })),
                  loading
                )}
              </label>
            ))}
            <div className="actions full" style={{ gap: 8 }}>
              <button type="button" onClick={onCancelEdit} disabled={loading}>
                Cancel
              </button>
              <button type="submit" disabled={loading}>
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default AdminPage
