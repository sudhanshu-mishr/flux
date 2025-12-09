
# Flux FastAPI Backend

This is a minimal FastAPI backend that matches the current Flux frontend data model.

## How to run

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

The API will be available at `http://127.0.0.1:8000`.

In your frontend, you can point your API calls to this server (for example using `fetch` inside `services/apiService.ts`).
