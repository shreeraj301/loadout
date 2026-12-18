import type { ReactNode } from 'react'
export const metadata = {title: 'Loadout',description:'Skills worth equipping.'}
export default function Root({children}:{children:ReactNode}) {
 return <html lang="en"><head><link rel="stylesheet" href="/loadout.css"/></head><body>{children}</body></html>
}
