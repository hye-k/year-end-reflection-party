import { createContext, useContext, useEffect, useRef, type MutableRefObject } from 'react'

export type Direction = 'next' | 'prev'
// Returns true when the screen handled the key itself and the show must not navigate.
export type InterceptHandler = (direction: Direction) => boolean

export type InterceptRef = MutableRefObject<InterceptHandler | null>

export const StepInterceptContext = createContext<InterceptRef | null>(null)

// Used by ResultsApp: the ref it reads before every navigation.
export function useInterceptRef(): InterceptRef {
  return useRef<InterceptHandler | null>(null)
}

// Registers a handler for as long as the calling component is mounted.
export function useStepIntercept(handler: InterceptHandler) {
  const ref = useContext(StepInterceptContext)
  const latest = useRef(handler)
  useEffect(() => {
    latest.current = handler
  })
  useEffect(() => {
    if (!ref) return
    const own: InterceptHandler = (direction) => latest.current(direction)
    ref.current = own
    return () => {
      if (ref.current === own) ref.current = null
    }
  }, [ref])
}
