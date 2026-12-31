import type { ComponentInfo, FrameworkId, Guide } from './catalog-types.js'
import needs from './component-needs.json' with { type: 'json' }
import type { PropsManifest } from './props-types.js'
import { searchWords, stemSimilarity } from './search-text.js'
import type { SearchWord } from './search-text.js'

export interface FindComponentOptions {
  need: string
  framework?: FrameworkId
  limit?: number
}

export interface ComponentMatch {
  slug: string
  name: string
  category: string
  description: string
  frameworks: FrameworkId[]
  score: number
  reasons: string[]
  keyProps: string[]
  alternativesNote?: string
}

export interface FinderInput {
  components?: ComponentInfo[]
  propsManifest?: PropsManifest
  guides?: Guide[]
}

/** How many values the user chooses, and from how many. */
interface Choice {
  count: 'one' | 'many'
  size: 'few' | 'large'
}

/**
 * Situations in which a component is the right one, in the words of a person who does not know its name.
 * They are an addition: a component without an entry is found by its name, descriptions and props.
 */
interface ComponentNeeds {
  en: string[]
  uk: string[]
  choice?: Choice
  note?: string
}

interface Candidate {
  slug: string
  name: string
  category: string
  description: string
  frameworks: FrameworkId[]
  keyProps: string[]
  needs?: ComponentNeeds
  /** Situations and parts of the descriptions, each matched on its own. */
  phrases: string[]
  fields: { weight: number; words: SearchWord[] }[]
}

const componentNeeds = needs as Partial<Record<string, ComponentNeeds>>
const relatedCategory = 'Related components'
const placeholderDescription = / public component export\.$/

const choiceWord = /(?<!\p{L})(?:choos\p{L}*|pick\p{L}*|select\p{L}*|assign\p{L}*|обра\p{L}*|обер\p{L}*|вибр\p{L}*|вибер\p{L}*|вибір|вибор\p{L}*|признач\p{L}*)(?!\p{L})/iu
const manyWord = /(?<!\p{L})(?:many|multiple|several|multi|some|кілька|декілька|кількох|декількох|багат\p{L}+|множинн\p{L}*)(?!\p{L})/iu
const oneWord = /(?<!\p{L})(?:one|single|exactly one|один|одну|одного|одне|єдин\p{L}*)(?!\p{L})/iu
const largeWord = /(?<!\p{L})(?:hundreds?|thousands?|huge|large|long|big|searchable|сот\p{L}*|тисяч\p{L}*|велик\p{L}*|довг\p{L}*)(?!\p{L})/iu
const fewWord = /(?<!\p{L})(?:two|three|four|five|few|short|двох|трьох|чотирьох|п['’ʼ]яти|небагат\p{L}*|коротк\p{L}*)(?!\p{L})/iu

/** The choice described by a need such as "choose many from 500"; a size or a count may be missing. */
function requestedChoice(need: string): Partial<Choice> | undefined {
  if (!choiceWord.test(need)) return undefined
  const largest = Math.max(0, ...(need.match(/\d+/g) ?? []).map(Number))
  const size = largest > 20 || largeWord.test(need) ? 'large' : (largest > 1 || fewWord.test(need)) ? 'few' : undefined
  const count = manyWord.test(need) ? 'many' : oneWord.test(need) ? 'one' : undefined
  return size || count ? { ...count ? { count } : {}, ...size ? { size } : {} } : undefined
}

function collectCandidates({ components = [], propsManifest, guides = [] }: FinderInput, framework?: FrameworkId): Candidate[] {
  const inCatalog = new Map(components.map(component => [component.slug, component]))
  const inManifest = new Map(propsManifest?.components.map(component => [component.slug, component]))
  const guideTitles = new Map(guides.map(guide => [guide.slug, guide.title]))

  return [...new Set([...inManifest.keys(), ...inCatalog.keys()])].flatMap(slug => {
    const typed = inManifest.get(slug)
    const listed = inCatalog.get(slug)
    const implementations = listed?.implementations ?? typed!.frameworks
    if (framework && !implementations[framework]) return []
    const { name, category, description } = [typed, listed].find(entry => entry && !placeholderDescription.test(entry.description)) ?? typed ?? listed!
    const info = typed && (framework ? typed.frameworks[framework] : typed.frameworks.react ?? Object.values(typed.frameworks)[0])
    const ownProps = (info?.props ?? []).filter(prop => !prop.native && !/^(?:aria|class|children$|id$|ref$|mix$|disableAnimation|disable-animation)/.test(prop.name))
    const known = componentNeeds[slug]
    const descriptions = [placeholderDescription.test(description) ? '' : description, typed?.descriptionUk ?? '']
    return [{
      slug,
      name,
      category,
      description,
      frameworks: Object.keys(implementations) as FrameworkId[],
      keyProps: [...ownProps.filter(prop => prop.required), ...ownProps.filter(prop => !prop.required)].slice(0, 8).map(prop => prop.name),
      ...(known ? { needs: known } : {}),
      phrases: [...known?.en ?? [], ...known?.uk ?? [], ...descriptions.flatMap(text => text.split(/[.;:]\s/)).filter(Boolean)],
      fields: [
        { weight: 3, words: searchWords(name.replace(/([a-z])([A-Z])/g, '$1 $2')) },
        { weight: 2.5, words: searchWords([...known?.en ?? [], ...known?.uk ?? []].join('. ')) },
        { weight: 1.5, words: searchWords([...descriptions, guideTitles.get(slug) ?? ''].join(' ')) },
        { weight: 0.5, words: searchWords(ownProps.map(prop => prop.name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/-/g, ' ')).join(' ')) },
      ],
    }]
  })
}

const bestMatch = (word: SearchWord, words: SearchWord[]) =>
  words.reduce((best, other) => Math.max(best, stemSimilarity(word.stem, other.stem)), 0)

/** Find and rank umstack components by a natural-language user need (English or Ukrainian). */
export function findComponent(options: FindComponentOptions, input: FinderInput): ComponentMatch[] {
  const need = options.need.trim()
  if (!need) return []
  const limit = Math.max(1, Math.min(20, options.limit ?? 5))

  const candidates = collectCandidates(input, options.framework)
  const query = [...new Map(searchWords(need).map(word => [word.stem, word])).values()]
  const requested = requestedChoice(need)
  const normalizedNeed = ` ${need.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `

  // A word that fits many components tells them apart less than a rare one.
  const matches = candidates.map(({ fields }) => query.map(word => fields.map(field => bestMatch(word, field.words) * field.weight)))
  const rarity = query.map((_, index) => {
    const found = matches.filter(words => words[index]!.some(score => score >= 1)).length
    return Math.log(1 + candidates.length / (1 + found))
  })
  const total = rarity.reduce((sum, value) => sum + value, 0) || 1

  return candidates.map((candidate, candidateIndex): ComponentMatch => {
    const reasons: string[] = []
    const wordScores = matches[candidateIndex]!.map((fields, index) => Math.max(...fields) * rarity[index]!)
    let score = wordScores.reduce((sum, value) => sum + value, 0) / total * 20

    // Several words of one described situation say more than the same words spread over the whole entry.
    const phrases = candidate.phrases.map(text => {
      const words = searchWords(text)
      const matched = query.map((word, index) => bestMatch(word, words) * rarity[index]!)
      const hits = matched.filter(Boolean).length
      return { text, share: matched.reduce((sum, value) => sum + value, 0) / total * Math.min(1, (hits + 1) / (words.length + 1)) }
    }).sort((a, b) => b.share - a.share)
    if (phrases[0] && phrases[0].share > 0) {
      score += phrases[0].share * 40
      reasons.push(`Made for: ${phrases[0].text.replace(/\.$/, '')}.`)
    }

    const isNamed = [candidate.slug.replace(/-/g, ' '), candidate.name.toLowerCase()].some(name => normalizedNeed.includes(` ${name} `))
    if (isNamed) {
      score += normalizedNeed.trim().split(' ').length <= 3 ? 40 : 12 * candidate.slug.split('-').length
      reasons.unshift(`"${candidate.name}" is named in the request.`)
    }

    const choice = candidate.needs?.choice
    if (requested && choice) {
      const fits = (['count', 'size'] as const).filter(key => requested[key]).map(key => requested[key] === choice[key])
      score += fits.reduce((sum, fit) => sum + (fit ? 14 : -14), 0)
      if (fits.every(Boolean)) reasons.push(`For choosing ${choice.count === 'one' ? 'one value' : 'several values'} from ${choice.size === 'few' ? 'a few options' : 'a long list'}.`)
    }

    // Parts such as ModalFooter follow the component they belong to.
    if (candidate.category === relatedCategory && !candidate.needs && !isNamed) score *= 0.3

    const words = query.filter((_, index) => wordScores[index]! > 0).map(word => `"${word.text}"`)
    if (reasons.length === 0 && words.length > 0) reasons.push(`Matches ${words.join(', ')} in its name, description or props.`)
    const { slug, name, category, description, frameworks, keyProps } = candidate
    return {
      slug, name, category, description, frameworks, keyProps, reasons,
      score: Math.round(score * 10) / 10,
      ...(candidate.needs?.note ? { alternativesNote: candidate.needs.note } : {}),
    }
  })
    .filter(match => match.score > 0 && match.reasons.length > 0)
    .sort((a, b) => b.score - a.score || (a.slug < b.slug ? -1 : 1))
    .slice(0, limit)
}
