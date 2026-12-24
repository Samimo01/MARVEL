import { useState } from 'react'

type ProfileAvatarProps = {
  imageUrl: string | null
  alt: string
  initials: string
  className: string
}

const defaultAvatarUrl = '/profil.webp'

export default function ProfileAvatar({
  imageUrl,
  alt,
  initials,
  className,
}: ProfileAvatarProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null)
  const [defaultImageFailed, setDefaultImageFailed] = useState(false)
  const displayImageUrl =
    imageUrl && imageUrl !== failedImageUrl ? imageUrl : defaultAvatarUrl
  const showingDefaultImage = displayImageUrl === defaultAvatarUrl

  return (
    <span className={className}>
      {showingDefaultImage && defaultImageFailed ? (
        <span aria-hidden="true">{initials}</span>
      ) : (
        <img
          src={displayImageUrl}
          alt={alt}
          className="size-full object-cover"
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
