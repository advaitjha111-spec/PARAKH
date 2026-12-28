import type { DatabaseSync } from 'node:sqlite'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Json, Input } from './contracts.cjs'
const { createHash, randomBytes, randomUUID }: typeof import('node:crypto') = require('node:crypto')
const { Pool }: typeof import('pg') = require('pg')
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
  let google: import('google-auth-library').OAuth2Client | undefined
  const verify =
    config.verify ||
    (async (idToken: string) => {
      const { OAuth2Client }: typeof import('google-auth-library') = require('google-auth-library')
      google ??= new OAuth2Client(clientId)
      const ticket = await google.verifyIdToken({ idToken, audience: clientId })
      return ticket.getPayload() as Identity | undefined
    })
  const challenges = new Map<string, Map<string, number>>()
  let nextSweep = 0
  async function sweep() {
    if (Date.now() < nextSweep) return
    nextSweep = Date.now() + 3600000
    try { await pool.query('DELETE FROM parakh.sessions WHERE expires<=now()') }
    catch { nextSweep = 0; throw Error('Account storage unavailable') }
  }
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
    for (const [id, entries] of challenges) {
      for (const [key, expires] of entries) if (expires <= now) entries.delete(key)
      if (!entries.size) challenges.delete(id)
    }
    if (!challenges.has(owner) && challenges.size >= 2000)
      challenges.delete(challenges.keys().next().value!)
    const entries = challenges.get(owner) ?? new Map<string, number>()
    if (entries.size >= 4) entries.delete(entries.keys().next().value!)
    const value = nonce()
    entries.set(digest(value), now + 300000)
    challenges.set(owner, entries)
    return { clientId, nonce: value }
  }
  async function login(owner: string, b: Input, res: ServerResponse, json: Json) {
    if (typeof b.credential !== 'string' || b.credential.length > 6000 || typeof b.nonce !== 'string')
      return json(400, { error: 'Invalid sign-in' })
    const key = digest(b.nonce), entries = challenges.get(owner)
    const expiry = entries?.get(key)
    entries?.delete(key)
    if (!expiry || expiry <= Date.now()) return json(401, { error: 'Expired sign-in' })
    const identity = await verify(b.credential).catch(() => undefined)
    if (!identity?.sub || identity.nonce !== b.nonce)
      return json(401, { error: 'Google could not verify this sign-in' })
    await sweep()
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
  async function restore(a: Account, recentOnly=false) {
    await sweep()
    const args = [a.id, REVISION]
    const [runs, progress, vivas] = await Promise.all([
      pool.query(
        'SELECT id,created,body,failed,revealed,request FROM parakh.runs WHERE student=$1 AND revision=$2 ORDER BY created DESC LIMIT $3',
        [...args,recentOnly?5:5000],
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
    return {
      name: a.display_name,
      session: a.cache_id,
      storageKey: digest('local-progress:' + a.id),
      runs: runs.rows.map((r) => ({
        i: r.body.task, at: Number(r.created), fail: r.failed, id: r.id,
        a: r.body.array, t: r.body.target, second: r.body.round === 2,
      })),
      progress: progress.rows,
      vivas: vivas.rows,
    }
  }
  // PostgreSQL is authoritative. SQLite only mirrors rows accepted by the account store.
  function mirror(a: Account, row: import('pg').QueryResultRow) {
    const { task, target, array, round } = row.body
    db.exec('BEGIN IMMEDIATE')
    try {
      db.prepare('INSERT INTO learner VALUES(?,?) ON CONFLICT(id) DO UPDATE SET expires=excluded.expires')
        .run(a.id, Date.now() + 604800000)
      db.prepare('INSERT INTO attempt VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET revealed=max(revealed,excluded.revealed)')
        .run(row.id,a.id,Number(row.created),REVISION,row.request,JSON.stringify({task,target,array,round}),+row.failed,+row.revealed)
      db.exec('COMMIT')
    } catch (err) { db.exec('ROLLBACK'); throw err }
  }
  async function hydrate(a: Account, id: unknown) {
    if(typeof id!=='string'||! /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))return false
    const result = await pool.query(
      'SELECT * FROM parakh.runs WHERE id=$1 AND student=$2 AND revision=$3',[id,a.id,REVISION])
    if(!result.rows.length)return false
    mirror(a,result.rows[0])
    return true
  }
  async function recent(a: Account) {
    return (await pool.query('SELECT id,created,failed::int,revealed::int FROM parakh.runs WHERE student=$1 AND revision=$2 ORDER BY created DESC LIMIT 50',[a.id,REVISION])).rows
      .map(row=>({...row,created:Number(row.created)}))
  }
  async function save(a: Account, run: import('./store.cts').RunWrite) {
    const {id, requestId, body, failed, replay, round, task}=run
    if(!replay && round===2){
      const check=await pool.query(
        "SELECT 1 FROM parakh.runs WHERE student=$1 AND revision=$2 AND failed AND (body->>'task')::int=$3 AND (body->>'round')::int=1 LIMIT 1",
        [a.id,REVISION,task])
      if(!check.rowCount)return {error:'complete round one'}
    }
    const result = replay
      ? await pool.query('UPDATE parakh.runs SET revealed=true WHERE id=$1 AND student=$2 AND revision=$3 RETURNING *',[id,a.id,REVISION])
      : await pool.query(
        `INSERT INTO parakh.runs AS r(id,student,created,revision,request,body,failed)
         VALUES($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT(student,request) DO UPDATE SET request=excluded.request
         WHERE r.body=excluded.body AND r.revision=excluded.revision RETURNING *`,
        [id,a.id,Date.now(),REVISION,requestId,body,failed])
    if(!result.rowCount)return {error:'request conflict'}
    const row=result.rows[0]
    mirror(a,row)
    return {id:row.id as string}
  }
  async function viva(a: Account, id: string, assessment: { level: string; step: number }) {
    const result = await pool.query(
      'INSERT INTO parakh.vivas(id,run_id,level,step) SELECT $1,id,$2,$3 FROM parakh.runs WHERE id=$4 AND student=$5',
      [randomUUID(), assessment.level, assessment.step, id, a.id],
    )
    if(result.rowCount!==1)throw Error('Missing account run')
  }
  return { challenge, login, lookup, logout, restore, save, hydrate, recent, viva, token, close: () => pool.end() }
}
export type AccountFactory = typeof accounts
export type AccountOptions = Options
module.exports = accounts
