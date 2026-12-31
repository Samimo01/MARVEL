type SkeletonProps = {
  className: string
  tone?: 'default' | 'inverse'
}

export default function Skeleton({
  className,
  tone = 'default',
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse motion-reduce:animate-none ${
        tone === 'inverse' ? 'bg-white/10' : 'bg-foreground/10'
      } ${className}`}
    />
  )
}
