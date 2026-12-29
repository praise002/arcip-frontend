import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCooldown } from '@/features/auth/useCooldown'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useCooldown', () => {
  it('starts idle', () => {
    const { result } = renderHook(() => useCooldown())
    expect(result.current.remaining).toBe(0)
  })

  it('counts down in whole seconds and then stops', () => {
    const { result } = renderHook(() => useCooldown())

    act(() => result.current.start(3))
    expect(result.current.remaining).toBe(3)

    act(() => vi.advanceTimersByTime(1000))
    expect(result.current.remaining).toBe(2)

    act(() => vi.advanceTimersByTime(2000))
    expect(result.current.remaining).toBe(0)
  })

  it('can begin partway through, from a time something was sent', () => {
    const sentAt = Date.now() - 100_000
    const { result } = renderHook(() => useCooldown({ since: sentAt, seconds: 120 }))
    expect(result.current.remaining).toBe(20)
  })

  it('a new start replaces the old one', () => {
    const { result } = renderHook(() => useCooldown())
    act(() => result.current.start(30))
    act(() => result.current.start(5))
    expect(result.current.remaining).toBe(5)
  })
})
