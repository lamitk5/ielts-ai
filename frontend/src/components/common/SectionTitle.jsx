function SectionTitle({ eyebrow, title, description, align = 'left', titleId, as: Heading = 'h2' }) {
  const alignmentClass = align === 'center' ? 'section-title-center' : ''

  return (
    <div className={`section-title ${alignmentClass}`.trim()}>
      {eyebrow ? <p className="eyebrow section-title-eyebrow">{eyebrow}</p> : null}
      <Heading id={titleId} className="font-display">{title}</Heading>
      {description ? <p className="section-title-description">{description}</p> : null}
    </div>
  )
}

export default SectionTitle
