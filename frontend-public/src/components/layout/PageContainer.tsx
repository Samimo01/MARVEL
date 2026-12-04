import type { ReactNode } from 'react'

type PageContainerProps = {
  children: ReactNode
  fullWidth?: boolean
}

export default function PageContainer({
  children,
  fullWidth = false,
}: PageContainerProps) {
  return (
    <main
      className={
        fullWidth
          ? 'w-full flex-1'
          : 'mx-auto w-full max-w-5xl flex-1 px-4 py-8'
      }
    >
      {children}
    </main>
  )
}
