import { useState } from 'react'

type ProfileAvatarProps = {
  imageUrl: string | null
  alt: string
  initials: string
  className: string
  defaultImageUrl?: string
  darkModeInverted?: boolean
}

const defaultAvatarUrl = '/profil.webp'

export default function ProfileAvatar({
  imageUrl,
  alt,
  initials,
  className,
  defaultImageUrl = defaultAvatarUrl,
  darkModeInverted = false,
}: ProfileAvatarProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null)
  const [defaultImageFailed, setDefaultImageFailed] = useState(false)
  const displayImageUrl =
    imageUrl && imageUrl !== failedImageUrl ? imageUrl : defaultImageUrl
  const showingDefaultImage = displayImageUrl === defaultImageUrl

  return (
    <span className={className}>
      {showingDefaultImage && defaultImageFailed ? (
        <span aria-hidden="true">{initials}</span>
      ) : (
        <img
          src={displayImageUrl}
          alt={alt}
          className={`size-full object-cover ${darkModeInverted ? 'anonymous-avatar-image' : ''}`}
          onError={() => {
            if (showingDefaultImage) {
              setDefaultImageFailed(true)
            } else {
              setFailedImageUrl(displayImageUrl)
            }
          }}
        />
      )}
    </span>
  )
}
