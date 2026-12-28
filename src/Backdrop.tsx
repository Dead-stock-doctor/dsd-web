/** Photos from Unsplash, free to use. The people shown are not customers, so nothing may suggest they are. */
export const PHOTO_CREDIT = 'Photos: Tim Mossholder, Richard Nyoni and Vitaly Gariev on Unsplash'

export type Photo = 'harvest' | 'farmer' | 'poultry' | 'grocer' | 'team'

/** A faint photo behind a section. It is decoration, so screen readers skip it. */
export function Backdrop({ photo }: { photo: Photo }) {
  return <img className={`backdrop ${photo}`} src={`/photos/${photo}.webp`} alt="" loading="lazy" decoding="async" />
}
