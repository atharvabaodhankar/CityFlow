const CATEGORIES = [
  { type: 'cafe', icon: '☕', label: 'Cafes' },
  { type: 'hospital', icon: '🏥', label: 'Hospitals' },
  { type: 'gym', icon: '💪', label: 'Gyms' },
  { type: 'atm', icon: '🏧', label: 'ATMs' },
  { type: 'restaurant', icon: '🍽️', label: 'Restaurants' },
];

export default function CategoryBar({ selected, onSelect }) {
  return (
    <div className="category-bar glass">
      {CATEGORIES.map((cat) => (
        <button
          key={cat.type}
          data-type={cat.type}
          className={`category-btn${selected === cat.type ? ' active' : ''}`}
          onClick={() => onSelect(cat.type)}
        >
          <span className="category-icon">{cat.icon}</span>
          {cat.label}
        </button>
      ))}
    </div>
  );
}
