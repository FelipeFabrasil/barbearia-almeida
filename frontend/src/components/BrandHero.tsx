type BrandHeroProps = {
  compact?: boolean
}

export function BrandHero({ compact = false }: BrandHeroProps) {
  const size = compact ? 148 : 196

  return (
    <div className={`brand-hero ${compact ? 'compact' : ''}`}>
      <div className="brand-hero-media" aria-hidden />
      <div className="brand-hero-veil" aria-hidden />
      <img
        className="brand-logo"
        src="/logo-almeida.webp"
        alt="Barbearia Almeida"
        width={size}
        height={size}
        decoding="async"
      />
    </div>
  )
}
