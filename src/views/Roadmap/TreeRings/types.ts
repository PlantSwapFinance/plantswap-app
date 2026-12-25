export type RecordKind = 'milestone' | 'donation' | 'burn'

/** Something that happened, on the ring of its year. */
export interface TreeRecord {
  id: string
  kind: RecordKind
  /** ISO date with the precision that is known: 'YYYY', 'YYYY-MM' or a full timestamp. */
  date: string
  /** Shown as is, so already translated. */
  text: string
  link?: { href: string; label: string }
}

/** Something still to come, on the bark. It has no date, so its place there means nothing. */
export interface TreePlan {
  id: string
  /** Shown as is, so already translated. */
  text: string
}
