
import { Search } from 'lucide-react';

export default function SearchBar({ value, onChange, placeholder = 'Search documents...' }) {
  return (
    <div className="search-bar">
      <Search size={18} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}
