import type { IncomingMessage } from 'node:http'
import type { DatabaseSync } from 'node:sqlite'

export type Json = (status: number, body: unknown) => void
export type Input = Record<string, unknown>
export type Hosting = {
  accept(request: IncomingMessage): boolean
  quota(db: DatabaseSync): () => boolean | Promise<boolean>
}
export type ServerOptions = {
  voiceStart?: import('./live-viva.cts').Start
  voiceEnv?: NodeJS.ProcessEnv
  cppReview?: boolean
  tutorialDir?: string
  accounts?: import('./accounts.cts').AccountOptions
  key?: string
  dbFile?: string
  request?: typeof fetch
  hosting?: Hosting | null
}
export type ProviderReply = {
  model?: string
  answers?: Record<string, { type: string; choice: string; confidence: number; probabilities: Record<string,number> }>
  translated_text?: string
  transcript?: string
  text?: string
  degraded?: unknown
  audios?: string[]
  choices?: { finish_reason?: string; message?: { content?: string } }[]
}
export type Tutor = {
  ask(owner: string, body: Input, json: Json, suggest?: boolean): Promise<void>
  replay(owner: string, id: string): string | null
  replyLanguage(owner: string, id: string): string
}
export type Proposal = [task: number, mode: number, seed: number]
export type Proof = {
  revision: string
  task: number
  mode: number
  seed: number
  target: number | null
  witness: unknown
  failures: number
  checked: number
  samples: unknown[]
}
export type Engine = {
  hasRepair(task:number):boolean
  REVISION: string
  tasks: string[]
  readChallenge(task: number, step?: number, message?: string): string
  challengeBrief(task: number): string
  readLesson(kind: string, task: number, round: number): string
  readReport(task: number, round: number, expected: unknown, returned: unknown, unlocked: boolean): string
  translationLanguages: Record<string,string>
  usesTarget: number[]
  inferTopic(topic: string): number
  topicOptions(topic: string): unknown[]
  verify(...args: Proposal): Proof
  judge(
    task: number,
    array: number[],
    target: number | undefined,
    round: number,
  ): {
    expected: unknown
    returned: unknown
    fail: boolean
    bug: {frames: {msg: string}[]}
    ref?: unknown
    divergence?: number
  }
}
