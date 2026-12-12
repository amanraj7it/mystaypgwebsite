# MyStayPG

The repository is split into two independent applications:

- `website/frontend` is the public MyStayPG accommodation website.
- `portal/frontend` and `portal/backend` are the authenticated PG management portal and its API.

## Public website

```powershell
cd website\frontend
npm install
npm run dev
```

The website runs at `http://localhost:5174`. Its Portal links open the management portal at `http://localhost:5173/login` by default. Set `VITE_PORTAL_URL` in `website\frontend\.env` to change that URL.

## Management portal

Configure the API and website URLs in `portal\frontend\.env` using `.env.example`, then run:

```powershell
cd portal\frontend
npm install
npm run dev
```

The portal runs at `http://localhost:5173` and proxies API and upload requests to `http://localhost:8000`. Configure `VITE_WEBSITE_URL` to change its “Back to MyStayPG Website” link.

## API

Install Python 3.11+ and MongoDB, then configure `portal\backend\.env` using `portal\backend\.env.example`. From the repository root:

```powershell
cd portal\backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Seed the owner or optional demo data with:

```powershell
.\.venv\Scripts\python.exe -m app.scripts.seed_owner
.\.venv\Scripts\python.exe -m app.scripts.seed_demo
```
