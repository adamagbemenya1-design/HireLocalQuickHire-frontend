import { Link } from 'react-router-dom'

/* The lockup, in one place so every header carries the same brand:
   "HireLocal" in ink, "QuickHire" in orange, set in the same display face at
   the same size. The size lives on the wrapper so both words scale together.

   Rendered as a link by default; pass `to={null}` where the surrounding
   header already handles navigation. */

const SIZES = {
  sm: 'text-[15px]',
  md: 'text-[17px]',
  lg: 'text-[19px]'
}

export default function Brand({ size = 'md', to = '/', className = '' }) {
  const classes = `brand-lockup ${SIZES[size] || SIZES.md} ${className}`.trim()

  const content = (
    <>
      <span className="font-display font-semibold leading-none tracking-tight text-ink">HireLocal</span>
      {/* the product name: same face, same weight, same size — only the colour
          says which half of the brand it is */}
      <span className="brand-quick font-display font-semibold leading-none tracking-tight">QuickHire</span>
    </>
  )

  if (!to) return <span className={classes}>{content}</span>

  return (
    <Link to={to} className={classes} aria-label="HireLocal QuickHire — home">
      {content}
    </Link>
  )
}
