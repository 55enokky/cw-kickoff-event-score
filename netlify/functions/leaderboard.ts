import sql from './_shared/db.js'
import { json, badRequest, methodNotAllowed } from './_shared/response.js'

export default async (req: Request) => {
  if (req.method !== 'GET') return methodNotAllowed()

  const url = new URL(req.url)
  const eventId = url.searchParams.get('eventId')
  if (!eventId) return badRequest('eventId is required')

  const [appState] = await sql`
    select phase from app_state where event_id = ${eventId}
  `
  if (!appState) return json(null, 404)

  const phase = appState.phase as string

  const teams = await sql`
    with published_scores as (
      select
        s.team_id,
        t.name as team_name,
        t.color,
        t.sort_order,
        g.is_final,
        s.point
      from scores s
      join teams t on t.id = s.team_id
      join games g on g.id = s.game_id
      where s.event_id = ${eventId}
        and s.is_published = true
    ),
    team_totals as (
      select
        team_id,
        team_name,
        color,
        sort_order,
        coalesce(sum(point), 0) as total_score,
        count(*) filter (where is_final = false) as completed_games
      from published_scores
      group by team_id, team_name, color, sort_order
    ),
    all_teams as (
      select
        t.id as team_id,
        t.name as team_name,
        t.color,
        t.sort_order,
        coalesce(tt.total_score, 0) as total_score,
        coalesce(tt.completed_games, 0) as completed_games
      from teams t
      left join team_totals tt on tt.team_id = t.id
      where t.event_id = ${eventId}
    ),
    ranked as (
      select
        *,
        rank() over (order by total_score desc, team_name asc) as display_rank
      from all_teams
    )
    select *
    from ranked
    order by total_score desc, team_name asc
  `

  // Logs: recent published scores with game info
  const logs = await sql`
    select
      t.name as "teamName",
      g.name as "gameName",
      s.point,
      s.updated_at as "createdAt"
    from scores s
    join teams t on t.id = s.team_id
    join games g on g.id = s.game_id
    where s.event_id = ${eventId}
      and s.is_published = true
    order by s.updated_at desc
    limit 10
  `

  const teamsFormatted = teams.map((t) => ({
    teamId: t.team_id,
    teamName: t.team_name,
    color: t.color,
    score: Number(t.total_score),
    completedGames: Number(t.completed_games),
    rank: Number(t.display_rank),
  }))

  return json({ phase, teams: teamsFormatted, logs })
}
