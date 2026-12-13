import { useRef, useState, type ReactNode } from 'react'
import logo from '../assets/logo-gonzalez-navarro.svg'
import { UserMenu } from '../features/usuarios/UserMenu.tsx'
import { useCurrentUser } from '../features/usuarios/CurrentUserContext.tsx'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  ArchiveIcon,
  CloseIcon,
  FileIcon,
  FolderIcon,
  HomeIcon,
  MenuIcon,
  PanelLeftIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
} from '../shared/ui/icons.tsx'
import { usePermissions } from '../features/usuarios/permissions.ts'
import { Link } from 'react-router'
import { canOpenView, NAV_ITEMS, VIEW_PATHS, type ViewId } from './navigation.ts'

const COLLAPSED_KEY = 'archivo-algn.sidebar.collapsed'

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === '1'
  } catch {
    return false
  }
}

const NAV_ICONS: Record<ViewId, ReactNode> = {
  inicio: <HomeIcon />,
  expedientes: <FolderIcon />,
  documentos: <FileIcon />,
  usuarios: <UsersIcon />,
  registros: <ArchiveIcon />,
  perfil: <UserIcon />,
  ajustes: <SettingsIcon />,
}

interface AppShellProps {
  current: ViewId
  children: ReactNode
}

export function AppShell({ current, children }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const mainRef = useRef<HTMLElement>(null)
  const { state: userState } = useCurrentUser()
  const { rol } = usePermissions()
  const navItems = NAV_ITEMS.filter((item) => canOpenView(rol, item.id))

  /** The Link does the navigation; this closes the mobile menu and moves focus to the content. */
  function handleNavigate() {
    setMenuOpen(false)
    mainRef.current?.focus()
  }

  function toggleCollapsed() {
    setCollapsed((prev) => {
      try {
        localStorage.setItem(COLLAPSED_KEY, prev ? '0' : '1')
      } catch {
        /* Persistence is optional. */
      }
      return !prev
    })
  }

  return (
    <div
      style={{ '--sidebar-w': collapsed ? '4.75rem' : 'var(--spacing-sidebar)' } as React.CSSProperties}
      className="min-h-dvh md:grid md:grid-cols-[var(--sidebar-w)_1fr] md:grid-rows-[auto_1fr] md:transition-[grid-template-columns] md:duration-200 md:ease-out"
    >
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-primary focus:px-4 focus:py-3 focus:font-semibold focus:text-primary-foreground"
      >
        Saltar al contenido principal
      </a>

      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-border bg-background px-4 py-2 text-foreground md:col-span-2">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            className="hidden md:inline-flex"
            aria-controls="navegacion-principal"
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
            onClick={toggleCollapsed}
          >
            <PanelLeftIcon data-icon="inline-start" className="size-5" />
            Menú
          </Button>
        </div>
        <div className="flex items-center justify-center">
          <img
            src={logo}
            alt="González Navarro Abogados Consultores"
            className="h-12 w-auto sm:h-14 md:h-16"
          />
        </div>
        <div className="flex items-center justify-end gap-1">
          {userState.status === 'ready' && <UserMenu user={userState.user} />}
          <button
            type="button"
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-3 font-semibold transition-[background-color,transform] duration-150 hover:bg-accent active:scale-[0.97]  md:hidden"
            aria-expanded={menuOpen}
            aria-controls="navegacion-principal"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
            <span>{menuOpen ? 'Cerrar menú' : 'Menú'}</span>
          </button>
        </div>
      </header>

      <nav
        id="navegacion-principal"
        aria-label="Principal"
        className={`overflow-hidden border-b border-border bg-sidebar p-3 md:border-r md:border-b-0 md:p-4 ${menuOpen ? 'menu-enter block' : 'hidden'} md:block`}
      >
        <TooltipProvider delay={300}>
          <ul className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = item.id === current
              return (
                <li key={item.id}>
                  <Tooltip disabled={!collapsed}>
                    <TooltipTrigger
                      render={
                        <Link
                          to={VIEW_PATHS[item.id]}
                          aria-current={active ? 'page' : undefined}
                          onClick={handleNavigate}
                          className={`flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-left font-semibold whitespace-nowrap transition-[background-color,color,transform] duration-150 active:scale-[0.98] ${
                            collapsed ? 'md:justify-center md:px-0' : ''
                          } ${
                            active
                              ? 'bg-accent text-accent-foreground'
                              : 'text-sidebar-foreground hover:bg-accent/60'
                          }`}
                        />
                      }
                    >
                      {NAV_ICONS[item.id]}
                      <span className={collapsed ? 'md:sr-only' : ''}>{item.label}</span>
                    </TooltipTrigger>
                    <TooltipContent side="right">{item.label}</TooltipContent>
                  </Tooltip>
                </li>
              )
            })}
          </ul>
        </TooltipProvider>
      </nav>

      <main
        id="contenido"
        ref={mainRef}
        tabIndex={-1}
        className="min-w-0 p-4 outline-none md:p-8"
      >
        {children}
      </main>
    </div>
  )
}
