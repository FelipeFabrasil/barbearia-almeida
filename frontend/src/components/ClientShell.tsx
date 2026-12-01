import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { DemoBanner } from './DemoBanner'
import {
  IconCalendarPlus,
  IconFeed,
  IconHistory,
  IconProfile,
} from './Icons'

export function ClientShell({ children }: { children: ReactNode }) {
  return (
    <div className="client-shell">
      <DemoBanner />
      <main className="client-main">{children}</main>
      <nav className="bottom-nav" aria-label="Navegação principal">
        <NavLink
          to="/agendar"
          className={({ isActive }) => (isActive ? 'on' : undefined)}
        >
          <IconCalendarPlus />
          <span>Agendar</span>
        </NavLink>
        <NavLink
          to="/historico"
          className={({ isActive }) => (isActive ? 'on' : undefined)}
        >
          <IconHistory />
          <span>Histórico</span>
        </NavLink>
        <NavLink to="/feed" className={({ isActive }) => (isActive ? 'on' : undefined)}>
          <IconFeed />
          <span>Feed</span>
        </NavLink>
        <NavLink to="/perfil" className={({ isActive }) => (isActive ? 'on' : undefined)}>
          <IconProfile />
          <span>Perfil</span>
        </NavLink>
      </nav>
    </div>
  )
}
