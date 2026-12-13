import { initials } from './initials.ts'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

/** Profile avatar (photo when available, initials otherwise) next to the user's name. */
export function UserAvatar({
  nombre,
  imageUrl,
  size,
}: {
  nombre: string
  imageUrl?: string
  size?: 'sm' | 'default' | 'lg'
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <Avatar size={size}>
        {imageUrl && <AvatarImage src={imageUrl} alt="" />}
        <AvatarFallback aria-hidden="true">{initials(nombre)}</AvatarFallback>
      </Avatar>
      <span>{nombre}</span>
    </span>
  )
}
