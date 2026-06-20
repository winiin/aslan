export default function DistrictRanking({ districts }) {
  const sorted = [...districts].sort((a, b) => b.open_count - a.open_count);
  const max = sorted[0]?.open_count || 1;

  return (
    <div className="district-ranking">
      {sorted.map((d, i) => (
        <div key={d.id} className="district-ranking__row">
          <span className="district-ranking__rank">{i + 1}</span>
          <span className="district-ranking__name">{d.name}</span>
          <div className="district-ranking__bar">
            <div
              className="district-ranking__bar-fill"
              style={{ width: `${(d.open_count / max) * 100}%` }}
            />
          </div>
          <span className="district-ranking__count">{d.open_count}</span>
        </div>
      ))}
    </div>
  );
}
