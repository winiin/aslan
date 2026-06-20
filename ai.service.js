# Smart City AI Platform — Almaty

Единая цифровая платформа для жителей города: обращения с авто-классификацией через ИИ,
карта проблем, аналитика и рейтинг районов для акимата.

## Архитектура

```
smart-city/
├── backend/                  Node.js + Express + PostgreSQL API
│   ├── src/
│   │   ├── db/                 подключение к БД и миграции (schema.sql)
│   │   ├── middleware/          auth (JWT), error handler
│   │   ├── routes/              REST-эндпоинты
│   │   ├── controllers/         бизнес-логика обработчиков
│   │   ├── services/            ai.service.js — интеграция с Claude (Anthropic API)
│   │   └── server.js            точка входа
│   ├── .env.example
│   └── package.json
│
└── frontend/                 React (Vite) SPA
    ├── src/
    │   ├── api/                 client для запросов к backend
    │   ├── components/          MapView, ReportForm, DistrictRanking, AIStream
    │   ├── pages/                Dashboard, Reports, Admin
    │   └── App.jsx
    └── package.json
```

## Стек

| Слой | Технология |
|---|---|
| Frontend | React 18, Vite, React Router, Recharts, Leaflet (карта) |
| Backend | Node.js, Express, JWT-аутентификация |
| База данных | PostgreSQL (с расширением PostGIS для геоданных — опционально) |
| ИИ | Anthropic API (Claude) — классификация обращений, приоритизация, аналитика по районам |
| Хранение фото | локально через multer (в проде — S3-совместимое хранилище) |

## Как это работает: поток обращения

1. Житель отправляет обращение (текст + опционально фото + геометка) через `POST /api/reports`.
2. Backend сохраняет запись в таблицу `reports` со статусом `pending_ai`.
3. `ai.service.js` отправляет текст (и описание фото, если есть) в Claude через Anthropic API
   с системным промптом-классификатором → получает структурированный JSON:
   `{ category, priority, district_confidence, suggested_department, summary }`.
4. Backend обновляет запись, статус → `classified`, обращение появляется на карте и в очереди акимата.
5. Сотрудник акимата меняет статус (`in_progress` → `resolved`), это видно жителю в реальном времени.
6. Раз в сутки cron-джоба пересчитывает рейтинг районов (`district_scores`) на основе количества,
   давности и тяжести открытых обращений.

## Быстрый старт

### 1. База данных
```bash
createdb smart_city
psql smart_city -f backend/src/db/schema.sql
```

### 2. Backend
```bash
cd backend
cp .env.example .env   # вписать DATABASE_URL, ANTHROPIC_API_KEY, JWT_SECRET
npm install
npm run dev             # http://localhost:4000
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev              # http://localhost:5173
```

## Переменные окружения (backend/.env)

```
PORT=4000
DATABASE_URL=postgresql://user:password@localhost:5432/smart_city
ANTHROPIC_API_KEY=sk-ant-...
JWT_SECRET=change_me
CORS_ORIGIN=http://localhost:5173
```

## Roadmap для дипломной защиты

- [x] Схема БД (жители, обращения, районы, сотрудники акимата)
- [x] REST API с JWT-аутентификацией
- [x] ИИ-классификация обращений через Claude
- [x] Дашборд аналитики (категории, динамика, рейтинг районов)
- [ ] WebSocket для live-обновлений статуса (этап 2)
- [ ] Цифровой двойник / 3D-карта (этап 3, опционально)
- [ ] Геймификация (баллы жителям за активные обращения)
