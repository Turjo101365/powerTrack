import { useCallback, useEffect, useState } from 'react'
import { request } from './api'

/** Loads an address now and every few seconds; null loads nothing. status: loading, ready or unavailable */
export function usePolling(path, everyMs = 10000) {
  const [state, setState] = useState({ path: null, data: null, status: 'loading' })

  const reload = useCallback(() => request(path)
    .then(data => setState({ path, data, status: 'ready' }))
    .catch(() => setState(old => ({ path, data: old.path === path ? old.data : null, status: 'unavailable' }))), [path])

  useEffect(() => {
    if (!path) return
    let active = true
    const load = () => request(path)
      .then(data => active && setState({ path, data, status: 'ready' }))
      .catch(() => active && setState(old => ({ path, data: old.path === path ? old.data : null, status: 'unavailable' })))
    load()
    const timer = setInterval(load, everyMs)
    return () => { active = false; clearInterval(timer) }
  }, [path, everyMs])

  // While another address loads, the old answer must not be shown for it
  return state.path === path ? { ...state, reload } : { data: null, status: 'loading', reload }
}
