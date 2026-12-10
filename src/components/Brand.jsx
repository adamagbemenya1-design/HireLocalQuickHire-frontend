import { Link } from 'react-router-dom'

/* The wordmark, in one place so every header carries the same brand:
   "HireLocal QuickHire" in one font, with only a space between the words.
   No icon, no dot, no divider.

   Rendered as a link by default; pass `to={null}` where the surrounding
   header already handles navigation. */

const SIZES = {
  sm: 'text-[15px]',
  md: 'text-[14px] min-[360px]:text-[17px]',
  lg: 'text-[19px]'
}

export default function Brand({ size = 'md', to = '/', className = '' }) {
  const classes = `brand-lockup ${SIZES[size] || SIZES.md} ${className}`.trim()

  const content = (
    <span className="font-display font-semibold leading-none tracking-[-0.035em] text-ink">
      HireLocal{' '}
      <span className="rounded-[5px] bg-accent px-1.5 py-0.5 text-brand">QuickHire</span>
    </span>
  )

  if (!to) return <span className={classes}>{content}</span>

  return (
    <Link to={to} className={classes} aria-label="HireLocal QuickHire — home">
      {content}
    </Link>
  )
}
