import {createContext,useContext,useEffect,useLayoutEffect} from 'react'

export const AppContext = createContext({
  path:'/', reduced:false, motion:()=>{}, navigate:(_path:string,_replace=false)=>{},
  scrollTo:(_el: string | number)=>{},
})
export const useApp = () => useContext(AppContext)
export const useMountLayout = typeof window==='undefined' ? useEffect : useLayoutEffect
