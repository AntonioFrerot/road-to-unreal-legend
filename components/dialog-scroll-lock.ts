"use client"

import { useEffect } from "react"

let locks = 0
let scrollY = 0

export function useDialogScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return
    const body = document.body
    const html = document.documentElement
    if (locks === 0) {
      scrollY = window.scrollY
      const scrollbar = window.innerWidth - html.clientWidth
      body.style.position = "fixed"
      body.style.top = `-${scrollY}px`
      body.style.left = "0"
      body.style.right = "0"
      body.style.width = "100%"
      html.style.overflow = "hidden"
      if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`
    }
    locks += 1
    return () => {
      locks -= 1
      if (locks > 0) return
      body.style.position = ""
      body.style.top = ""
      body.style.left = ""
      body.style.right = ""
      body.style.width = ""
      body.style.paddingRight = ""
      html.style.overflow = ""
      window.scrollTo(0, scrollY)
    }
  }, [active])
}
