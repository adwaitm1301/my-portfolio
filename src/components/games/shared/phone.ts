/** Phones and tablets get the same city with less in the distance, smaller pictures and a thinner crowd. */
export const PHONE = typeof window !== 'undefined' && !!window.matchMedia && (matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent))
