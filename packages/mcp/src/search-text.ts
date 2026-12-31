/** Words that say nothing about the component, in English and Ukrainian. */
const stopWords = new Set(`
a an the and or but if then than that this these those there it its is are was were be been being am do does did done has have had having
of in on at to for from with without by as into onto over under about after before between within up down out off so such not no nor only just also very
i you he she we they me my your his her our their them us who whom which what when where why how all any each every other another some same own
can could should would will may might must shall let lets get gets give make makes need needs want wants like use uses using used way thing things
show shows display see user users people person someone something component element ui app application screen page part
і й та або чи але а то що щоб як це цей ця ці той та те ті його її їх їм нам нас ми ви я він вона воно вони хто який яка яке які якої яким яких якому
у в на з із зі до від по за для про при під над між через без після перед коли де куди тут там не ні ж би б є був була було були бути буде
треба потрібно потрібен потрібна можна може хочу хоче щось хтось дати дай зробити показати показує показати показувати бачити користувач користувача користувачу користувачі
компонент елемент елементи інтерфейс застосунок екран сторінка сторінки сторінці свій свою своїх все всі кожен кожна кожного один одна одне одну одного
`.trim().split(/\s+/))

const ukrainianEndings = /(?:ування|ювання|ання|яння|ення|іння|ться|тися|ість|ості|істю|ами|ями|ові|еві|єві|ого|ього|ому|ьому|ими|іми|ати|яти|ити|іти|ути|ють|уть|ять|ать|ить|їть|ала|яла|ила|али|яли|или|ало|яло|ило|ав|яв|ив|ах|ях|ою|ею|єю|ів|їв|ей|ам|ям|ом|ем|єм|ий|ій|их|іх|им|ім|ую|юю|ує|ює|ає|яє|аю|яю|іть|ну|а|я|о|е|є|и|і|ї|у|ю|ь|й)$/

function stemUkrainian(word: string): string {
  // «вибір» and «вибору», «колір» and «кольору» share a stem once the vowels are equal.
  const plain = word.replace(/['’ʼ`]/g, '').replace(/ськ|цьк/g, 'ск')
  let stem = plain
  for (let i = 0; i < 2; i++) {
    const shorter = stem.replace(ukrainianEndings, '')
    if (shorter.length < 3 || shorter === stem) break
    stem = shorter
  }
  return stem.replace(/ь/g, '').replace(/і/g, 'о').replace(/є/g, 'е')
}

function stemEnglish(word: string): string {
  let stem = word.replace(/'s$/, '')
  if (stem.length > 4) {
    stem = stem.replace(/ies$/, 'y').replace(/(ss|sh|ch|x)es$/, '$1').replace(/([^su])s$/, '$1')
    const shorter = stem.replace(/(?:ing|edly|ed|er|ly|ment|ation|ion)$/, '')
    if (shorter.length >= 3 && /[aeiouy]/.test(shorter)) stem = shorter.replace(/([^aeiouls])\1$/, '$1')
  }
  return stem.length > 3 ? stem.replace(/[ey]$/, '') : stem
}

export interface SearchWord {
  text: string
  stem: string
}

/** Meaningful words of a text with their stems. Only stop words? Then they are all there is to search for. */
export function searchWords(text: string): SearchWord[] {
  const words = (text.toLowerCase().match(/[\p{L}\p{N}]+(?:['’ʼ][\p{L}]+)*/gu) ?? [])
    .map(word => ({ text: word, stem: /[\u0400-\u04ff]/.test(word) ? stemUkrainian(word) : stemEnglish(word) }))
  const meaningful = words.filter(word => !stopWords.has(word.text) && (word.text.length > 1 || /\p{N}/u.test(word.text)))
  return meaningful.length > 0 ? meaningful : words
}

/** 1 for the same stem, less for a long common beginning such as «сповіщ» in «сповіщати» and «сповіщення». */
export function stemSimilarity(a: string, b: string): number {
  if (a === b) return 1
  const shorter = Math.min(a.length, b.length)
  if (shorter < 4) return 0
  let common = 0
  while (common < shorter && a[common] === b[common]) common++
  return common >= 4 && common >= shorter - 1 && common / Math.max(a.length, b.length) >= 0.6 ? 0.7 : 0
}
