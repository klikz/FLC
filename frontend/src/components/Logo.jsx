function Logo({ className = '' }) {
  return <img src="/logo.png" alt="FLC Logistika" className={`ui-logo ${className}`.trim()} />
}

export default Logo
