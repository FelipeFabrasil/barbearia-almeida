import { useEffect, useState } from 'react'
import { DEMO_MODE_EVENT, isDemoModeEnabled } from '../demoData'

export function DemoBanner() {
  const [demo, setDemo] = useState(() => isDemoModeEnabled())

  useEffect(() => {
    const sync = () => setDemo(isDemoModeEnabled())
    window.addEventListener(DEMO_MODE_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(DEMO_MODE_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  if (!demo) return null

  return (
    <div className="demo-banner" role="status">
      Modo demonstração — dados de amostra (API indisponível). Explore o fluxo no celular
      sem o Spring.
    </div>
  )
}
