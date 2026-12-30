from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models  # noqa: F401
from .database import Base, SessionLocal, engine
from .routers import (
    activity,
    attendance,
    auth,
    complaints,
    dashboard,
    medicines,
    nurses,
    residents,
    vitals,
)
from .seed import seed_admin

Base.metadata.create_all(bind=engine)

with SessionLocal() as db:
    seed_admin(db)

app = FastAPI(title="MedRemind API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(nurses.router)
app.include_router(residents.router)
app.include_router(medicines.router)
app.include_router(vitals.router)
app.include_router(dashboard.router)
app.include_router(attendance.router)
app.include_router(complaints.router)
app.include_router(activity.router)


@app.get("/")
def root():
    return {"message": "MedRemind API is running"}


@app.get("/health")
def health():
    return {"status": "ok"}

# --- Online hosting ---
import os
from pathlib import Path
from fastapi.responses import FileResponse

DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"

@app.middleware("http")
async def serve_website(request, call_next):
    path = request.scope["path"]
    if path.startswith("/api/"):
        request.scope["path"] = path[4:]
    elif os.getenv("RENDER") and request.method == "GET":
        file = (DIST / path.lstrip("/")).resolve()
        if file.is_file() and file.is_relative_to(DIST):
            return FileResponse(file)
        return FileResponse(DIST / "index.html")
    return await call_next(request)