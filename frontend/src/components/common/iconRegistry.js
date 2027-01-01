import manifest from '../../assets/lottie/manifest.json'

const animationModules = import.meta.glob('../../assets/lottie/*.json', { eager: true })
const svgModules = import.meta.glob('../../assets/lottie/svg/*.svg', {
  eager: true,
  query: '?raw',
  import: 'default',
})

function fileName(path) {
  return String(path).split('/').pop()
}

function readModule(modules, file) {
  if (!file) return null
  const match = Object.entries(modules).find(([path]) => fileName(path) === file)
  if (!match) return null
  const value = match[1]
  return value?.default ?? value ?? null
}

export const ICON_INTERACTIONS = {
  search: 'click-toggle',
  settings: 'hover',
  bookmark: 'click-toggle',
  microphone: 'click-toggle',
  headphones: 'hover-replay',
  'check-circle': 'click-replay',
  'menu-v2': 'click-toggle',
  sun: 'hover-replay',
  moon: 'hover-replay',
  'log-in': 'click-replay',
  home: 'hover',
  'book-open': 'hover-replay',
  'bar-chart-2': 'hover-replay',
  calendar: 'hover',
  trash: 'hover',
  visibility: 'click-toggle',
  'loading-v2': 'loop',
}

export function getManifest() {
  return manifest
}

export function getIconAnimation(name) {
  try {
    const file = manifest.icons?.[name]
    const data = readModule(animationModules, file)
    if (!data || typeof data !== 'object' || !Array.isArray(data.layers)) return null
    return data
  } catch {
    return null
  }
}

export function getIconSvg(name, active = false) {
  try {
    let file = `${name}.svg`
    if (active && name === 'search') file = 'search-x.svg'
    if (active && name === 'visibility') file = 'visibility-off.svg'
    if (active && name === 'microphone') file = 'microphone-off.svg'
    return readModule(svgModules, file) || readModule(svgModules, `${name}.svg`) || null
  } catch {
    return null
  }
}

export function getSlotConfig(name) {
  return manifest.slots?.[name] ?? null
}

export function getSlotAnimation(name) {
  try {
    const slot = getSlotConfig(name)
    if (!slot?.file) return null
    const data = readModule(animationModules, slot.file)
    if (!data || typeof data !== 'object' || !Array.isArray(data.layers)) return null
    return data
  } catch {
    return null
  }
}
