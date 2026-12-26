import type { DatabaseSync } from 'node:sqlite'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Json, Input } from './contracts.cjs'
const { createHash, randomBytes, randomUUID }: typeof import('node:crypto') = require('node:crypto')
const { Pool }: typeof import('pg') = require('pg')
const { OAuth2Client }: typeof import('google-auth-library') = require('google-auth-library')
const { REVISION } = require('../web/engine')
const digest = (token: string) => createHash('sha256').update(token).digest('hex')
const nonce = () => randomBytes(32).toString('hex')
type Identity = { sub: string; name?: string; nonce?: string }
type Account = { id: string; display_name: string; cache_id: string }
type Options = {
  clientId: string
  url: string
  verify?: (token: string) => Promise<Identity | undefined>
}
function accounts(db: DatabaseSync, config: Options, secure: boolean) {
  const { clientId, url } = config
  const pool = new Pool({
    connectionString: url,
    max: 4,
    connectionTimeoutMillis: 6500,
    query_timeout: 8000,
  })
  pool.on('error', () => console.warn('Account storage unavailable'))
  const google = new OAuth2Client(clientId)
  const verify =
    config.verify ||
    (async (idToken: string) =>
      (await google.verifyIdToken({ idToken, audience: clientId })).getPayload() as Identity | undefined)
  const challenges = new Map<string, number>()
  const cookie = secure ? '__Host-parakhStudent' : 'parakhStudent'
  function token(req: IncomingMessage) {
    return req.headers.cookie
      ?.split(/; */)
      .find((x) => x.startsWith(cookie + '='))
      ?.slice(cookie.length + 1)
  }
  function set(res: ServerResponse, value: string) {
    res.appendHeader(
      'Set-Cookie',
      cookie +
        '=' +
        value +
        '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' +
        (value ? 604800 : 0) +
        (secure ? '; Secure' : ''),
    )
  }
  function challenge(owner: string) {
    const now = Date.now()
    for (const [k, t] of challenges) if (t < now) challenges.delete(k)
    if (challenges.size >= 2000) return null
    const value = nonce()
    challenges.set(digest(owner + value), now + 300000)
    return { clientId, nonce: value }
  }
  async function login(owner: string, b: Input, res: ServerResponse, json: Json) {
    if (typeof b.credential !== 'string' || b.credential.length > 6000 || typeof b.nonce !== 'string')
      return json(400, { error: 'Invalid sign-in' })
    const key = digest(owner + b.nonce),
      expiry = challenges.get(key)
    challenges.delete(key)
    if (!expiry || expiry <= Date.now()) return json(401, { error: 'Expired sign-in' })
    const identity = await verify(b.credential).catch(() => undefined)
    if (!identity?.sub || identity.nonce !== b.nonce)
      return json(401, { error: 'Google could not verify this sign-in' })
    const raw = nonce()
    await pool.query(
      `WITH person AS (
    INSERT INTO parakh.students(id,google_sub,display_name) VALUES($1,$2,$3)
    ON CONFLICT (google_sub) DO UPDATE SET display_name=excluded.display_name RETURNING id
  ) INSERT INTO parakh.sessions(digest,student,cache_id,expires) SELECT $4,id,$5,now()+interval '7 days' FROM person`,
      [
        randomUUID(),
        identity.sub,
        identity.name?.trim().slice(0, 80) || 'Student',
        digest(raw),
        randomUUID(),
      ],
    )
    set(res, raw)
    return json(200, { signedIn: true })
  }
  async function lookup(req: IncomingMessage, res: ServerResponse): Promise<Account | null> {
    const raw = token(req)
    if (!raw) return null
    const result = await pool.query<Account>(
      `SELECT a.id,a.display_name,s.cache_id FROM parakh.sessions s JOIN parakh.students a ON a.id=s.student
   WHERE digest=$1 AND expires>now()`,
      [digest(raw)],
    )
    const account = result.rows[0]
    if (!account) {
      set(res, '')
      return null
    }
    return account
  }
  async function logout(req: IncomingMessage, res: ServerResponse) {
    const raw = token(req)
    if (raw)
      await pool.query('DELETE FROM parakh.sessions WHERE digest=$1 OR expires<=now()', [digest(raw)])
    set(res, '')
  }
  async function restore(a: Account) {
    const args = [a.id, REVISION]
    const [runs, progress, vivas] = await Promise.all([
      pool.query(
        'SELECT id,created,body,failed,revealed,request FROM parakh.runs WHERE student=$1 AND revision=$2 ORDER BY created DESC LIMIT 5000',
        args,
      ),
      pool.query(
        `SELECT (body->>'task')::int AS task,max((body->>'round')::int) AS highest FROM parakh.runs WHERE student=$1 AND revision=$2 AND failed GROUP BY 1`,
        args,
      ),
      pool.query(
        `SELECT r.id AS "runId",r.body->'task' AS task,v.level,v.step,v.created_at FROM parakh.vivas v JOIN parakh.runs r ON r.id=v.run_id WHERE r.student=$1 AND r.revision=$2 ORDER BY v.created_at DESC LIMIT 10`,
        args,
      ),
    ])
    db.prepare('INSERT OR REPLACE INTO learner VALUES(?,?)').run(a.id, Date.now() + 604800000)
    const add = db.prepare(
      'INSERT INTO attempt VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET revealed=max(revealed,excluded.revealed)',
    )
    for (const r of runs.rows.slice(0, 50))
      add.run(
        r.id,
        a.id,
        Number(r.created),
        REVISION,
        r.request,
        JSON.stringify(r.body),
        +r.failed,
        +r.revealed,
      )
    for (const r of progress.rows)
      db.prepare(
        'INSERT INTO progress VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET highest=max(highest,excluded.highest)',
      ).run(a.id, r.task, REVISION, r.highest)
    return {
      name: a.display_name,
      session: a.cache_id,
      runs: runs.rows.map((r,index) => ({
        i: r.body.task, at: Number(r.created), fail: r.failed, id: r.id,
        ...(index < 50 ? { a: r.body.array, t: r.body.target, second: r.body.round === 2 } : {}),
      })),
      progress: progress.rows,
      vivas: vivas.rows,
    }
  }
  async function save(a: Account, id: string) {
    const row = db.prepare('SELECT * FROM attempt WHERE owner=? AND id=?').get(a.id, id)
    if (!row) throw Error('Missing attempt')
    await pool.query(
      `INSERT INTO parakh.runs(id,student,created,revision,request,body,failed,revealed) VALUES($1,$2,$3,$4,$5,$6,$7,$8)
    ON CONFLICT(id) DO UPDATE SET revealed=parakh.runs.revealed OR excluded.revealed`,
      [id, a.id, row.created, row.revision, row.request, row.body, !!row.failed, !!row.revealed],
    )
  }
  async function viva(a: Account, id: string, assessment: { level: string; step: number }) {
    await pool.query(
      'INSERT INTO parakh.vivas(id,run_id,level,step) SELECT $1,id,$2,$3 FROM parakh.runs WHERE id=$4 AND student=$5',
      [randomUUID(), assessment.level, assessment.step, id, a.id],
    )
  }
  return { challenge, login, lookup, logout, restore, save, viva, token, close: () => pool.end() }
}
export type AccountFactory = typeof accounts
export type AccountOptions = Options
module.exports = accounts
