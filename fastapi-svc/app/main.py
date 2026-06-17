"""Relay edge service (FastAPI).

The async counterpart to the Django system-of-record. It owns the things Django
shouldn't: a live Server-Sent-Events metrics stream, and an AI triage endpoint
that is mocked by default but swaps to a real (self-hosted, OpenAI-compatible)
LLM by setting LLM_BASE_URL — no code change.
"""
import asyncio
import json
import os
import re
from typing import List

import httpx
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

DJANGO_API = os.environ.get("DJANGO_API_BASE", "http://localhost:8000/api").rstrip("/")
CORS_ORIGINS = os.environ.get(
    "CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
).split(",")

# Set these to point triage at a real self-hosted LLM (OpenAI-compatible).
LLM_BASE_URL = os.environ.get("LLM_BASE_URL", "").rstrip("/")
LLM_API_KEY = os.environ.get("LLM_API_KEY", "not-needed")
LLM_MODEL = os.environ.get("LLM_MODEL", "local-model")

app = FastAPI(title="Relay Edge Service", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/healthz")
async def healthz():
    return {"status": "ok", "triage": "llm" if LLM_BASE_URL else "mock"}


# ── Live metrics stream (SSE) ──────────────────────────────────────────────
# Polls Django's aggregate endpoint and pushes to the browser. The frontend
# consumes this with a redux-saga, dispatching each event into the store.
@app.get("/metrics/stream")
async def metrics_stream(request: Request):
    async def event_gen():
        async with httpx.AsyncClient(timeout=5.0) as client:
            tick = 0
            while True:
                if await request.is_disconnected():
                    break
                try:
                    resp = await client.get(f"{DJANGO_API}/metrics/summary/")
                    payload = resp.json()
                except Exception as exc:  # keep the stream alive on a blip
                    payload = {"error": str(exc)}
                tick += 1
                payload["tick"] = tick
                # synthetic live throughput so the dashboard visibly breathes
                payload["events_per_min"] = 8 + (tick * 7) % 23
                yield f"data: {json.dumps(payload)}\n\n"
                await asyncio.sleep(2)

    return StreamingResponse(
        event_gen(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# ── AI triage ──────────────────────────────────────────────────────────────
class TriageRequest(BaseModel):
    title: str
    description: str = ""


class TriageResponse(BaseModel):
    category: str
    priority: str
    summary: str
    suggested_tags: List[str]
    confidence: float
    source: str  # "mock" | "llm"


KEYWORDS = {
    "billing": ["invoice", "charge", "billing", "payment", "refund", "seat", "upgrade"],
    "auth": ["login", "sso", "password", "auth", "token", "redirect", "2fa"],
    "api": ["api", "webhook", "endpoint", "rate limit", "key"],
    "performance": ["slow", "timeout", "latency", "delay", "stale", "performance"],
    "bug": ["crash", "error", "500", "blank", "broken", "fails", "fail"],
}
URGENT_SIGNALS = ["500", "crash", "duplicate charge", "cannot login", "revoke", "data loss"]
HIGH_SIGNALS = ["multiple customers", "production", "blocked", "delayed"]


def _triage_mock(req: TriageRequest) -> TriageResponse:
    text = f"{req.title}\n{req.description}".lower()
    scores = {
        cat: sum(1 for kw in kws if kw in text) for cat, kws in KEYWORDS.items()
    }
    category, top = max(scores.items(), key=lambda kv: kv[1])
    if top == 0:
        category = "bug"

    if any(s in text for s in URGENT_SIGNALS):
        priority = "urgent"
    elif category in ("billing", "auth") or any(s in text for s in HIGH_SIGNALS):
        priority = "high"
    elif category == "performance":
        priority = "medium"
    else:
        priority = "medium"

    first = re.split(r"(?<=[.!?])\s+", req.description.strip() or req.title.strip())[0]
    summary = (first[:140] + "…") if len(first) > 140 else first
    matched = sum(scores.values())
    confidence = round(min(0.95, 0.5 + 0.12 * matched), 2)
    return TriageResponse(
        category=category,
        priority=priority,
        summary=summary or req.title,
        suggested_tags=[category],
        confidence=confidence,
        source="mock",
    )


async def _triage_llm(req: TriageRequest) -> TriageResponse:
    prompt = (
        "You triage software support tickets. Respond with ONLY JSON: "
        '{"category": one of [billing,auth,api,performance,bug], '
        '"priority": one of [low,medium,high,urgent], '
        '"summary": one sentence, "suggested_tags": [strings], '
        '"confidence": 0..1}.\n\n'
        f"Title: {req.title}\nDescription: {req.description}"
    )
    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(
            f"{LLM_BASE_URL}/chat/completions",
            headers={"Authorization": f"Bearer {LLM_API_KEY}"},
            json={
                "model": LLM_MODEL,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.1,
            },
        )
        resp.raise_for_status()
        content = resp.json()["choices"][0]["message"]["content"]
    match = re.search(r"\{.*\}", content, re.DOTALL)
    data = json.loads(match.group(0) if match else content)
    return TriageResponse(
        category=data.get("category", "bug"),
        priority=data.get("priority", "medium"),
        summary=data.get("summary", req.title),
        suggested_tags=data.get("suggested_tags", []),
        confidence=float(data.get("confidence", 0.7)),
        source="llm",
    )


@app.post("/triage", response_model=TriageResponse)
async def triage(req: TriageRequest):
    """Classify a ticket. Real LLM when LLM_BASE_URL is set, else deterministic mock."""
    if LLM_BASE_URL:
        try:
            return await _triage_llm(req)
        except Exception:
            pass  # graceful fallback keeps the demo working if the LLM is down
    return _triage_mock(req)
