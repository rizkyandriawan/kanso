import type {
  BoardState,
  Card,
  ChecklistItem,
  Column,
  Comment,
  LabelDef,
  Member,
  Priority,
} from '../types'
import { dateOffset } from '../lib/date'
import { makeId } from '../lib/id'

export const MEMBERS: Record<string, Member> = {
  maya: {
    id: 'maya',
    name: 'Maya Chen',
    initials: 'MC',
    from: '#FFA077',
    to: '#FF4D6D',
    role: 'Design lead',
  },
  jonas: {
    id: 'jonas',
    name: 'Jonas Weber',
    initials: 'JW',
    from: '#79A6FF',
    to: '#3E56D6',
    role: 'Engineering',
  },
  priya: {
    id: 'priya',
    name: 'Priya Nair',
    initials: 'PN',
    from: '#43D3B6',
    to: '#0E8A78',
    role: 'Product',
  },
  leo: {
    id: 'leo',
    name: 'Leo Park',
    initials: 'LP',
    from: '#FFD46E',
    to: '#F08A2E',
    role: 'Brand & film',
  },
  sofia: {
    id: 'sofia',
    name: 'Sofia Rossi',
    initials: 'SR',
    from: '#C6A4FF',
    to: '#7D4DF0',
    role: 'Illustration',
  },
  you: {
    id: 'you',
    name: 'You',
    initials: 'YO',
    from: '#4B4640',
    to: '#1F1D1A',
    role: 'Product team',
  },
}

export const CURRENT_USER_ID = 'you'

export const MEMBER_LIST: Member[] = Object.values(MEMBERS)
export const TEAM_MEMBERS: Member[] = MEMBER_LIST.filter((member) => member.id !== CURRENT_USER_ID)

export const LABELS: Record<string, LabelDef> = {
  design: { id: 'design', name: 'Design', color: '#D9488F' },
  product: { id: 'product', name: 'Product', color: '#4F6BED' },
  engineering: { id: 'engineering', name: 'Engineering', color: '#0D9488' },
  marketing: { id: 'marketing', name: 'Marketing', color: '#F08A2E' },
  research: { id: 'research', name: 'Research', color: '#8B5CF6' },
}

export const LABEL_LIST: LabelDef[] = Object.values(LABELS)

export const PRIORITY_META: Record<Priority, { label: string; color: string }> = {
  low: { label: 'Low', color: '#6C9A8B' },
  medium: { label: 'Medium', color: '#E9A23B' },
  high: { label: 'High', color: '#E8553F' },
}

export const PRIORITIES: Priority[] = ['low', 'medium', 'high']

export const SECTION_ACCENTS: { name: string; value: string }[] = [
  { name: 'Slate', value: '#6C7BA3' },
  { name: 'Coral', value: '#FF6B3D' },
  { name: 'Amber', value: '#E9A23B' },
  { name: 'Emerald', value: '#1E9E6E' },
  { name: 'Violet', value: '#7C6CF6' },
  { name: 'Rose', value: '#D9488F' },
]

let seedSeq = 0
const nextId = (prefix: string) => `${prefix}-${++seedSeq}`

const checklist = (items: [string, boolean][]): ChecklistItem[] =>
  items.map(([text, done]) => ({ id: nextId('chk'), text, done }))

const comment = (authorId: string, text: string, hoursAgo: number): Comment => ({
  id: nextId('cmt'),
  authorId,
  text,
  createdAt: new Date(Date.now() - hoursAgo * 3_600_000).toISOString(),
})

const due = (offset: number) => dateOffset(offset)

export function createSeedBoard(): BoardState {
  seedSeq = 0
  const createdAt = new Date().toISOString()

  const cards: Record<string, Card> = {
    'customer-interviews': {
      id: 'customer-interviews',
      title: 'Customer interview synthesis',
      description:
        "Pull the sharpest quotes from last week's calls and cluster them into three clear themes.",
      labelId: 'research',
      priority: 'medium',
      dueDate: due(5),
      assigneeIds: ['priya', 'sofia'],
      checklist: checklist([
        ['Share screener', true],
        ['Run five interviews', true],
        ['Tag recurring frustrations', false],
        ['Write the insight memo', false],
      ]),
      comments: [
        comment('maya', "The onboarding quote from Call 3 is gold — don't lose it.", 20),
        comment('priya', 'Clustering into themes now, memo by Friday.', 4),
      ],
      cover: null,
      createdAt,
    },
    'pricing-faq': {
      id: 'pricing-faq',
      title: 'Pricing page FAQ',
      description: 'Answer the ten questions prospects keep asking on demo calls, in plain language.',
      labelId: 'marketing',
      priority: 'low',
      dueDate: due(9),
      assigneeIds: ['maya'],
      checklist: checklist([
        ['Draft questions', true],
        ['Write answers', false],
        ['Legal pass', false],
      ]),
      comments: [],
      cover: null,
      createdAt,
    },
    'partner-kit': {
      id: 'partner-kit',
      title: 'Partner co-marketing kit',
      description: 'A ready-to-send folder of assets for our three launch partners.',
      labelId: 'marketing',
      priority: 'medium',
      dueDate: due(12),
      assigneeIds: ['sofia', 'leo'],
      checklist: checklist([
        ['Asset checklist', true],
        ['Copy sign-off', true],
        ['One-pager', false],
        ['Social templates', false],
        ['Email blurb', false],
        ['Bundle & zip', false],
      ]),
      comments: [comment('leo', 'Can we include the vertical teaser cut too?', 8)],
      cover: null,
      createdAt,
    },
    'a11y-audit': {
      id: 'a11y-audit',
      title: 'Accessibility audit — checkout',
      description: 'Keyboard traps, contrast, and focus order across every checkout step.',
      labelId: 'engineering',
      priority: 'high',
      dueDate: due(3),
      assigneeIds: ['jonas', 'priya'],
      checklist: checklist([
        ['Keyboard pass', true],
        ['Contrast audit', false],
        ['Screen reader pass', false],
        ['Focus order fixes', false],
        ['Re-test with VoiceOver', false],
        ['Sign-off', false],
      ]),
      comments: [comment('jonas', 'Found two focus traps in the payment step.', 6)],
      cover: null,
      createdAt,
    },
    'brand-system': {
      id: 'brand-system',
      title: 'Brand system v2',
      description:
        'Fresh type scale, a warmer palette, and a sticker sheet of shapes for every launch asset.',
      labelId: 'design',
      priority: 'high',
      dueDate: due(2),
      assigneeIds: ['maya', 'sofia'],
      checklist: checklist([
        ['Moodboard', true],
        ['Color tokens', true],
        ['Type scale', true],
        ['Shape library', true],
        ['Component sheet', false],
        ['Handoff to Eng', false],
      ]),
      comments: [
        comment('sofia', 'The coral arch is my new favorite thing.', 27),
        comment('maya', 'Shape library is in Figma — go wild.', 22),
        comment('leo', 'Using the arch in the teaser end card.', 3),
      ],
      cover: 'brand-system',
      createdAt,
    },
    'launch-film': {
      id: 'launch-film',
      title: 'Launch film & teaser',
      description: 'A 30-second cut for the hero, plus vertical edits for social.',
      labelId: 'marketing',
      priority: 'high',
      dueDate: due(4),
      assigneeIds: ['leo', 'sofia'],
      checklist: checklist([
        ['Script', true],
        ['Storyboard', true],
        ['Rough cut', true],
        ['Sound design', false],
        ['Color & titles', false],
      ]),
      comments: [
        comment('leo', 'Rough cut v2 is up — pacing feels much better.', 9),
        comment('maya', 'Love the ring transition at 0:12.', 5),
      ],
      cover: 'launch-film',
      createdAt,
    },
    'onboarding-flow': {
      id: 'onboarding-flow',
      title: 'Onboarding flow polish',
      description:
        'Tighten the empty states and make the first-run checklist feel like a small win.',
      labelId: 'product',
      priority: 'medium',
      dueDate: due(6),
      assigneeIds: ['priya', 'jonas'],
      checklist: checklist([
        ['Map current steps', true],
        ['Rewrite welcome copy', true],
        ['New empty states', true],
        ['Build progress chip', false],
        ['Usability test ×2', false],
      ]),
      comments: [comment('priya', 'Progress chip should celebrate the third step.', 13)],
      cover: null,
      createdAt,
    },
    'docs-quickstart': {
      id: 'docs-quickstart',
      title: 'Docs quickstart rewrite',
      description: 'Get a new developer from sign-up to first API call in under five minutes.',
      labelId: 'engineering',
      priority: 'medium',
      dueDate: due(1),
      assigneeIds: ['jonas'],
      checklist: checklist([
        ['Outline', true],
        ['New code samples', true],
        ['Screenshots', false],
        ['Peer review', false],
      ]),
      comments: [],
      cover: null,
      createdAt,
    },
    'homepage-copy': {
      id: 'homepage-copy',
      title: 'Homepage hero copy',
      description: 'Three headline options with subcopy — pick your favorite in the comments.',
      labelId: 'marketing',
      priority: 'high',
      dueDate: due(1),
      assigneeIds: ['maya', 'priya'],
      checklist: checklist([
        ['Audit current copy', true],
        ['Three headline routes', true],
        ['Partner feedback', true],
      ]),
      comments: [
        comment('maya', 'Option B feels the most like us.', 17),
        comment('priya', 'Agree on B — warm and confident.', 15),
        comment('leo', 'B reads beautifully on the motion test too.', 2),
      ],
      cover: null,
      createdAt,
    },
    'billing-fixes': {
      id: 'billing-fixes',
      title: 'Billing edge-case fixes',
      description: 'Proration, seat changes, and failed renewals — wrapped up and ready for QA.',
      labelId: 'engineering',
      priority: 'high',
      dueDate: due(0),
      assigneeIds: ['jonas'],
      checklist: checklist([
        ['Proration bug', true],
        ['Seat-change test', true],
        ['Failed renewal retry', true],
        ['QA checklist', true],
      ]),
      comments: [
        comment('jonas', 'All four edge cases have regression tests now.', 7),
        comment('priya', 'Running through it after standup.', 1),
      ],
      cover: null,
      createdAt,
    },
    'icon-set': {
      id: 'icon-set',
      title: 'New icon set — 48 glyphs',
      description: 'A softer, rounder family that sits perfectly beside the new wordmark.',
      labelId: 'design',
      priority: 'low',
      dueDate: due(3),
      assigneeIds: ['sofia'],
      checklist: checklist([
        ['Grid & stroke rules', true],
        ['48 glyphs drawn', true],
        ['Export as SVG sprites', true],
      ]),
      comments: [],
      cover: null,
      createdAt,
    },
    'landing-page': {
      id: 'landing-page',
      title: 'Launch landing page',
      description: 'Copy, motion, and layout are locked. Shipped to production with the new hero.',
      labelId: 'design',
      priority: 'medium',
      dueDate: due(-2),
      assigneeIds: ['maya', 'leo'],
      checklist: checklist([
        ['Wireframe', true],
        ['Hero illustration', true],
        ['Responsive build', true],
        ['Motion pass', true],
        ['Go live', true],
      ]),
      comments: [
        comment('maya', 'Live! The ribbon animation is so smooth.', 30),
        comment('priya', 'Conversion tracking confirmed working.', 26),
        comment('leo', 'Shared the live link with partners.', 21),
        comment('jonas', 'Lighthouse is green across the board.', 12),
      ],
      cover: 'landing-page',
      createdAt,
    },
    'beta-emails': {
      id: 'beta-emails',
      title: 'Beta invite emails',
      description: 'A three-part welcome series for the first 500 beta members.',
      labelId: 'marketing',
      priority: 'medium',
      dueDate: due(-4),
      assigneeIds: ['sofia'],
      checklist: checklist([
        ['Sequence copy', true],
        ['Template build', true],
        ['Test sends', true],
      ]),
      comments: [],
      cover: null,
      createdAt,
    },
    'pricing-packaging': {
      id: 'pricing-packaging',
      title: 'Pricing & packaging',
      description: 'Three simple tiers, annual toggle, and a launch-day intro offer.',
      labelId: 'product',
      priority: 'high',
      dueDate: due(-5),
      assigneeIds: ['priya', 'jonas'],
      checklist: checklist([
        ['Research', true],
        ['Tier modeling', true],
        ['Page copy', true],
        ['Checkout flow', true],
      ]),
      comments: [
        comment('priya', 'Final call: keep the intro offer to annual only.', 70),
        comment('jonas', 'Stripe products are live in test mode.', 50),
      ],
      cover: null,
      createdAt,
    },
    'analytics-map': {
      id: 'analytics-map',
      title: 'Analytics event map',
      description: 'One source of truth for every launch funnel event and its owner.',
      labelId: 'engineering',
      priority: 'low',
      dueDate: due(-6),
      assigneeIds: ['jonas', 'priya'],
      checklist: checklist([
        ['Event naming', true],
        ['Funnel map', true],
        ['Dashboard', true],
      ]),
      comments: [],
      cover: null,
      createdAt,
    },
  }

  const columns: Column[] = [
    {
      id: 'backlog',
      title: 'Backlog',
      icon: 'inbox',
      accent: '#6C7BA3',
      cardIds: ['customer-interviews', 'pricing-faq', 'partner-kit', 'a11y-audit'],
    },
    {
      id: 'progress',
      title: 'In progress',
      icon: 'loader',
      accent: '#FF6B3D',
      cardIds: ['brand-system', 'onboarding-flow', 'docs-quickstart'],
    },
    {
      id: 'review',
      title: 'In review',
      icon: 'eye',
      accent: '#E9A23B',
      cardIds: ['launch-film', 'homepage-copy', 'billing-fixes', 'icon-set'],
    },
    {
      id: 'shipped',
      title: 'Shipped',
      icon: 'check',
      accent: '#1E9E6E',
      cardIds: ['landing-page', 'beta-emails', 'pricing-packaging', 'analytics-map'],
    },
  ]

  return { title: 'Product launch', columns, cards }
}

export function createBlankCard(): Card {
  return {
    id: makeId('card'),
    title: '',
    description: '',
    labelId: 'product',
    priority: 'medium',
    dueDate: null,
    assigneeIds: [],
    checklist: [],
    comments: [],
    cover: null,
    createdAt: new Date().toISOString(),
  }
}

export function createQuickCard(title: string, labelId: string): Card {
  const base = createBlankCard()
  return {
    ...base,
    title: title.trim(),
    labelId: LABELS[labelId] ? labelId : 'product',
  }
}
