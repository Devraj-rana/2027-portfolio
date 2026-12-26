declare global {
  interface Window { portfolioImages?:Record<string,string> }
}

// The normal deployment uses static paths. The optional standalone file carries its own images and audio.
export const portable=typeof window!=='undefined'&&!!window.portfolioImages
export const asset=(src:string)=>portable?window.portfolioImages![src]||src:src
export const destination=(href:string)=>portable&&href.startsWith('/')?'#'+href:href
export const currentPath=()=>portable?(location.hash.startsWith('#/')?location.hash.slice(1):'/'):location.pathname
