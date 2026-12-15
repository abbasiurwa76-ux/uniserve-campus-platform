export enum LostFoundType {
  LOST = 'LOST',
  FOUND = 'FOUND',
}

export enum LostFoundCategory {
  ELECTRONICS = 'ELECTRONICS',
  DOCUMENTS = 'DOCUMENTS',
  ID_CARD = 'ID_CARD',
  KEYS = 'KEYS',
  BAGS = 'BAGS',
  CLOTHING = 'CLOTHING',
  BOOKS = 'BOOKS',
  ACCESSORIES = 'ACCESSORIES',
  OTHER = 'OTHER',
}

/**
 * OPEN     -> item is listed and visible to everyone
 * CLAIMED  -> someone has claimed it (owner/finder must verify)
 * RETURNED -> verified and handed over (terminal)
 * CLOSED   -> withdrawn by reporter/security (terminal)
 */
export enum LostFoundStatus {
  OPEN = 'OPEN',
  CLAIMED = 'CLAIMED',
  RETURNED = 'RETURNED',
  CLOSED = 'CLOSED',
}
