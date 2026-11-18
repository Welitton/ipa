from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api import agente, disco
from app.config import settings
from app.security.cabecalhos import aplicar_cabecalhos

producao = settings.ambiente == "producao"

app = FastAPI(
    title="IPA Solutions API",
    docs_url=None if producao else "/docs",
    redoc_url=None,
    openapi_url=None if producao else "/openapi.json",
)

if settings.cors_origens:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origens,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )

aplicar_cabecalhos(app)


@app.get("/api/saude")
def saude() -> dict:
    return {"status": "ok"}


app.include_router(disco.router)
app.include_router(agente.router)

# Somente desenvolvimento: serve o frontend junto com a API (em produção, o Firebase Hosting serve).
if settings.frontend_dir and Path(settings.frontend_dir).is_dir():
    app.mount("/", StaticFiles(directory=settings.frontend_dir, html=True), name="frontend")
