import { useLayoutEffect } from 'react'

/** Class on `<html>` that paints the document backdrop with the club navigation colour (see globals.css). */
export const CLUB_BACKDROP_CLASS = 'club-backdrop'

let holders = 0

/**
 * The club screens are a `h-dvh` column whose last row is the dark bottom nav. Safari iOS 26 draws its floating
 * toolbar over an area the layout box does not cover, and shows the document background there (the page `body`
 * is light grey), which reads as a grey strip under the nav. While a club screen is mounted the document
 * backdrop is dark, so that area, the rubber-band overscroll and the status-bar side continue the nav/header.
 * Screens paint their own light surface, so nothing visible inside the layout changes. Player and public pages
 * never mount this, so they keep the default backdrop.
 */
export function useClubBackdrop() {
  useLayoutEffect(() => {
    const root = document.documentElement
    holders += 1
    root.classList.add(CLUB_BACKDROP_CLASS)
    return () => {
      holders -= 1
      if (holders <= 0) { holders = 0; root.classList.remove(CLUB_BACKDROP_CLASS) }
    }
  }, [])
}
