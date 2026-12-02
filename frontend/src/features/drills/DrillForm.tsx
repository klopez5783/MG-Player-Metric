import { useState } from 'react'
import type { DrillDifficulty, DrillRequest, DrillResponse } from '../../api/backend'
import { useAttributeCatalog } from '../evaluations/useAttributeCatalog'

interface DrillFormProps {
  // The drill being edited, or undefined for a new one. Only read on the first
  // render, so render the form once the drill has loaded.
  initial?: DrillResponse
  submitLabel: string
  savingLabel: string
  // Saves the drill. Throw to show the message under the button.
  onSubmit: (request: DrillRequest) => Promise<void>
}

// The drill fields and skill picker, shared by CreateDrillPage and
// EditDrillPage. Only the name is required. The limits below match the checks
// on the backend's DrillRequest, so the coach sees a problem here instead of a
// 400 after saving.
export default function DrillForm({ initial, submitLabel, savingLabel, onSubmit }: DrillFormProps) {
  const { catalog, loading: catalogLoading, error: catalogError } = useAttributeCatalog()

  // Form fields hold strings, so nulls from the drill become ''.
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [instructions, setInstructions] = useState(initial?.instructions ?? '')
  const [durationMinutes, setDurationMinutes] = useState(initial?.durationMinutes?.toString() ?? '')
  const [difficulty, setDifficulty] = useState<DrillDifficulty | ''>(initial?.difficulty ?? '')
  const [equipment, setEquipment] = useState(initial?.equipment ?? '')
  const [demoVideoUrl, setDemoVideoUrl] = useState(initial?.demoVideoUrl ?? '')
  const [requiresVideo, setRequiresVideo] = useState(initial?.requiresVideo ?? false)
  const [subAttributeIds, setSubAttributeIds] = useState<Set<number>>(
    () => new Set(initial?.subAttributes.map((sub) => sub.id)),
  )

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  // Inputs give strings; the backend wants a whole number above zero.
  const duration = durationMinutes.trim() === '' ? null : Number(durationMinutes)
  const durationInvalid = duration !== null && (!Number.isInteger(duration) || duration <= 0)
  // The backend only accepts http(s) links, since players open them.
  const urlInvalid = demoVideoUrl.trim() !== '' && !/^https?:\/\/.+/.test(demoVideoUrl.trim())

  const canSave = name.trim() !== '' && !durationInvalid && !urlInvalid && !saving

  function toggleSkill(id: number) {
    setSubAttributeIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function handleSave() {
    if (!canSave) return

    setSaving(true)
    setSaveError(null)
    try {
      // Empty fields are sent as null, which clears them on an edit.
      await onSubmit({
        name: name.trim(),
        description: description.trim() || null,
        instructions: instructions.trim() || null,
        durationMinutes: duration,
        difficulty: difficulty || null,
        equipment: equipment.trim() || null,
        demoVideoUrl: demoVideoUrl.trim() || null,
        requiresVideo,
        subAttributeIds: [...subAttributeIds],
      })
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save the drill.')
      setSaving(false)
    }
  }

  return (
    <>
      <section className="space-y-4 rounded-2xl border border-line bg-surface p-6">
        <Field label="Name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            placeholder="e.g. Rondo 4v1"
            className={fieldClass}
          />
        </Field>

        <Field label="Description (optional)">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            rows={2}
            placeholder="What the drill is and what it works on."
            className={fieldClass}
          />
        </Field>

        <Field label="Instructions (optional)">
          <textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            maxLength={2000}
            rows={5}
            placeholder="Step by step, as the player will read it."
            className={fieldClass}
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Duration in minutes (optional)">
            <input
              type="number"
              min={1}
              step={1}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className={fieldClass}
            />
            {durationInvalid && (
              <p className="mt-1 text-xs text-red-400">Enter a whole number of minutes.</p>
            )}
          </Field>
          <Field label="Difficulty (optional)">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DrillDifficulty | '')}
              className={fieldClass}
            >
              <option value="">Not set</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </Field>
        </div>

        <Field label="Equipment (optional)">
          <input
            value={equipment}
            onChange={(e) => setEquipment(e.target.value)}
            maxLength={200}
            placeholder="e.g. 6 cones, 1 ball"
            className={fieldClass}
          />
        </Field>

        <Field label="Demo video link (optional)">
          <input
            type="url"
            value={demoVideoUrl}
            onChange={(e) => setDemoVideoUrl(e.target.value)}
            maxLength={500}
            placeholder="https://www.youtube.com/watch?v=…"
            className={fieldClass}
          />
          {urlInvalid && (
            <p className="mt-1 text-xs text-red-400">The link must start with http:// or https://.</p>
          )}
        </Field>

        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={requiresVideo}
            onChange={(e) => setRequiresVideo(e.target.checked)}
            className="accent-accent"
          />
          Players must upload a video of this drill
        </label>
      </section>

      {/* Skill picker: one group of checkboxes per category */}
      <section className="space-y-4 rounded-2xl border border-line bg-surface p-6">
        <div>
          <h2 className="text-sm font-semibold text-ink">Skills trained</h2>
          <p className="mt-1 text-xs text-ink-mute">
            {subAttributeIds.size === 0
              ? 'Optional. Pick the skills this drill works on.'
              : `${subAttributeIds.size} selected`}
          </p>
        </div>

        {catalogLoading ? (
          <p className="text-sm text-ink-mute">Loading skills…</p>
        ) : catalogError ? (
          <p className="text-sm text-red-400">{catalogError}</p>
        ) : (
          catalog.map((attribute) => (
            <fieldset key={attribute.id}>
              <legend className="text-xs font-medium text-ink-mute">{attribute.name}</legend>
              <div className="mt-1 grid gap-1 sm:grid-cols-2">
                {attribute.subAttributes.map((sub) => (
                  <label key={sub.id} className="flex items-center gap-2 text-sm text-ink-soft">
                    <input
                      type="checkbox"
                      checked={subAttributeIds.has(sub.id)}
                      onChange={() => toggleSkill(sub.id)}
                      className="accent-accent"
                    />
                    {sub.name}
                  </label>
                ))}
              </div>
            </fieldset>
          ))
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={!canSave}
          className="rounded-lg bg-accent px-6 py-2.5 text-sm font-medium text-ink transition hover:bg-accent-hover active:bg-accent-active disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? savingLabel : submitLabel}
        </button>
        {saveError && <p className="text-sm text-red-400">{saveError}</p>}
      </div>
    </>
  )
}

const fieldClass =
  'w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent'

// A small label stacked above any input.
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-ink-mute">{label}</label>
      {children}
    </div>
  )
}
