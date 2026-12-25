import { useEffect, useMemo, useState } from 'react'
import { fetchSignedUploadURL } from '../services/api'

export default function useSignedUploadUrls(paths) {
  const key = useMemo(
    () => [...new Set((paths || []).filter(Boolean))].sort().join('\u0000'),
    [paths],
  )
  const [urls, setUrls] = useState({})

  useEffect(() => {
    let active = true
    const requestedPaths = key ? key.split('\u0000') : []
    setUrls({})

    if (requestedPaths.length === 0) {
      return () => {
        active = false
      }
    }

    Promise.allSettled(
      requestedPaths.map(async (path) => [path, await fetchSignedUploadURL(path)]),
    ).then((results) => {
      if (!active) return
      const next = {}
      results.forEach((result) => {
        if (result.status === 'fulfilled') {
          const [path, url] = result.value
          next[path] = url
        }
      })
      setUrls(next)
    })

    return () => {
      active = false
    }
  }, [key])

  return urls
}
