import type { Pool } from 'pg'

// Keep only aggregate usage counts in Postgres. No prompts, cookies or credentials.
function prepareQuota(pool: Pick<Pool, 'query'>, limit: number) {
  // Share initialization across concurrent first requests. A failed connection
  // can recover on a later request. Never retry an ambiguous billable increment.
  let schema: Promise<void> | undefined
  return async () => {
    if (limit <= 0) return false
    schema ??= pool.query(
      'CREATE TABLE IF NOT EXISTS parakh_usage (day date PRIMARY KEY, calls integer NOT NULL)',
    ).then(() => {}).catch((error: unknown) => {
      schema = undefined
      throw error
    })
    await schema
    const result = await pool.query(
      `INSERT INTO parakh_usage (day, calls) VALUES ((now() AT TIME ZONE 'UTC')::date, 1)
       ON CONFLICT (day) DO UPDATE SET calls = parakh_usage.calls + 1
       WHERE parakh_usage.calls < $1 RETURNING calls`,
      [limit],
    )
    return result.rows.length === 1
  }
}

export type PrepareQuota = typeof prepareQuota
module.exports = { prepareQuota }
