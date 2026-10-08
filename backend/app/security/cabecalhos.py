"""Cabeçalhos de segurança das respostas da API.

O CSP do frontend em produção é definido no firebase.json.
"""
from collections.abc import Awaitable, Callable

from fastapi import FastAPI, Request, Response


def aplicar_cabecalhos(app: FastAPI) -> None:
    @app.middleware("http")
    async def cabecalhos_seguranca(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        resposta = await call_next(request)
        resposta.headers["X-Content-Type-Options"] = "nosniff"
        resposta.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        if request.url.path.startswith("/api"):
            resposta.headers["Cache-Control"] = "no-store"
            resposta.headers["Content-Security-Policy"] = (
                "default-src 'none'; frame-ancestors 'none'"
            )
        return resposta
