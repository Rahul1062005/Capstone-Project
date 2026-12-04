"""FastAPI Microservice for BAFV-PCTA Audio & Anti-Spoofing Inference.

Phase 3 Deliverable: AI API (Exit Check: API Tests Pass).
Complies with:
- FR-01: Safe audio ingestion and validation.
- FR-02: 16 kHz float32 normalization.
- FR-03: Real model output with metadata.
- FR-04: Score interpretation, quality warnings, probabilistic disclaimer.
- FR-05: 2.0 s windowed analysis with 0.5 s hop and live risk timeline.
- FR-12: Explicit error states with fail-secure HTTP status codes.
"""

from __future__ import annotations

import os
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("MKL_NUM_THREADS", "1")

import logging
import time
from typing import Any, Dict, List, Optional

import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile, WebSocket, WebSocketDisconnect, status
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from ai_service.audio_processor import AudioProcessor, AudioProcessingError
from ai_service.baseline_detector import BaselineAntiSpoofDetector
from ai_service.bafv_features import BiomechanicalFeatureExtractor
from ai_service.windowed_analyzer import WindowedStreamAnalyzer
from ai_service.risk_engine import (
    AudioEvidenceContext,
    ChallengeOutcome,
    RiskDecisionOutput,
    RiskEngine,
    TransactionContext,
)
from ai_service.tb_pc_verifier import TBPCCryptoChallenge, TBPCResponseVerifier
from ai_service.open_set_detector import OpenSetGeneratorDetector, TelephonyChannelConfidenceSystem

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("AI_API")

app = FastAPI(
    title="BAFV-PCTA AI Detection Microservice",
    description="Real-Time Audio Anti-Spoofing and Biomechanical Acoustic Verification Engine",
    version="1.0.0",
)

# Enable CORS for Frontend Development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Core Singletons
processor = AudioProcessor(target_sample_rate=16000)
detector = BaselineAntiSpoofDetector()
bafv_extractor = BiomechanicalFeatureExtractor(sample_rate=16000)
window_analyzer = WindowedStreamAnalyzer(detector=detector)
risk_engine = RiskEngine()
tbpc_verifier = TBPCResponseVerifier(
    target_sample_rate=16000,
    detector=detector,
    bafv_extractor=bafv_extractor,
)
open_set_detector = OpenSetGeneratorDetector()
tcs_engine = TelephonyChannelConfidenceSystem()


# --- Response Schemas ---
class HealthResponse(BaseModel):
    status: str
    service: str
    model_name: str
    model_version: str
    weights_source: str
    checkpoint_loaded: bool
    device: str
    target_sample_rate: int
    timestamp_utc: float


class SingleWindowPayload(BaseModel):
    samples: List[float] = Field(..., description="16 kHz float32 PCM samples (typically 32,000 samples for 2.0s)")


@app.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Return AI service health, active device, and model metadata."""
    return HealthResponse(
        status="healthy",
        service="bafv-pcta-ai-service",
        model_name=detector.MODEL_NAME,
        model_version=detector.MODEL_VERSION,
        weights_source=detector.weights_source,
        checkpoint_loaded=detector.checkpoint_path is not None,
        device=str(detector.device),
        target_sample_rate=detector.TARGET_SR,
        timestamp_utc=time.time(),
    )


def _analyze_file_sync(filename: Optional[str], content: bytes) -> Dict[str, Any]:
    """Run synchronous audio decoding, inference, BAFV-PCTA, and timeline off the event loop."""
    start_total = time.perf_counter()

    # Validate and preprocess (FR-01, FR-02, FR-12)
    try:
        waveform, quality_meta = processor.load_and_preprocess(content)
    except AudioProcessingError as ape:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(ape),
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Internal audio decoding failure: {str(exc)}",
        )

    # 1. Whole-utterance baseline inference (FR-03, FR-04)
    baseline_result = detector.predict(waveform)

    # 2. Extract Biomechanical Acoustic Features (BAFV)
    bafv_profile = bafv_extractor.compute_bafv_profile(waveform)

    # 3. Sliding-window timeline analysis (FR-05)
    timeline_result = window_analyzer.analyze_full_audio_timeline(waveform)

    # 4. Open-Set Generator Detection (FR-04, Phase P4)
    open_set_eval = open_set_detector.evaluate_open_set(
        spoof_prob=baseline_result["scores"]["spoof_probability"],
        pcvs_score=bafv_profile["bafv_anomaly_score"],
        mahalanobis_dist=bafv_profile["pcta_engine"]["mahalanobis_distance"],
        jitter_percent=bafv_profile["pitch_f0"]["jitter_percent"],
        shimmer_percent=bafv_profile["voice_quality"]["shimmer_percent"],
    )

    # 5. Telephony Channel Confidence System (TCS, Scope Section 7)
    tcs_meta = tcs_engine.compute_tcs(
        snr_db=quality_meta["snr_db"],
        is_band_limited_8khz=quality_meta["is_band_limited_8khz"],
    )

    total_processing_ms = (time.perf_counter() - start_total) * 1000.0

    return {
        "file_name": filename,
        "processing_latency_ms": round(total_processing_ms, 2),
        "channel_metadata": quality_meta,
        "telephony_confidence": tcs_meta,
        "baseline_detection": baseline_result,
        "biomechanical_features": bafv_profile,
        "open_set_detector": open_set_eval,
        "windowed_timeline": timeline_result,
        "disclaimer": (
            "Notice: Predictions are probabilistic acoustic risk assessments and provide advisory decision support "
            "for bank fraud analysts. They do not constitute conclusive proof of identity or automated transaction blocking."
        ),
    }


@app.post("/api/v1/detect/file")
async def detect_audio_file(file: UploadFile = File(...)) -> Dict[str, Any]:
    """Upload audio file, validate, perform windowed analysis, and return timeline (FR-01 through FR-05)."""
    try:
        content = await file.read()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to read upload payload: {str(exc)}",
        )

    return await run_in_threadpool(_analyze_file_sync, file.filename, content)


@app.post("/api/v1/detect/window")
async def detect_audio_window(payload: SingleWindowPayload) -> Dict[str, Any]:
    """Evaluate a single 2.0-second streaming window."""
    samples_arr = np.array(payload.samples, dtype=np.float32)
    if len(samples_arr) < 8000:  # < 0.5s at 16kHz
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payload must contain at least 8,000 samples (0.5s at 16 kHz).",
        )

    def _run_window() -> Dict[str, Any]:
        return {
            "prediction": detector.predict(samples_arr),
            "biomechanical_features": bafv_extractor.compute_bafv_profile(samples_arr),
        }

    try:
        return await run_in_threadpool(_run_window)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc))


class RiskEvaluationPayload(BaseModel):
    audio_evidence: AudioEvidenceContext
    transaction_context: TransactionContext
    previous_smoothed_score: float = 0.0
    recent_window_actions: Optional[List[str]] = None
    challenge_outcome: Optional[ChallengeOutcome] = None


@app.post("/api/v1/risk/evaluate", response_model=RiskDecisionOutput)
async def evaluate_multimodal_risk(payload: RiskEvaluationPayload) -> RiskDecisionOutput:
    """Multimodal Risk Engine: combine audio evidence, channel confidence, and transaction signals (FR-06, FR-07, FR-08)."""
    return risk_engine.evaluate_risk(
        audio=payload.audio_evidence,
        txn=payload.transaction_context,
        previous_smoothed_score=payload.previous_smoothed_score,
        recent_window_actions=payload.recent_window_actions,
        challenge_outcome=payload.challenge_outcome,
    )


class TBPCGeneratePayload(BaseModel):
    transaction_id: str
    amount_inr: float
    nonce: str
    secret_key: Optional[str] = "DEFAULT-BANK-KEY-2026"
    validity_seconds: int = 60


class TBPCVerifyPayload(BaseModel):
    samples: List[float]
    expected_digits: str
    transcribed_text: str
    prompt_displayed_at: float
    response_started_at: float


@app.post("/api/v1/tbpc/generate")
async def generate_spoken_challenge(payload: TBPCGeneratePayload) -> Dict[str, Any]:
    """Generate dynamic HMAC-SHA256 spoken challenge (FR-09)."""
    return TBPCCryptoChallenge.generate_challenge(
        secret_key=payload.secret_key or "DEFAULT-BANK-KEY-2026",
        transaction_id=payload.transaction_id,
        amount_inr=payload.amount_inr,
        nonce=payload.nonce,
        validity_seconds=payload.validity_seconds,
    )


@app.post("/api/v1/tbpc/verify")
async def verify_spoken_challenge_response(payload: TBPCVerifyPayload) -> Dict[str, Any]:
    """Verify TB-PC challenge response for content, timing, and biomechanical stability (FR-10)."""
    waveform = np.array(payload.samples, dtype=np.float32)
    if len(waveform) < 8000:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Challenge audio too short (<0.5s).")

    return await run_in_threadpool(
        tbpc_verifier.verify_challenge,
        audio_waveform=waveform,
        expected_digits=payload.expected_digits,
        transcribed_text=payload.transcribed_text,
        prompt_displayed_at=payload.prompt_displayed_at,
        response_started_at=payload.response_started_at,
    )


@app.websocket("/api/v1/ws/stream")
async def websocket_stream_endpoint(websocket: WebSocket) -> None:
    """WebSocket streaming endpoint for near-real-time audio chunks."""
    await websocket.accept()
    logger.info("WebSocket client connected for live stream detection.")

    buffer = np.array([], dtype=np.float32)
    window_samples = int(2.0 * 16000)
    hop_samples = int(0.5 * 16000)

    try:
        while True:
            # Receive float32 array or bytes from client
            data = await websocket.receive_bytes()
            chunk = np.frombuffer(data, dtype=np.float32)
            buffer = np.concatenate([buffer, chunk])

            # Whenever buffer exceeds window size, evaluate
            while len(buffer) >= window_samples:
                window_data = buffer[:window_samples]
                buffer = buffer[hop_samples:]

                prediction = detector.predict(window_data)
                await websocket.send_json({
                    "timestamp": time.time(),
                    "spoof_probability": prediction["scores"]["spoof_probability"],
                    "recommendation": prediction["scores"]["recommended_action"],
                    "quality_warnings": prediction["quality_warnings"],
                })

    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected.")
    except Exception as exc:
        logger.error("WebSocket streaming error: %s", str(exc))
        await websocket.close()
