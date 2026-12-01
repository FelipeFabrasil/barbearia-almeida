type BrandHeroProps = {
  compact?: boolean
}

export function BrandHero({ compact = false }: BrandHeroProps) {
  return (
    <div className={`brand-hero ${compact ? 'compact' : ''}`}>
      <div className="brand-hero-media" aria-hidden />
      <div className="brand-hero-veil" aria-hidden />
      <img
        className="brand-logo"
        src="/logo-almeida.svg"
        alt="Barbearia Almeida"
        width={compact ? 148 : 196}
        height={compact ? 148 : 196}
      />
    </div>
  )
}
