import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

export function Skeleton({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return <div className={cn('motion-safe:animate-skeleton-pulse', className)} {...props} />
}
