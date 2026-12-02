import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import AppHeader from '../../components/AppHeader'
import AppFooter from '../../components/AppFooter'
import { deleteDrill, type DrillResponse } from '../../api/backend'
import { useAuth } from '../../hooks/useAuth'
import { useDrillLibrary, clearDrillLibraryCache } from './hooks/useDrillLibrary'

// One drill from the coach's library. Reads it from the library list, so no
// extra endpoint is needed. Only the coach's own drills can be deleted;
// built-in ones are read-only.
export default function CoachDrillDetailPage() {
  const { drillId } = useParams<{ drillId: string }>()
  const { drills, loading, error } = useDrillLibrary()
  // The route param is a string; drill ids are numbers.
  const drill = drills.find((d) => d.id === Number(drillId))
  console.log('drill', drill, drillId, drills)
  const { session } = useAuth()
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  async function handleDelete() {
    if (!session || !drill) return
    const confirmed = window.confirm(
      `Delete "${drill.name}"? Players who already have this drill keep it.`,
    )
    if (!confirmed) return

    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteDrill(session.access_token, drill.id)
      // The library page would otherwise show the cached list with this drill in it.
      clearDrillLibraryCache()
      navigate('/coach/drills', { replace: true })
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Could not delete drill.')
      setDeleting(false)
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />
      <main className="mx-auto max-w-2xl px-4 py-10">
        <Link
          to="/coach/drills"
          className="text-sm font-medium text-ink-soft underline hover:text-ink"
        >
          ← Back to drill library
        </Link>

        {loading ? (
          <p className="mt-6 text-sm text-ink-mute">Loading drill…</p>
        ) : error ? (
          <p className="mt-6 text-sm text-red-400">{error}</p>
        ) : !drill ? (
          <p className="mt-6 text-sm text-ink-soft">This drill couldn't be found.</p>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold text-ink">{drill.name}</h1>
              <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-xs text-ink-mute">
                {drill.custom ? 'Yours' : 'Built-in'}
              </span>
            </div>
            <p className="mt-1 text-sm text-ink-mute">{summary(drill)}</p>

            {drill.description && (
              <p className="mt-4 whitespace-pre-line text-sm text-ink-soft">{drill.description}</p>
            )}

            <section className="mt-6 rounded-2xl border border-line bg-surface p-6">
              <h2 className="text-sm font-semibold text-ink">Instructions</h2>
              {drill.equipment && (
                <p className="mt-2 text-xs text-ink-mute">Equipment: {drill.equipment}</p>
              )}
              <p className="mt-2 whitespace-pre-line text-sm text-ink-soft">
                {drill.instructions ?? '—'}
              </p>
              {drill.demoVideoUrl && (
                <a
                  href={drill.demoVideoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-block text-sm font-medium text-accent hover:underline"
                >
                  Watch demo video ↗
                </a>
              )}
            </section>

            <section className="mt-4 rounded-2xl border border-line bg-surface p-6">
              <h2 className="text-sm font-semibold text-ink">Skills trained</h2>
              {drill.subAttributes.length === 0 ? (
                <p className="mt-2 text-sm text-ink-soft">No skills linked to this drill.</p>
              ) : (
                <dl className="mt-2 space-y-2">
                  {groupByAttribute(drill).map(([attribute, skills]) => (
                    <div key={attribute}>
                      <dt className="text-xs text-ink-mute">{attribute}</dt>
                      <dd className="text-sm text-ink-soft">{skills.join(', ')}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/coach/drills/assign"
                className="rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-accent-hover active:bg-accent-active"
              >
                Assign a drill
              </Link>
              {drill.custom && (
                <Link
                  to={`/coach/drills/${drill.id}/edit`}
                  className="rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-surface-hover"
                >
                  Edit drill
                </Link>
              )}
              {drill.custom && (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="rounded-lg border border-line bg-canvas px-4 py-2.5 text-sm font-medium text-red-400 transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deleting ? 'Deleting…' : 'Delete drill'}
                </button>
              )}
            </div>
            {deleteError && <p className="mt-2 text-xs text-red-400">{deleteError}</p>}
          </>
        )}
      </main>
      <AppFooter />
    </div>
  )
}

// "Intermediate · 15 min · Video required", leaving out anything not set.
function summary(drill: DrillResponse): string {
  const parts: string[] = []
  if (drill.difficulty) parts.push(drill.difficulty[0].toUpperCase() + drill.difficulty.slice(1))
  if (drill.durationMinutes) parts.push(`${drill.durationMinutes} min`)
  parts.push(drill.requiresVideo ? 'Video required' : 'No video needed')
  return parts.join(' · ')
}

// Sub-attributes arrive sorted by category, so grouping keeps that order:
// [["Passing", ["Short passing", "Long passing"]], ...]
function groupByAttribute(drill: DrillResponse): [string, string[]][] {
  const groups = new Map<string, string[]>()
  for (const sub of drill.subAttributes) {
    const list = groups.get(sub.attributeName) ?? []
    list.push(sub.name)
    groups.set(sub.attributeName, list)
  }
  return [...groups.entries()]
}
