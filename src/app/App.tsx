import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorBoundary } from '../shared/ui/ErrorBoundary.tsx'
import { LoginView } from '../features/auth/LoginView.tsx'
import { RestablecerContrasenaView } from '../features/auth/RestablecerContrasenaView.tsx'
import { InicioView } from '../features/inicio/InicioView.tsx'
import { CurrentUserProvider, useCurrentUser } from '../features/usuarios/CurrentUserContext.tsx'
import { usePermissions } from '../features/usuarios/permissions.ts'
import { AppShell } from './AppShell.tsx'
import {
  canOpenView,
  documentosPath,
  expedientePath,
  VIEW_PATHS,
  viewFromPath,
  type ViewId,
} from './navigation.ts'

// Views are split into their own chunks; Inicio and the login load up front.
const AjustesView = lazy(() => import('../features/ajustes/AjustesView.tsx').then((m) => ({ default: m.AjustesView })))
const ExpedienteDocumentosPage = lazy(() => import('../features/documentos/ExpedienteDocumentosPage.tsx').then((m) => ({ default: m.ExpedienteDocumentosPage })))
const DocumentosView = lazy(() => import('../features/documentos/DocumentosView.tsx').then((m) => ({ default: m.DocumentosView })))
const ExpedienteTimelinePage = lazy(() => import('../features/expedientes/ExpedienteTimelinePage.tsx').then((m) => ({ default: m.ExpedienteTimelinePage })))
const ExpedientesView = lazy(() => import('../features/expedientes/ExpedientesView.tsx').then((m) => ({ default: m.ExpedientesView })))
const LogsView = lazy(() => import('../features/logs/LogsView.tsx').then((m) => ({ default: m.LogsView })))
const PerfilView = lazy(() => import('../features/usuarios/PerfilView.tsx').then((m) => ({ default: m.PerfilView })))
const UsuariosView = lazy(() => import('../features/usuarios/UsuariosView.tsx').then((m) => ({ default: m.UsuariosView })))

function ViewFallback() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">Cargando</span>
      <Skeleton className="h-16 motion-reduce:animate-none" />
      <Skeleton className="h-40 motion-reduce:animate-none" />
    </div>
  )
}

/** Renders its view only if the role may open it. Waits for the user to load before deciding, so a reload keeps the URL. */
function Guard({ view, children }: { view: ViewId; children: ReactNode }) {
  const { state } = useCurrentUser()
  const { rol } = usePermissions()
  if (state.status === 'loading') return <ViewFallback />
  return canOpenView(rol, view) ? children : <Navigate to={VIEW_PATHS.inicio} replace />
}

function AppContent() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const previousPath = useRef(pathname)

  const toView = (view: ViewId) => void navigate(VIEW_PATHS[view])
  const openTimeline = (id: string) => void navigate(expedientePath(id))
  const openDocumentos = (id: string) => void navigate(documentosPath(id))

  // Changing pages unmounts the focused element; move focus to the main region.
  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    document.getElementById('contenido')?.focus()
  }, [pathname])

  return (
    <AppShell current={viewFromPath(pathname)}>
      {/* Keyed by path, so navigating away also clears a caught error. */}
      <ErrorBoundary key={pathname}>
        <Suspense fallback={<ViewFallback />}>
          <div className="page-enter">
            <Routes>
              <Route
                path={VIEW_PATHS.inicio}
                element={<InicioView onNavigate={toView} onOpenTimeline={openTimeline} onOpenDocumentos={openDocumentos} />}
              />
              <Route
                path={VIEW_PATHS.expedientes}
                element={
                  <Guard view="expedientes">
                    <ExpedientesView onOpenDocumentos={openDocumentos} onOpenTimeline={openTimeline} />
                  </Guard>
                }
              />
              <Route
                path={`${VIEW_PATHS.expedientes}/:expedienteId`}
                element={
                  <Guard view="expedientes">
                    <TimelineRoute onBack={() => toView('expedientes')} onOpenDocumentos={openDocumentos} />
                  </Guard>
                }
              />
              <Route
                path={VIEW_PATHS.documentos}
                element={
                  <Guard view="documentos">
                    <DocumentosView onOpenDocumentos={openDocumentos} />
                  </Guard>
                }
              />
              <Route
                path={`${VIEW_PATHS.documentos}/:expedienteId`}
                element={
                  <Guard view="documentos">
                    <DocumentosRoute onBack={() => toView('documentos')} onOpenTimeline={openTimeline} />
                  </Guard>
                }
              />
              <Route path={VIEW_PATHS.usuarios} element={<Guard view="usuarios"><UsuariosView /></Guard>} />
              <Route path={VIEW_PATHS.registros} element={<Guard view="registros"><LogsView /></Guard>} />
              <Route path={VIEW_PATHS.perfil} element={<PerfilView />} />
              <Route path={VIEW_PATHS.ajustes} element={<AjustesView />} />
              {/* The address written in the NFC tags. */}
              <Route path="/e/:expedienteId" element={<NfcRedirect />} />
              <Route path="*" element={<Navigate to={VIEW_PATHS.inicio} replace />} />
            </Routes>
          </div>
        </Suspense>
      </ErrorBoundary>
    </AppShell>
  )
}

function TimelineRoute({ onBack, onOpenDocumentos }: { onBack: () => void; onOpenDocumentos: (id: string) => void }) {
  const { expedienteId = '' } = useParams()
  return <ExpedienteTimelinePage expedienteId={expedienteId} onBack={onBack} onOpenDocumentos={onOpenDocumentos} />
}

function DocumentosRoute({ onBack, onOpenTimeline }: { onBack: () => void; onOpenTimeline: (id: string) => void }) {
  const { expedienteId = '' } = useParams()
  return <ExpedienteDocumentosPage expedienteId={expedienteId} onBack={onBack} onOpenTimeline={onOpenTimeline} />
}

/** NFC tag address: opens the expediente's timeline (the login comes first when there is no session). */
function NfcRedirect() {
  const { expedienteId = '' } = useParams()
  return <Navigate to={expedientePath(expedienteId)} replace />
}

/** Remounts the app when the signed-in user changes so no state leaks across roles. */
function KeyedApp() {
  const { state } = useCurrentUser()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const anonymous = state.status === 'anonymous'
  const wasSignedIn = useRef(false)

  // After signing out, the next person starts at Inicio instead of the previous user's page.
  // A visitor who arrives without a session (a shared link, an NFC tag) keeps the address, so
  // they land on it after signing in.
  useEffect(() => {
    if (state.status === 'ready') wasSignedIn.current = true
    if (anonymous && wasSignedIn.current) {
      wasSignedIn.current = false
      void navigate(VIEW_PATHS.inicio, { replace: true })
    }
  }, [anonymous, state.status, navigate])

  // The emailed recovery link opens a temporary session; it must not be mistaken for a sign-in.
  if (pathname === '/restablecer') return <RestablecerContrasenaView />
  if (anonymous) return <LoginView />
  return <AppContent key={state.status === 'ready' ? state.user.id : 'anon'} />
}

export function App() {
  return (
    <BrowserRouter>
      <CurrentUserProvider>
        <KeyedApp />
      </CurrentUserProvider>
    </BrowserRouter>
  )
}
