import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from app.api.routes import router

@asynccontextmanager
async def lifespan(app: FastAPI):
    worker = None

    if os.getenv("SC_DOCUMENT_WORKER", "1") == "1":
        from app.services.document_worker import start_worker
        worker = start_worker()
        app.state.document_worker = worker

    try:
        yield
    finally:
        if worker:
            stop_event, thread = worker
            stop_event.set()
            thread.join(timeout=3)


app = FastAPI(
    title="SmartCampus AI Service",
    description="AI service for the SmartCampus platform",
    version="1.0.0",
    lifespan=lifespan
)

app.include_router(router)


@app.get("/")
async def root():
    return {
        "message": "SmartCampus AI Service is running!",
        "status": "healthy"
    }