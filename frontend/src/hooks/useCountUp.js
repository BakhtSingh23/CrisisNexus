import { useState, useEffect, useRef } from 'react'

/**
 * Animates a number from 0 to a target value with an ease-out cubic curve.
 * @param {number} target - The final value to count up to
 * @param {number} duration - Animation duration in ms (default 1500)
 * @param {number} delay - Delay before starting in ms (default 0)
 */
export function useCountUp(target, duration = 1500, delay = 0) {
  const [count, setCount] = useState(0)
  const startTimeRef = useRef(null)
  const frameRef = useRef(null)
  const targetRef = useRef(target)

  useEffect(() => {
    targetRef.current = target
    startTimeRef.current = null

    const timeout = setTimeout(() => {
      const animate = (timestamp) => {
        if (!startTimeRef.current) startTimeRef.current = timestamp
        const elapsed = timestamp - startTimeRef.current
        const progress = Math.min(elapsed / duration, 1)
        // Ease-out cubic
        const eased = 1 - Math.pow(1 - progress, 3)
        setCount(Math.floor(eased * targetRef.current))

        if (progress < 1) {
          frameRef.current = requestAnimationFrame(animate)
        } else {
          setCount(targetRef.current)
        }
      }
      frameRef.current = requestAnimationFrame(animate)
    }, delay)

    return () => {
      clearTimeout(timeout)
      if (frameRef.current) cancelAnimationFrame(frameRef.current)
      startTimeRef.current = null
    }
  }, [target, duration, delay])

  return count
}
