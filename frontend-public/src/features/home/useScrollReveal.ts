import { useEffect, useRef, useState } from 'react'

type RevealState = 'pending' | 'visible'

function getInitialRevealState(): RevealState {
  if (typeof window === 'undefined') return 'visible'

  const prefersReducedMotion =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

  return prefersReducedMotion || typeof IntersectionObserver === 'undefined'
    ? 'visible'
    : 'pending'
}

export default function useScrollReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [state, setState] = useState<RevealState>(getInitialRevealState)

  useEffect(() => {
    if (state !== 'pending') return

    const element = ref.current
    if (!element) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setState('visible')
          observer.unobserve(element)
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' },
    )

    observer.observe(element)

    return () => observer.disconnect()
  }, [state])

  const className =
    state === 'pending'
      ? 'scroll-reveal scroll-reveal--pending'
      : 'scroll-reveal scroll-reveal--visible'

  return { ref, className }
}
