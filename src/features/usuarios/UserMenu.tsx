import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { VIEW_PATHS } from '../../app/navigation.ts'
import { formatDate } from '../../shared/format.ts'
import { LockIcon, SettingsIcon, UserIcon } from '../../shared/ui/icons.tsx'
import { CambiarContrasenaDialog } from './CambiarContrasenaDialog.tsx'
import { useCurrentUser } from './CurrentUserContext.tsx'
import { initials } from './initials.ts'
import { rolLabel, type UsuarioResponse } from './model.ts'
import { SoporteDialog } from './SoporteDialog.tsx'

type Open = 'soporte' | 'contrasena' | null

/** Account menu in the header: who is signed in, profile, password, support and sign out. */
export function UserMenu({ user }: { user: UsuarioResponse }) {
  const navigate = useNavigate()
  const { signOut } = useCurrentUser()
  const [dialog, setDialog] = useState<Open>(null)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Mi cuenta: ${user.nombre}`}
          className="inline-flex size-10 pointer-coarse:size-11 items-center justify-center rounded-full transition-[background-color,transform] duration-150 hover:bg-accent active:scale-[0.97] focus-visible:outline-[3px]"
        >
          <Avatar>
            <AvatarFallback aria-hidden="true">{initials(user.nombre)}</AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto min-w-64">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="flex flex-col gap-0.5 py-2 whitespace-normal">
              <span className="text-base font-semibold text-foreground">{user.nombre}</span>
              <span className="text-sm break-all">{user.email}</span>
              <span className="text-sm">
                {rolLabel(user.rol)} · Desde {formatDate(user.createdAt)}
              </span>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => void navigate(VIEW_PATHS.perfil)}>
              <UserIcon width={18} height={18} />
              Mi perfil
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setDialog('contrasena')}>
              <LockIcon width={18} height={18} />
              Cambiar contraseña
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setDialog('soporte')}>
              <SettingsIcon width={18} height={18} />
              Ayuda y soporte
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => void signOut()}>Cerrar sesión</DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {dialog === 'soporte' && <SoporteDialog onClose={() => setDialog(null)} />}
      {dialog === 'contrasena' && <CambiarContrasenaDialog email={user.email} onClose={() => setDialog(null)} />}
    </>
  )
}
