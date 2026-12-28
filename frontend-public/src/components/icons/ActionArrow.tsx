import { ArrowRightIcon } from '@/components/icons/index.tsx'

type ArrowDirection = 'right' | 'left' | 'down' | 'up'

type ActionArrowProps = {
  direction?: ArrowDirection
  className?: string
}

const directionStyles: Record<
  ArrowDirection,
  { rotation: string; movement: string }
> = {
  right: {
    rotation: '',
    movement: 'group-hover:translate-x-1 group-focus-visible:translate-x-1',
  },
  left: {
    rotation: 'rotate-180',
    movement: 'group-hover:-translate-x-1 group-focus-visible:-translate-x-1',
  },
  down: {
    rotation: 'rotate-90',
    movement: 'group-hover:translate-y-1 group-focus-visible:translate-y-1',
  },
  up: {
    rotation: '-rotate-90',
    movement: 'group-hover:-translate-y-1 group-focus-visible:-translate-y-1',
  },
}

export default function ActionArrow({
  direction = 'right',
  className = '',
}: ActionArrowProps) {
  const styles = directionStyles[direction]

  return (
    <ArrowRightIcon
      strokeWidth={1.7}
      className={`size-4 shrink-0 transition-transform duration-200 ${styles.rotation} ${styles.movement} motion-reduce:transition-none ${className}`}
    />
  )
}
