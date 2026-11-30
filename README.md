# URL Shortener API

Веб-сервіс скорочення посилань, розроблений за підходом **design-first** на базі Node.js, Express.js 5 та PostgreSQL 17 у контейнерах Docker.

## Стек технологій
- **Runtime:** Node.js 24
- **Веб-фреймворк:** Express.js 5
- **База даних:** PostgreSQL 17 (бібліотека `pg-promise`)
- **Документація API:** OpenAPI 3.1 (`openapi.yaml`), Swagger UI
- **Контейнеризація:** Docker, Docker Compose

## Передумови
Для запуску проєкту на комп'ютері мають бути встановлені:
- [Docker](https://www.docker.com/) та Docker Compose (або Docker Desktop);
- [Git](https://github.com/Kovalchuk-Svyatoslav/url-shortener.git).

## Інструкція запуску з нуля

1. **Клонуйте репозиторій та перейдіть у папку проєкту:**
   ```bash
   git clone <https://github.com/Kovalchuk-Svyatoslav/url-shortener.git>
   cd url-shortener
   ```

2. **Створіть файл змінних оточення `.env` на основі шаблону `.env.sample`:**
   ```bash
   cp .env.sample .env
   ```
   Відкрийте `.env` та переконайтеся, що вказані коректні налаштування сервера й бази даних:
   ```env
   PORT=8080
   BASE_URL=http://localhost:8080

   DB_HOST=db
   DB_PORT=5432
   DB_NAME=shortener_db
   DB_USER=postgres
   DB_PASSWORD=postgres_secret
   ```

3. **Зберіть образи та запустіть контейнери сервера й бази даних:**
   ```bash
   docker compose up --build
   ```
   *(Для запуску у фоновому режимі додайте прапорець `-d`: `docker compose up --build -d`.)*

   Під час першого запуску PostgreSQL автоматично виконає скрипт `initdb.sql` і створить таблицю `links`, а сервер на Express розпочне роботу на порту `8080`.

## Основні адреси сервісу
- **Інтерактивна документація Swagger UI:** `http://localhost:8080/docs`
- **Перевірка стану сервера та підключення до БД:** `http://localhost:8080/health`
- **API керування посиланнями:** `http://localhost:8080/api/links`
- **Перехід за коротким посиланням:** `http://localhost:8080/{code}`

## Зупинка роботи
- Зупинити контейнери зі збереженням даних у базі:
  ```bash
  docker compose down
  ```
- Зупинити контейнери та повністю очистити том бази даних:
  ```bash
  docker compose down --volumes
  ```