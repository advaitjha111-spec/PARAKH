const { create }: { create: import('./main.cts').Create } = require('./main.cts')
const { isAbsolute } = require('node:path')

// A single HTTPS reverse proxy must preserve Host and terminate TLS.
function hosted(env: NodeJS.ProcessEnv, request = fetch, remoteQuota?: () => Promise<boolean>) {
  if (env.RENDER === 'true' && Number(env.SARVAM_DAILY_CALLS) > 0 && !remoteQuota)
    throw Error('Render requires persistent quota storage for live tutoring')
  const publicUrl = env.PARAKH_ORIGIN || env.RENDER_EXTERNAL_URL
  const origin = new URL(publicUrl || '')
  if (
    origin.protocol !== 'https:' ||
    origin.origin !== publicUrl ||
    origin.hostname.includes('*')
  )
    throw Error('PARAKH_ORIGIN must be an exact HTTPS origin without a trailing slash')
  const dbFile = env.PARAKH_DB
  if (!dbFile || !isAbsolute(dbFile))
    throw Error('Set PARAKH_DB to an absolute persistent database path')
  const limit = Number(env.SARVAM_DAILY_CALLS || 0)
  if (!Number.isSafeInteger(limit) || limit < 0 || (limit && !env.SARVAM_API_KEY))
    throw Error('Set a nonnegative daily call limit and configure a key for live calls')
  return create({
    dbFile,
    voiceEnv:env,
    cppReview:require('./cpp-tutor.cjs').enabled(env),
    accounts: env.GOOGLE_CLIENT_ID&&env.DATABASE_URL?{clientId:env.GOOGLE_CLIENT_ID,url:env.DATABASE_URL}:undefined,
    request,
    key: limit ? env.SARVAM_API_KEY : '',
    hosting: {
      accept(req) {
        const { host, origin: source } = req.headers
        return (
          host === origin.host &&
          (source === origin.origin ||
            (req.method === 'GET' && (source === undefined ||
              (req.url === '/readyz' && source === 'https://advaitjha111-spec.github.io'))))
        )
      },
      quota(db) {
        if (remoteQuota) return remoteQuota
        db.exec(
          'CREATE TABLE IF NOT EXISTS provider_usage(day TEXT PRIMARY KEY, calls INTEGER NOT NULL)',
        )
        // Reserve before sending, including retries and model-based review calls.
        const reserve = db.prepare(`INSERT INTO provider_usage(day,calls) VALUES(date('now'),1)
        ON CONFLICT(day) DO UPDATE SET calls=calls+1 WHERE calls < ?`)
        return () => limit > 0 && reserve.run(limit).changes === 1
      },
    },
  })
}

async function start() {
  const port = Number(process.env.PORT || 4173)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT')
  const connectionString = process.env.QUOTA_DATABASE_URL
  const { Pool }: typeof import('pg') = require('pg')
  const { prepareQuota }: { prepareQuota: import('./quota.cts').PrepareQuota } = require('./quota.cts')
  const pool = connectionString
    ? new Pool({ connectionString, max: 3, connectionTimeoutMillis: 5000, query_timeout: 5000 })
    : null
  pool?.on('error', () => console.error('Quota database unavailable'))
  const reserve = pool
    ? prepareQuota(pool, Number(process.env.SARVAM_DAILY_CALLS || 0))
    : undefined
  const app = hosted(process.env, fetch, reserve)
  // Leave the reverse proxy time to retire idle connections first.
  app.keepAliveTimeout = 65000
  app.headersTimeout = 70000
  app.once('close', () => void pool?.end())
  app.listen(port, '0.0.0.0', () => console.log('Connected Lab listening on port', port, 'after', Math.round(process.uptime()*1000), 'ms'))
  process.once('SIGTERM', () => app.close())
}
if (require.main === module) {
  start().catch(() => {
    console.error('Hosted startup failed. Check the origin, quota database and provider settings.')
    process.exit(1)
  })
}
module.exports = { hosted }
