import { Link } from 'react-router-dom'

/* The wordmark, in one place so every header carries the same brand:
   "QuickHire", with the first word in ink and the second in green.
   No icon, no dot, no divider.

   Rendered as a link by default; pass `to={null}` where the surrounding
   header already handles navigation. */

const SIZES = {
  sm: 'text-[15px]',
  md: 'text-[15px] min-[360px]:text-[19px]',
  lg: 'text-[19px]'
}

export default function Brand({ size = 'md', to = '/', className = '', tone = 'dark' }) {
  const classes = `brand-lockup ${SIZES[size] || SIZES.md} ${className}`.trim()

  const content = (
    <span className="font-brand text-[1.08em] font-bold leading-none tracking-[-0.045em]">
      <span className={tone === 'light' ? 'text-white' : 'text-ink'}>Quick</span>
      <span className={tone === 'light' ? 'text-accent' : 'text-[#4d7c0f]'}>Hire</span>
    </span>
  )

  if (!to) return <span className={classes}>{content}</span>

  return (
    <Link to={to} className={classes} aria-label="QuickHire — home">
      {content}
    </Link>
  )
}
