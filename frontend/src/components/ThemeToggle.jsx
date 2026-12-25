import { useEffect, useState } from 'react'

const STORAGE_KEY = 'flc-theme'

function currentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
}

function ThemeToggle() {
  const [theme, setTheme] = useState(currentTheme)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const next = theme === 'light' ? 'dark' : 'light'
  const change = () => {
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // saqlab bo'lmasa ham mavzu almashadi
    }
    setTheme(next)
  }

  return (
    <button
      type="button"
      className="ui-nav__theme"
      onClick={change}
      aria-label={next === 'light' ? "Yorug' mavzuga o'tish" : "Qorong'i mavzuga o'tish"}
      title={next === 'light' ? "Yorug' mavzu" : "Qorong'i mavzu"}
    >
      {theme === 'light' ? '☾' : '☀'}
    </button>
  )
}

export default ThemeToggle
