// Revalidate public names after a reader returns or leaves a live view open.
export const publicIdentityQuery = {
  gcTime: 0,
  staleTime: 0,
  refetchOnWindowFocus: 'always',
  refetchInterval: 30_000,
} as const
