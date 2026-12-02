import { Link, useNavigate } from 'react-router'
import AppHeader from '../../components/AppHeader'
import AppFooter from '../../components/AppFooter'
import { createDrill, type DrillRequest } from '../../api/backend'
import { useAuth } from '../../hooks/useAuth'
import { clearDrillLibraryCache } from './hooks/useDrillLibrary'
import DrillForm from './DrillForm'

// Coach-facing page for adding a drill to their own library
// (POST /coaches/me/drills). The fields live in DrillForm.
export default function CreateDrillPage() {
  const { session } = useAuth()
  const navigate = useNavigate()

  async function handleCreate(request: DrillRequest) {
    if (!session) throw new Error('You are signed out. Log in again.')
    const drill = await createDrill(session.access_token, request)
    // The library and assign pages would otherwise show the cached list
    // without the new drill.
    clearDrillLibraryCache()
    // Replace the form in history so Back doesn't reopen it.
    navigate(`/coach/drills/${drill.id}`, { replace: true })
  }

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-10">
        <Link to="/coach/drills" className="text-sm text-ink-mute hover:text-ink">
          ← Drill library
        </Link>
        <h1 className="text-2xl font-semibold text-ink">Create a drill</h1>
        <DrillForm submitLabel="Create drill" savingLabel="Creating…" onSubmit={handleCreate} />
      </main>
      <AppFooter />
    </div>
  )
}
