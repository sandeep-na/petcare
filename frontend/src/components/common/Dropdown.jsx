import { FiChevronDown } from "react-icons/fi"

const Dropdown = ({ label, value, options, onChange, className = "" }) => {
  return (
    <div className={`relative ${className}`}>
      <label className="sr-only">{label}</label>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full appearance-none rounded-md border border-[#d9d9d9] bg-white py-2 pl-3 pr-9 text-sm text-[#444] shadow-sm outline-none transition hover:border-[#0866c2] focus:border-[#0866c2] focus:ring-2 focus:ring-[#0866c2]/15"
      >
        {options.map((option) => (
          <option key={option.value || "all"} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <FiChevronDown
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#777]"
        aria-hidden="true"
      />
    </div>
  )
}

export default Dropdown
