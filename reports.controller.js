import { useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';
import ReportForm from '../components/ReportForm';
import AIStream from '../components/AIStream';
import DistrictRanking from '../components/DistrictRanking';

export default function Dashboard() {
  const [districts, setDistricts] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    const [districtsData, reportsData] = await Promise.all([
      api.getDistricts(),
      api.getReports(),
    ]);
    setDistricts(districtsData);
    setReports(reportsData);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleReportCreated(newReport) {
    setReports((prev) => [newReport, ...prev]);
    loadData(); // обновить рейтинг районов
  }

  if (loading) return <p>Загрузка...</p>;

  return (
    <div className="dashboard">
      <header className="dashboard__header">
        <h1>Smart City AI · Алматы</h1>
      </header>

      <section className="dashboard__grid">
        <div className="dashboard__main">
          <h2>Отправить обращение</h2>
          <ReportForm districts={districts} onCreated={handleReportCreated} />

          <h2>Поток ИИ-классификации</h2>
          <AIStream reports={reports.slice(0, 8)} />
        </div>

        <aside className="dashboard__sidebar">
          <h2>Рейтинг районов</h2>
          <DistrictRanking districts={districts} />
        </aside>
      </section>
    </div>
  );
}
