const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

// Sent after the video is in Storage: where it landed ("<player id>/<assignment
// id>.mp4") and an optional note for the coach. The file itself isn't sent.
export interface SubmitDrillRequest {
  videoPath: string
  playerNote: string | null
}

export interface AssignedDrillResponse {
  id: number
  drillId: number
  drillName: string
  description: string | null
  instructions: string | null
  equipment: string | null
  demoVideoUrl: string | null
  difficulty: string
  durationMinutes: number
  requiresVideo: boolean
  playerId: string
  playerName: string
  dueDate: string | null
  status: 'assigned' | 'submitted' | 'reviewed'
  coachNote: string | null
  assignedAt: string
  submittedAt: string
  reviewedAt: string
  videoPath: string | null
  playerNote: string | null
  coachReviewComment: string | null
}

// Sent when the coach marks a submission reviewed.
export interface ReviewDrillRequest {
  comment: string | null
}

export interface CreateEvaluationResponse {
  evaluationId: number
}

export type Role = 'coach' | 'player'

export interface SubAttributeRatingResponse {
  subAttributeId: number
  name: string
  rating: number
  comment: string | null
}

export interface AttributeRatingResponse {
  attributeId: number
  name: string
  rating: number | null
  comment: string | null
  subAttributes: SubAttributeRatingResponse[]
}

export interface EvaluationDetailResponse {
  id: number
  playerId: string
  playerName: string | null
  evaluationDate: string
  evaluationType: string
  overallRating: number | null
  strengths: string | null
  weaknesses: string | null
  generalComment: string | null
  attributes: AttributeRatingResponse[]
}

export interface SyncUserResponse {
  id: string
  email: string
  role: Role
}

export interface MeResponse {
  id: string
  email: string
  name: string | null
  role: Role
}

// One player on the logged-in account (GET /players/me). A parent's account
// has one per child. Age is worked out from the date of birth on the backend;
// the coach fields are null until this player joins a coach.
export interface PlayerSummary {
  id: string
  name: string | null
  dateOfBirth: string | null
  age: number | null
  position: string | null
  team: string | null
  coachId: string | null
  coachName: string | null
}

// Adds a player to the logged-in account. dateOfBirth is "YYYY-MM-DD".
export interface CreatePlayerRequest {
  name: string
  dateOfBirth: string | null
  position: string | null
  team: string | null
}

// Replaces every field: send the current values for anything not being
// changed, and null to clear one.
export type UpdatePlayerRequest = CreatePlayerRequest

export interface InviteCodeResponse {
  inviteCode: string
}

export interface Player {
  id: string
  name: string | null
  team: string | null
  position: string | null
}

export interface AttributeResponse {
  id: number
  name: string
  description: string | null
  subAttributes: SubAttributeResponse[]
}

export interface SubAttributeResponse {
  id: number
  name: string
}

// Matches the CHECK constraint on drills.difficulty.
export type DrillDifficulty = 'beginner' | 'intermediate' | 'advanced'

// A sub-attribute a drill trains, with its parent attribute's name.
export interface DrillSubAttributeResponse {
  id: number
  name: string
  attributeName: string
}

// One drill in the coach's library (GET /coaches/me/drills). custom is true
// for the coach's own drills, false for built-in ones.
export interface DrillResponse {
  id: number
  name: string
  description: string | null
  instructions: string | null
  durationMinutes: number | null
  difficulty: DrillDifficulty | null
  equipment: string | null
  demoVideoUrl: string | null
  requiresVideo: boolean
  custom: boolean
  subAttributes: DrillSubAttributeResponse[]
}

// Creates (POST /coaches/me/drills) or edits (PUT /coaches/me/drills/{id}) one
// of the coach's own drills. Edits replace every field, so send the current
// values for anything not being changed, and null to clear one. Only name is
// required; demoVideoUrl must start with http:// or https://.
export interface DrillRequest {
  name: string
  description: string | null
  instructions: string | null
  durationMinutes: number | null
  difficulty: DrillDifficulty | null
  equipment: string | null
  demoVideoUrl: string | null
  requiresVideo: boolean
  // The skills the drill trains; may be empty.
  subAttributeIds: number[]
}

export async function syncUser(accessToken: string, role: Role, name?: string): Promise<SyncUserResponse> {
  const res = await fetch(`${API_URL}/users/sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ role, name }),
  })

  if (!res.ok) {
    throw new Error(`Profile sync failed (${res.status})`)
  }
  return res.json()
}

export async function getMe(accessToken: string): Promise<MeResponse> {
  const res = await fetch(`${API_URL}/users/me`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  })

  if (!res.ok) {
    throw new Error(`Failed to fetch user profile (${res.status})`)
  }
  return res.json()
}

export async function getInviteCode(accessToken: string): Promise<InviteCodeResponse> {
  const res = await fetch(`${API_URL}/coaches/me/invite-code`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  })

  if (!res.ok) {
    throw new Error(`Failed to fetch invite code (${res.status})`)
  }
  return res.json()
}

// The players this login manages. Not to be confused with getMyPlayers below,
// which is a coach's roster.
export async function getAccountPlayers(accessToken: string): Promise<PlayerSummary[]> {
  const res = await fetch(`${API_URL}/players/me`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!res.ok) {
    throw new Error(`Failed to fetch your players (${res.status})`)
  }
  return res.json()
}

export async function addPlayer(accessToken: string, request: CreatePlayerRequest): Promise<PlayerSummary> {
  const res = await fetch(`${API_URL}/players/me`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(request),
  })

  if (!res.ok) {
    throw new Error(`Failed to add player (${res.status})`)
  }
  return res.json()
}

export async function updatePlayer(
  accessToken: string,
  playerId: string,
  request: UpdatePlayerRequest,
): Promise<PlayerSummary> {
  const res = await fetch(`${API_URL}/players/me/${playerId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(request),
  })

  if (!res.ok) {
    throw new Error(`Failed to update player (${res.status})`)
  }
  return res.json()
}

// 409 when the player can't be removed: it's the account's last player, or
// it already has evaluations or drills.
export async function deletePlayer(accessToken: string, playerId: string): Promise<void> {
  const res = await fetch(`${API_URL}/players/me/${playerId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (res.status === 409) {
    throw new Error('This player already has evaluations or drills, so they can’t be deleted.')
  }
  if (!res.ok) {
    throw new Error(`Failed to delete player (${res.status})`)
  }
}

export async function joinCoachByCode(accessToken: string, playerId: string, code: string): Promise<void> {
  const res = await fetch(`${API_URL}/players/me/${playerId}/coach`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ code }),
  })

  if (!res.ok) {
    throw new Error(`Failed to join coach (${res.status})`)
  }
}

export async function leaveCoach(accessToken: string, playerId: string): Promise<void> {
  const res = await fetch(`${API_URL}/players/me/${playerId}/coach`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) throw new Error(`Failed to leave coach (${res.status})`)
}


export async function updateProfile(accessToken: string, name: string): Promise<MeResponse> {
  const res = await fetch(`${API_URL}/users/me`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ name }),
  })

  if (!res.ok) {
    throw new Error(`Failed to update profile (${res.status})`)
  }
  return res.json()
}

export async function getMyPlayers(accessToken: string): Promise<Player[]> {
  const res = await fetch(`${API_URL}/coaches/me/players`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!res.ok) {
    throw new Error(`Failed to fetch players (${res.status})`)
  }
  return res.json()
}

export async function sendEvaluation(accessToken: string, evaluation: Record<string, unknown>): Promise<CreateEvaluationResponse> {
  const res = await fetch(`${API_URL}/coaches/me/evaluations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(evaluation),
  })

  if (!res.ok) {
    throw new Error(`Failed to send evaluation (${res.status})`)
  }
  return res.json()
}

export async function getAttributes(accessToken: string): Promise<AttributeResponse[]> {
  const res = await fetch(`${API_URL}/attributes`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!res.ok) {
    throw new Error(`Failed to fetch attributes (${res.status})`)
  }
  return res.json()
} 

export async function getEvaluation(accessToken: string, evaluationId: string): Promise<EvaluationDetailResponse> {
  const res = await fetch(`${API_URL}/coaches/me/evaluations/${evaluationId}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!res.ok) {
    throw new Error(`Failed to fetch evaluation (${res.status})`)
  }
  return res.json()
}

// The player's most recent evaluation, or null if they don't have one yet
// (the backend answers 204 No Content).
export async function getMyLatestEvaluation(
  accessToken: string,
  playerId: string,
): Promise<EvaluationDetailResponse | null> {
  const res = await fetch(`${API_URL}/players/me/${playerId}/evaluations/latest`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (res.status === 204) return null
  if (!res.ok) {
    throw new Error(`Failed to fetch your evaluation (${res.status})`)
  }
  return res.json()
}

export async function deleteEvaluation(accessToken: string, evaluationId: string): Promise<void> {
  const res = await fetch(`${API_URL}/coaches/me/evaluations/${evaluationId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) throw new Error(`Failed to delete evaluation (${res.status})`)
}
export interface EvaluationSummary {
  id: number
  evaluationDate: string
  evaluationType: string
  overallRating: number | null
}

export async function getPlayerEvaluations(accessToken: string, playerId: string): Promise<EvaluationSummary[]> {
  const res = await fetch(`${API_URL}/coaches/me/players/${playerId}/evaluations`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!res.ok) {
    throw new Error(`Failed to fetch evaluations (${res.status})`)
  }
  return res.json()
}

export interface AssignDrillRequest {
  drillId: number
  playerId: string
  dueDate: string | null
  coachNote: string | null
}

export interface AssignDrillResponse {
  id: number
}

export async function assignDrill(accessToken: string, request: AssignDrillRequest): Promise<AssignDrillResponse> {
  const res = await fetch(`${API_URL}/coaches/me/drill-assignments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(request),
  })

  if (!res.ok) {
    throw new Error(`Failed to assign drill (${res.status})`)
  }
  return res.json()
}

export async function getDrills(accessToken: string): Promise<DrillResponse[]> {
  const res = await fetch(`${API_URL}/coaches/me/drills`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!res.ok) {
    throw new Error(`Failed to fetch drills (${res.status})`)
  }
  return res.json()
}

export async function getAssignedDrills(accessToken: string, playerId: string): Promise<AssignedDrillResponse[]> {
  const res = await fetch(`${API_URL}/players/me/${playerId}/drill-assignments`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!res.ok) {
    throw new Error(`Failed to fetch assigned drills (${res.status})`)
  }
  return res.json()
}

export async function submitDrill(
  accessToken: string,
  playerId: string,
  assignmentId: number,
  request: SubmitDrillRequest,
): Promise<void> {
  const res = await fetch(`${API_URL}/players/me/${playerId}/drill-assignments/${assignmentId}/submit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(request),
  })
  if (!res.ok) {
    throw new Error(`Failed to submit drill (${res.status})`)
  }
}

// The coach's assignments in one review state: 'submitted' is the queue
// waiting on them, 'reviewed' is their history of past feedback.
export type CoachReviewStatus = 'submitted' | 'reviewed'

export async function getCoachDrillAssignments(
  accessToken: string,
  status: CoachReviewStatus,
): Promise<AssignedDrillResponse[]> {
  const res = await fetch(`${API_URL}/coaches/me/drill-assignments?status=${status}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) {
    throw new Error(`Failed to fetch assigned drills (${res.status})`)
  }
  return res.json()
}

export async function reviewDrill(accessToken: string, assignmentId: number, request: ReviewDrillRequest): Promise<void> {
  const res = await fetch(`${API_URL}/coaches/me/drill-assignments/${assignmentId}/review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(request),
  })
  if (!res.ok) {
    throw new Error(`Failed to save review (${res.status})`)
  }
}

export async function createDrill(accessToken: string, request: DrillRequest): Promise<DrillResponse> {
  const res = await fetch(`${API_URL}/coaches/me/drills`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(request),
  })
  if (!res.ok) {
    throw new Error(`Failed to create drill (${res.status})`)
  }
  return res.json()
}

export async function updateDrill(accessToken: string, drillId: number, request: DrillRequest): Promise<void> {
  const res = await fetch(`${API_URL}/coaches/me/drills/${drillId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(request),
  })
  if (!res.ok) {
    throw new Error(`Failed to update drill (${res.status})`)
  }
  
}

export async function deleteDrill(accessToken: string, drillId: number): Promise<void> {
  const res = await fetch(`${API_URL}/coaches/me/drills/${drillId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) {
    throw new Error(`Failed to delete drill (${res.status})`)
  }
}
