import { Link, useNavigate, useParams } from 'react-router'
import AppHeader from '../../components/AppHeader'
import AppFooter from '../../components/AppFooter'
import { updateDrill, type DrillRequest } from '../../api/backend'
import { useAuth } from '../../hooks/useAuth'
import { useDrillLibrary, clearDrillLibraryCache } from './hooks/useDrillLibrary'
import DrillForm from './DrillForm'

// Coach-facing page for changing one of their own drills
// (PUT /coaches/me/drills/{id}). The drill comes from the library list and
// fills in DrillForm. Edits are live: players it's assigned to see the change.
export default function EditDrillPage() {
  const { drillId } = useParams<{ drillId: string }>()
  const { drills, loading, error } = useDrillLibrary()
  // The route param is a string; drill ids are numbers.
  const drill = drills.find((d) => d.id === Number(drillId))
  const { session } = useAuth()
  const navigate = useNavigate()

  async function handleUpdate(request: DrillRequest) {
    if (!session || !drill) throw new Error('You are signed out. Log in again.')
    await updateDrill(session.access_token, drill.id, request)
    // The detail and library pages would otherwise show the old cached drill.
    clearDrillLibraryCache()
    // Replace the form in history so Back doesn't reopen it.
    navigate(`/coach/drills/${drill.id}`, { replace: true })
  }

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-10">
        <Link to={`/coach/drills/${drillId}`} className="text-sm text-ink-mute hover:text-ink">
          ← Back to drill
        </Link>
        <h1 className="text-2xl font-semibold text-ink">Edit drill</h1>

        {/* The form only renders once the drill is found: it reads its
            starting values on the first render only. */}
        {loading ? (
          <p className="text-sm text-ink-mute">Loading drill…</p>
        ) : error ? (
          <p className="text-sm text-red-400">{error}</p>
        ) : !drill ? (
          <p className="text-sm text-ink-soft">This drill couldn't be found.</p>
        ) : !drill.custom ? (
          <p className="text-sm text-ink-soft">Built-in drills can't be edited.</p>
        ) : (
          <DrillForm
            initial={drill}
            submitLabel="Save changes"
            savingLabel="Saving…"
            onSubmit={handleUpdate}
          />
        )}
      </main>
      <AppFooter />
    </div>
  )
}
