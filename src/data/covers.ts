import type { CoverKey } from '../types'
import brandSystem from '../assets/covers/brand-system.webp'
import launchFilm from '../assets/covers/launch-film.webp'
import landingPage from '../assets/covers/landing-page.webp'

export const COVERS: Record<CoverKey, { src: string; alt: string }> = {
  'brand-system': {
    src: brandSystem,
    alt: 'Abstract still life with a coral arch, cobalt sphere and yellow half-disc on cream',
  },
  'launch-film': {
    src: launchFilm,
    alt: 'Glowing coral ring and frosted prism floating in a deep blue cinematic scene',
  },
  'landing-page': {
    src: landingPage,
    alt: 'Cobalt glass ribbon, coral orb and soft lilac spheres on a pastel gradient',
  },
}
