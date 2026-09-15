function Logo({ className = '', variant = 'default' }) {
  return (
    <img
      src="/logo.png"
      alt="FLC Logistika"
      className={`brand-logo brand-logo--${variant} ${className}`.trim()}
    />
  )
}

export default Logo
