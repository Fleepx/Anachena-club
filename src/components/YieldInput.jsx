export default function YieldInput({ label, value, onChange, max = 100 }) {
  return (
    <span className="yield-field">
      <input
        className="yield-input"
        type="number"
        min="1"
        max={max}
        aria-label={label}
        value={Math.round((value ?? 1) * 100)}
        onChange={(e) => {
          const v = Math.min(max, Math.max(1, Math.floor(Number(e.target.value) || 0)))
          onChange(v / 100)
        }}
      />
      <em>%</em>
    </span>
  )
}
