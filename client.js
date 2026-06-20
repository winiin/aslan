const CATEGORY_LABELS = {
  roads: 'Дороги',
  lighting: 'Освещение',
  trash: 'Мусор',
  ecology: 'Экология',
  safety: 'Безопасность',
  water_utilities: 'Коммунальные услуги',
  other: 'Прочее',
};

const PRIORITY_LABELS = {
  high: 'высокий',
  medium: 'средний',
  low: 'низкий',
};

export default function AIStream({ reports }) {
  return (
    <div className="ai-stream">
      {reports.map((r) => (
        <div key={r.id} className="ai-stream__item">
          <p className="ai-stream__text">{r.description}</p>
          <div className="ai-stream__tags">
            {r.category && (
              <span className={`tag tag--${r.category}`}>
                {CATEGORY_LABELS[r.category] || r.category}
              </span>
            )}
            {r.priority && (
              <span className={`tag tag--priority-${r.priority}`}>
                приоритет: {PRIORITY_LABELS[r.priority] || r.priority}
              </span>
            )}
            <span className="ai-stream__district">{r.district_name}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
