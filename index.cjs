'use strict'
// az-lang-detect — tiny rule-based language guesser for SHORT chat messages.
// Focus: Azerbaijani (also typed on a Latin keyboard without ə/ğ/ı), Turkish vs Azerbaijani,
// plus ru, uk, kk, uz, ka, en, pt, es, fr, de, it. No dependencies. MIT © 2026 UltraTechAI OÜ.

const LANGS = ['az', 'tr', 'ru', 'uk', 'kk', 'uz', 'ka', 'en', 'pt', 'es', 'fr', 'de', 'it']

// Word lists: frequent chat words that are typical for one language. Lower-case.
// Words shared by several languages (e.g. "salon", "ok", "var") are left out on purpose.
const W = {
  az: 'salam salamlar necəsən necesen necesiz necəsiz nə nədir yox yoxdur olar olmaz zəhmət zehmet zəhmet çox cox ' +
    'sağol sagol saqol sağolun sagolun saqolun təşəkkür təşəkkürlər qiymət qiymet qiyməti qiymeti qədər qeder ' +
    'mən men mənə mene məndə sizə sizin bizim harada haradasınız haradasiniz ünvan unvan ünvanınız unvaniniz ' +
    'fəaliyyət fealiyyet fəaliyyəti fealiyyeti göstərmir gostermir göstermir işləyir isleyir işləmir islemir işləyirsiniz isleyirsiniz ' +
    'açıqdır aciqdir bağlıdır baglidir axşam axsam xeyir xeyr sabahınız sabahiniz bəli beli hə yaxşı yaxsi əla ela ' +
    'gözləyirəm gozleyirem gözləyin gozleyin dırnaq dirnaq nömrə nomre nömrəniz nomreniz əlaqə elaqe xahiş xahis ' +
    'edirəm edirem edirik buyurun buyurunuz hansı hansi niyə indi hələ hele artıq artiq bilmirəm bilmirem ' +
    'istəyirəm isteyirem istəyirik isteyirik lazımdır lazimdir lazım lazim deyil deyiləm deyilem olmur alınmır alinmir ' +
    'gələrəm gelerem neçə nece neçəyə neceye manat azn şənbə senbe bazar ertəsi ertesi ' +
    'qəbul qebul yazın yazin zəng zeng edin edərsiniz edersiniz bilərsiniz bilersiniz olarmı olarmi varmı varmi ' +
    'yoxsa ancaq amma çünki cunki həm sizdə sizde bizdə bizde təbii tebii düzdür duzdur doğrudur dogrudur',
  tr: 'merhaba evet hayır hayir yok değil degil nasıl nasil nasılsınız nasilsiniz iyiyim için icin fiyat fiyatı fiyati ' +
    'kadar şimdi simdi lütfen lutfen bilgi kuaför kuafor günaydın gunaydin iyi çok ben bende sende istiyorum istiyoruz ' +
    'nerede nerde abi hocam efendim ederim ederiz ediyoruz gönderin gonderin arayın arayin hemen yarın yarin tabii ' +
    'şey sey misiniz musunuz mısınız misin musun yapabilir yapıyor yapiyor oluyor geliyor gidiyor biliyorum bilmiyorum ' +
    'teşekkürler teşekkür tesekkur tesekkurler görüşürüz gorusuruz randevunuz müsait musait değilim degilim ' +
    'ücret ucret ücreti adresiniz neden pazartesi cumartesi pazar akşam aksam',
  uz: "assalomu alaykum salom rahmat qancha narxi narx bor yo'q yoq kerak iltimos yaxshi xop qayerda manzil bugun ertaga " +
    'ishlaydi ishlamaydi mumkinmi mumkin sizga bilan uchun emas qachon nima nimaga juda katta kichik qilish qilasiz ' +
    "bo'ladi boladi bo'lmaydi bormi kelaman kelasiz yozing qo'ng'iroq raqam raqamingiz xizmat xizmatlar so'm som",
  ru: 'привет здравствуйте спасибо пожалуйста сколько стоит цена да нет хорошо можно нужно когда где адрес работаете ' +
    'записаться запись сегодня завтра вечером утром здесь это что как вы мы',
  uk: 'привіт дякую будь ласка скільки коштує ціна так ні добре можна потрібно коли де адреса працюєте сьогодні завтра що як ви ми',
  kk: 'сәлем сәлеметсіз рахмет қанша бағасы иә жоқ жақсы болады керек қашан қайда мекенжай бүгін ертең мен сіз біз',
  en: "the you your is are what how please thanks thank hello price prices can do does want need we i'm have our team will " +
    'would could message received get back soon hey morning afternoon evening sure cost much book booking available ' +
    'open today tomorrow where address appointment there this that with for',
  pt: 'olá ola obrigado obrigada mensagem equipa equipe você voce vocês não nao sim página pagina preço preços salão salao ' +
    'está estou estamos bom boa dia tarde noite tudo bem quanto custa então fazer quero gostaria podem pode ainda já ' +
    'também favor horário marcação marcar cabeleireiro unhas amanhã hoje onde interesse',
  es: 'hola gracias mensaje usted ustedes quiero quisiera cuánto cuanto cuesta precio precios equipo estoy estamos también ' +
    'pero sí señor señora buenos buenas días tardes noches vale claro favor ahora horario cita peluquería uñas mañana hoy dónde donde interesa',
  fr: 'bonjour bonsoir merci message vous votre nos notre équipe je suis nous sommes combien prix oui non très avec pour ' +
    'pourquoi salut cordialement rendez-vous horaires coiffure ongles demain aujourd où intéressé intéressée',
  de: 'hallo guten tag danke vielen nachricht ihre ihr wir sind ich bin nicht bitte preis preise wie viel kostet termin ' +
    'grüße gerne können möchte friseur nägel morgen heute wo kein keine',
  it: 'ciao buongiorno buonasera grazie messaggio vostro nostro sono siamo quanto costa prezzo prezzi perché anche però ' +
    'appuntamento parrucchiere unghie domani oggi dove interessa',
}
const CYR_LISTS = new Set(['ru', 'uk', 'kk'])
const SETS = Object.fromEntries(Object.entries(W).map(([k, v]) => [k, new Set(v.split(/\s+/))]))

// Word endings (whole word must end like this). Weight 1 each.
const SUFFIX = {
  // az: negative present -mır/-mir/-mur/-mür (göstərmir, bilmirəm), 1st person -ıram/-irəm (edirəm / edirem),
  // -yıq/-yik/-yiq (gəlirik), question -mı after verb, ASCII-typed forms included
  az: /(m[ıiuü]r|m[ıiuü]r(am|əm|em|ıq|ik|iq|uq|ük|san|sən|sen|sınız|siniz|sunuz|lar|lər|ler)|[ıiuü]r(am|əm|em)|[ıiuü]r(ıq|ik|iq|uq|ük)|y[ıi]r(əm|em|am)|(acaq|əcək|ecek)(am|əm|em|sınız|siniz)?|d[ıi]r[ıi]q|ərik|erik|lazım|lazim)$/,
  // tr: progressive -iyor/-ıyor, future -acağım/-eceğim, -abilir, -mıyor
  tr: /([ıiuü]yor(um|uz|sun|sunuz|lar)?|(acağ|eceğ|acag|eceg)[ıi](m|z)|(abil|ebil)[ıi]r|m[ıiuü]yor(um|uz)?|m[ıi]s[ıi]n[ıi]z|mus[uü]n[uü]z)$/,
  uz: /(yapti|yapman|moqda|yapsiz|ishadi|ishingiz|lashtir|ingizmi|asizmi|amizmi)$/,
}

const words = s => String(s || '').toLowerCase().replace(/[’`ʻʼ‘]/g, "'").split(/[^\p{L}'-]+/u).filter(Boolean)

/**
 * Score every language for one text. Returns [{lang, score}] sorted by score (high first), only score > 0.
 * @param {string} text
 */
function detectAll(text) {
  const s = String(text || '').replace(/https?:\/\/\S+|\S+@\S+\.\S+|[@#]\w+/g, ' ')
  const sc = Object.fromEntries(LANGS.map(l => [l, 0]))
  if (!s.trim()) return []
  // --- scripts that settle it almost alone
  if (/[\u10A0-\u10FF]/.test(s)) sc.ka += 10
  const cyr = /[а-яёәөүұқғңһіїєґўҳҹј]/i.test(s)
  if (cyr) {
    if (/[їєґ]/i.test(s)) sc.uk += 5
    if (/[ўҳ]/i.test(s)) sc.uz += 5
    if (/[ҹј]/i.test(s)) sc.az += 5
    if (/[әұқңһғүө]/i.test(s)) sc.kk += 4
    if (/і/i.test(s)) { sc.uk += 1; sc.kk += 1 }
    sc.ru += 1                                // plain Cyrillic → Russian unless a marker or word list wins
    if (/[ыэъ]/i.test(s)) sc.ru += 2           // letters Ukrainian/Kazakh do not use (Kazakh uses ы/э rarely in chat)
  }
  // --- Latin letters
  if (/[əƏ]/.test(s)) sc.az += 6
  if (/\b[og]'/i.test(s.replace(/[’`ʻʼ‘]/g, "'")) || /[a-z][og]'[a-z]/i.test(s.replace(/[’`ʻʼ‘]/g, "'"))) sc.uz += 3
  if (/[ãõ]|ção|ções/i.test(s)) sc.pt += 2
  if (/[ñ¿¡]/.test(s)) sc.es += 2
  if (/ß/.test(s)) sc.de += 2
  if (/[èàù]|\b(c'est|j'ai|qu'|d'|l')/i.test(s)) sc.fr += 1
  if (/[ğış]/.test(s)) { sc.tr += 0.5; sc.az += 0.5 }      // shared Turkic letters
  const w = words(s)
  let turkicWords = 0
  for (const x of w) {
    for (const k in SETS) if (SETS[k].has(x)) sc[k] += CYR_LISTS.has(k) ? 2 : 1   // Cyrillic lists are short: count double
    for (const k in SUFFIX) if (x.length > 3 && SUFFIX[k].test(x)) sc[k] += 1
    if (/[ğışçöü]/.test(x)) turkicWords++
    // q / x exist in Azerbaijani and Uzbek Latin, not in Turkish: a hint only together with Turkic context
    if (/[qx]/.test(x) && (/[ğışçöüə]/.test(x) || SETS.az.has(x))) sc.az += 0.5
  }
  if (turkicWords && /\b\w*[qx]\w*\b/i.test(s) && !/[ãõáéíóúâêôàèìòùñäß]/i.test(s)) sc.az += 0.5
  return Object.entries(sc).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([lang, score]) => ({ lang, score }))
}

/**
 * Best guess for one text: ISO 639-1 code or '' when unsure.
 * Returns 'tr?' only when opts.turkicHint is true and the text is clearly Turkic (ğ ı ş ç ö ü) but az/tr is a tie.
 * @param {string} text
 * @param {{only?: string[], minScore?: number, turkicHint?: boolean}} [opts]
 */
function detect(text, opts = {}) {
  let all = detectAll(text)
  if (opts.only) all = all.filter(x => opts.only.includes(x.lang))
  const min = opts.minScore ?? 1
  if (!all.length || all[0].score < min || (all[1] && all[1].score === all[0].score)) {
    const s = String(text || '')
    if (opts.turkicHint && /[ğışçöü]/.test(s) && !/[ãõáéíóúâêôàèìòùñäß]/i.test(s)) return 'tr?'
    return ''
  }
  return all[0].lang
}

/** Country calling code → most likely chat language (a weak hint, never proof). '' if unknown. */
function langOfPhone(pn) {
  const d = String(pn || '').split('@')[0].split(':')[0].replace(/\D/g, '')
  if (!d) return ''
  if (d.startsWith('994')) return 'az'
  if (d.startsWith('90')) return 'tr'
  if (d.startsWith('995')) return 'ka'
  if (d.startsWith('998')) return 'uz'
  if (d.startsWith('380')) return 'uk'
  if (/^7/.test(d) || /^(375|996|992|993|374)/.test(d)) return 'ru'      // incl. Kazakhstan (+7): Russian is common in chats
  if (/^(351|55|244|258|238)/.test(d)) return 'pt'
  if (/^(34|52|54|56|57|51|58|593|598|595|591|506|507|502|503|504|505)/.test(d)) return 'es'
  if (/^(33|32|352|212|213|216|225|221)/.test(d)) return 'fr'
  if (/^(49|43|41|423)/.test(d)) return 'de'
  if (/^(39|378)/.test(d)) return 'it'
  return 'en'
}

const norm = l => { l = String(l || '').toLowerCase().slice(0, 2); return LANGS.includes(l) ? l : '' }

/**
 * Pick the reply language for a conversation.
 * Order: last incoming message → all their messages → known lead language → our own last messages → phone code → fallback.
 * @param {{mine?: boolean, text?: string}[]} history  earlier messages; mine=true for messages we sent
 * @param {string} last  the newest incoming message
 * @param {{pn?: string, leadLang?: string, ours?: string[], fallback?: string}} [o]
 */
function pickLang(history, last, o = {}) {
  const theirs = (history || []).filter(x => !x.mine).map(x => x.text || '')
  const pl = langOfPhone(o.pn)
  const fam = l => l === 'tr?' ? (pl === 'tr' ? 'tr' : pl === 'az' || !pl ? 'az' : '') : l
  let l = fam(detect(last, { turkicHint: true })); if (l) return l
  l = fam(detect([...theirs, last].join(' \n '), { turkicHint: true })); if (l) return l
  l = norm(o.leadLang); if (l) return l
  l = fam(detect((o.ours || []).join(' \n '), { turkicHint: true })); if (l && !(l === 'az' && pl && pl !== 'az')) return l
  if (pl) return pl
  return o.fallback ?? 'en'
}

module.exports = { detect, detectAll, langOfPhone, pickLang, LANGS }
