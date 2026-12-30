export type Lang = 'az' | 'tr' | 'ru' | 'uk' | 'kk' | 'uz' | 'ka' | 'en' | 'pt' | 'es' | 'fr' | 'de' | 'it'
export const LANGS: Lang[]
export interface DetectOptions { only?: Lang[]; minScore?: number; turkicHint?: boolean }
/** Best guess: ISO 639-1 code, '' when unsure, 'tr?' only with turkicHint on an az/tr tie. */
export function detect(text: string, opts?: DetectOptions): Lang | '' | 'tr?'
export function detectAll(text: string): { lang: Lang; score: number }[]
/** Country calling code -> likely chat language ('' if no digits). */
export function langOfPhone(phone: string): Lang | ''
export interface ChatMessage { mine?: boolean; text?: string }
export interface PickOptions { pn?: string; leadLang?: string; ours?: string[]; fallback?: string }
export function pickLang(history: ChatMessage[], last: string, opts?: PickOptions): string
declare const _default: { detect: typeof detect; detectAll: typeof detectAll; langOfPhone: typeof langOfPhone; pickLang: typeof pickLang; LANGS: Lang[] }
export default _default
