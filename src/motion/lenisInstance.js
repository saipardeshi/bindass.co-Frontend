/* The page's smooth-scroll engine, shared so other code can scroll with it (null when off). */
let lenis = null
export const getLenis = () => lenis
export const setLenis = (l) => { lenis = l }
