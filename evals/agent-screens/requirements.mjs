const plain = name => name.replace(/-/g, '').toLowerCase()
const identifiers = text => [...new Set((text ?? '').match(/(?<![.\w$'"-])[A-Za-z_$][\w$]*/g) ?? [])]
  .filter(name => !/^(?:true|false|null|undefined|this|props|event|value|\$event)$/.test(name))

const attributes = (tag, names) => tag.props.filter(prop => names.split('|').some(name => plain(name) === plain(prop.name)))
const isFilled = prop => prop.isDynamic ? Boolean(prop.value?.trim()) : prop.value === undefined || prop.value.trim() !== ''

/** Whether the value of a prop is also read outside the tag, for example to filter the rows below a search field. */
function isUsedState(prop, tag, code) {
  const rest = code.slice(0, tag.start) + code.slice(tag.openEnd)
  return identifiers(prop.value).some(name => {
    const reads = [...rest.matchAll(new RegExp(`(?<![\\w$])${name.replace(/\$/g, '\\$')}(?![\\w$])`, 'g'))].filter(({ index }) => {
      const after = rest.slice(index + name.length)
      const isWritten = /^(?:\.value)?\s*(?::\s*[\w<>[\]| ]+)?=(?![=>])/.test(after)
      // In text such as "Try another query" and in `name="query"` the word is not an expression.
      const isExpression = /(?:[([{,=!&|?:+*/;<>]|\b(?:return|in|of|if))\s*$/.test(rest.slice(Math.max(0, index - 40), index))
      // Watching a value to reset something else does not show it.
        && !/\bwatch\(\s*$/.test(rest.slice(0, index))
      return isExpression && !isWritten && !/^(?:\s*,\s*set\w+\s*\]|\.(?:set|update)\()/.test(after)
    })
    return reads.length > 0
  })
}

function hasProp(tag, names, expected, code) {
  return attributes(tag, names).some(prop => {
    if (expected === 'bound') return prop.isDynamic || /^\s*[[{]/.test(prop.value ?? '')
    if (expected === 'state') return prop.isDynamic && isUsedState(prop, tag, code)
    if (expected === 'controlled') {
      if (/^(?:v-model|bind:|\[\()/.test(prop.rawName)) return true
      return prop.isDynamic && tag.props.some(other => other.isEvent && /change|update|select|toggle/i.test(other.name) && isFilled(other))
    }
    if (typeof expected === 'string') return prop.isLiteral ? prop.value === expected : prop.isDynamic
    return isFilled(prop)
  })
}

function hasContent(tag, code) {
  const text = code.slice(tag.openEnd, tag.contentEnd).replace(/<\/?[A-Za-z](?:=>|[^>])*>/g, ' ')
  return /[\p{L}\p{N}]/u.test(text) || tag.props.some(prop => ['label', 'title', 'description', 'children'].includes(prop.name) && isFilled(prop))
}

/** Functions and variables whose definition is still open at a position, such as `Row` around the markup it returns. */
function enclosingNames(code, position) {
  return [...code.slice(0, position).matchAll(/\b(?:function|const|let)\s+([A-Za-z_$][\w$]*)/g)].filter(({ index }) => {
    let depth = 0
    for (const bracket of code.slice(index, position).match(/[()[\]{}]/g) ?? []) depth += '([{'.includes(bracket) ? 1 : -1
    return depth > 0
  }).map(match => match[1])
}

/** Where a tag is rendered: its own place, and every place that uses the component or variable it is written in. */
function renderedAt(position, code, seen = new Set()) {
  const uses = enclosingNames(code, position).filter(name => !seen.has(name)).flatMap(name => {
    seen.add(name)
    return [...code.matchAll(new RegExp(`(?:<|\\{\\s*)${name.replace(/\$/g, '\\$')}(?![\\w$])`, 'g'))].flatMap(({ index }) => renderedAt(index, code, seen))
  })
  return [position, ...uses]
}

/** The conditions and loops of the framework that surround a position. */
function openBlocks(position, { code, tags, framework }) {
  const before = code.slice(0, position)
  const around = tags.filter(tag => tag.start <= position && position < tag.end)
  const names = around.map(tag => tag.tagName)
  const directives = around.flatMap(tag => tag.props.map(prop => prop.rawName))
  const blocks = []
  if (framework === 'svelte') {
    for (const [, kind, name] of before.matchAll(/\{([#/])(if|each|await|key|snippet)\b/g)) {
      if (kind === '#') blocks.push(name)
      else blocks.pop()
    }
  }
  if (framework === 'angular') {
    const stack = []
    for (const [text, name] of before.matchAll(/@(if|else|for|empty|switch|case|default)\b[^{}]*\{|\{\{[\s\S]*?\}\}|[{}]/g)) {
      if (text === '}') stack.pop()
      else if (!text.startsWith('{{')) stack.push(name)
    }
    blocks.push(...stack.filter(Boolean))
  }
  const isInProp = pattern => around.some(tag => tag.props.some(prop => pattern.test(prop.name) && prop.valueIndex <= position && position < prop.valueIndex + (prop.value?.length ?? 0)))
  return {
    isConditional: blocks.some(name => ['if', 'else', 'empty', 'case', 'default'].includes(name))
      || names.some(name => ['Show', 'Match'].includes(name))
      || directives.some(name => /^(?:v-if|v-else|v-else-if|v-show|\*ngIf|\[hidden\]|hidden)$/.test(name))
      || /(?:&&|\|\||\?\??|:)\s*\(?\s*(?:<>\s*)?$/.test(before)
      || /\bif\s*\([^\n]*\)\s*\{?\s*return\s*\(?\s*$/.test(before)
      || isInProp(/empty|fallback/i),
    isRepeated: blocks.some(name => ['each', 'for'].includes(name))
      || names.some(name => ['For', 'Repeat', 'Index'].includes(name))
      || directives.some(name => /^(?:v-for|\*ngFor)$/.test(name))
      || /\.map\((?:(?!<\/|\/>)[\s\S])*$/.test(before),
  }
}

/** The requirements of a task that the screen does not meet. A component without its data or behaviour does not count. */
export function unmetRequirements(requirements, screen) {
  return requirements.filter(requirement => {
    if (requirement.code) return !new RegExp(requirement.code).test(screen.code)
    const slugs = [requirement.component].flat()
    const isInside = (position, parents) => screen.tags.some(tag => parents.includes(tag.slug) && tag.openEnd <= position && position < tag.contentEnd)
    const blocks = positions => positions.map(position => openBlocks(position, screen))
    const candidates = screen.tags.filter(tag => slugs.includes(tag.slug)).map(tag => ({ tag, places: renderedAt(tag.start, screen.code) }))
    const found = candidates.filter(({ tag, places }) =>
      (!requirement.inside || places.some(position => isInside(position, [requirement.inside].flat())))
      && (!requirement.outside || !places.some(position => isInside(position, [requirement.outside])))
      && Object.entries(requirement.props ?? {}).every(([names, expected]) => hasProp(tag, names, expected, screen.code))
      && (!requirement.content || hasContent(tag, screen.code))
      && (!requirement.conditional || blocks(places).some(block => block.isConditional))
      && (!requirement.repeated || blocks(places).some(block => block.isRepeated)))
    const isRepeated = found.some(({ places }) => blocks(places).some(block => block.isRepeated))
    return found.length < (requirement.count ?? 1) && !(isRepeated && found.length > 0)
  })
}
