"""
Gemini AI Service Scaffold (Stage 1).

Provides environment-driven configuration loading, SDK client initialization,
structured JSON generation, and sanitized error handling without exposing
secrets or modifying existing XGBoost / rule-based endpoints.
"""

from __future__ import annotations

import json
import os
import re
from typing import Any

try:
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover - optional if python-dotenv unavailable
    load_dotenv = None

try:
    from google import genai
    from google.genai import errors as genai_errors
    from google.genai import types as genai_types
    _SDK_AVAILABLE = True
except ImportError:
    genai = None
    genai_errors = None
    genai_types = None
    _SDK_AVAILABLE = False

try:
    import httpx
except ImportError:
    httpx = None


BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV_FILE_PATH = os.path.join(BACKEND_DIR, ".env")

DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"
DEFAULT_TIMEOUT_SECONDS = 15.0
MIN_TIMEOUT_SECONDS = 2.0
MAX_TIMEOUT_SECONDS = 60.0

_PLACEHOLDER_VALUES = {
    "",
    "your_gemini_api_key_here",
    "your-gemini-api-key-here",
    "your_api_key_here",
    "replace_with_your_api_key",
    "changeme",
    "none",
    "null",
}

if load_dotenv is not None and os.path.exists(ENV_FILE_PATH):
    load_dotenv(ENV_FILE_PATH, override=False)


def _refresh_env() -> None:
    """Loads backend/.env without overriding explicit process env variables."""
    if load_dotenv is not None and os.path.exists(ENV_FILE_PATH):
        load_dotenv(ENV_FILE_PATH, override=False)


def _is_valid_api_key(raw_key: str | None) -> bool:
    if not raw_key:
        return False
    cleaned = raw_key.strip()
    lowered = cleaned.lower()
    if lowered in _PLACEHOLDER_VALUES:
        return False
    if lowered.startswith("your_") or lowered.startswith("<"):
        return False
    return len(cleaned) >= 10


def _get_configured_model() -> str:
    _refresh_env()
    model_name = (os.environ.get("GEMINI_MODEL") or "").strip()
    return model_name or DEFAULT_GEMINI_MODEL


def _get_configured_timeout(override_seconds: float | None = None) -> float:
    _refresh_env()
    raw = override_seconds if override_seconds is not None else os.environ.get("GEMINI_TIMEOUT_SECONDS")
    if raw is None or str(raw).strip() == "":
        return DEFAULT_TIMEOUT_SECONDS
    try:
        parsed = float(raw)
        if parsed != parsed:  # NaN guard
            return DEFAULT_TIMEOUT_SECONDS
        return max(MIN_TIMEOUT_SECONDS, min(MAX_TIMEOUT_SECONDS, parsed))
    except (TypeError, ValueError):
        return DEFAULT_TIMEOUT_SECONDS


def _sanitize_error_message(message: str, api_key: str | None = None) -> str:
    """Removes any accidental key tokens or query secrets from error strings."""
    cleaned = str(message or "Unknown Gemini service error.")
    if api_key and api_key.strip():
        cleaned = cleaned.replace(api_key.strip(), "[REDACTED]")
    cleaned = re.sub(r"([?&]key=)[^&\s]+", r"\1[REDACTED]", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"(Bearer\s+)[A-Za-z0-9\-._~+/]+=*", r"\1[REDACTED]", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"AIza[0-9A-Za-z\-_]{10,}", "[REDACTED]", cleaned)
    return cleaned


def _error_response(
    code: str,
    message: str,
    *,
    model: str | None = None,
    retryable: bool = False,
) -> dict[str, Any]:
    return {
        "success": False,
        "data": None,
        "model": model,
        "error": {
            "code": code,
            "message": message,
            "retryable": retryable,
        },
    }


def get_gemini_config_status() -> dict[str, Any]:
    """
    Returns non-secret Gemini environment & SDK readiness metadata.
    Never returns or logs the API key value.
    """
    _refresh_env()
    raw_key = os.environ.get("GEMINI_API_KEY")
    return {
        "configured": _is_valid_api_key(raw_key),
        "sdkAvailable": _SDK_AVAILABLE,
        "model": _get_configured_model(),
        "timeoutSeconds": _get_configured_timeout(),
        "envFilePresent": os.path.exists(ENV_FILE_PATH),
    }


def _extract_json_payload(raw_text: str | None) -> Any:
    """Parses JSON from plain or markdown-fenced Gemini model output."""
    if raw_text is None or not str(raw_text).strip():
        raise ValueError("EMPTY_RESPONSE")

    text = str(raw_text).strip()
    fence_match = re.match(r"^```(?:json)?\s*(.*?)\s*```$", text, flags=re.DOTALL | re.IGNORECASE)
    if fence_match:
        text = fence_match.group(1).strip()

    if not text:
        raise ValueError("EMPTY_RESPONSE")

    return json.loads(text)


def _classify_api_error(exc: Exception, api_key: str | None, model_name: str) -> dict[str, Any]:
    """Maps google-genai APIError exceptions to safe structured errors."""
    status_code = getattr(exc, "code", None)
    raw_msg = _sanitize_error_message(str(exc), api_key=api_key)
    lowered = raw_msg.lower()

    if status_code == 429 or "resource_exhausted" in lowered or "quota" in lowered or "rate limit" in lowered:
        return _error_response(
            "QUOTA_EXCEEDED",
            "Gemini API quota or rate limit exceeded.",
            model=model_name,
            retryable=True,
        )

    if status_code in (401, 403) or "api_key_invalid" in lowered or "permission_denied" in lowered:
        return _error_response(
            "AUTHENTICATION_ERROR",
            "Gemini API authentication failed. Verify local GEMINI_API_KEY configuration.",
            model=model_name,
            retryable=False,
        )

    if status_code == 404 or "not_found" in lowered:
        return _error_response(
            "MODEL_NOT_FOUND",
            f"Configured Gemini model '{model_name}' was not found or is unavailable.",
            model=model_name,
            retryable=False,
        )

    if status_code in (408, 504) or "deadline" in lowered or "timeout" in lowered:
        return _error_response(
            "TIMEOUT",
            "Gemini API request timed out.",
            model=model_name,
            retryable=True,
        )

    return _error_response(
        "API_ERROR",
        f"Gemini API request failed: {raw_msg}",
        model=model_name,
        retryable=bool(status_code and status_code >= 500),
    )


def generate_json_content(
    prompt: str,
    *,
    system_instruction: str | None = None,
    response_schema: Any = None,
    model: str | None = None,
    timeout_seconds: float | None = None,
) -> dict[str, Any]:
    """
    Executes a single non-streaming Gemini JSON generation call.
    Returns a structured dict with keys: success, data, model, error.
    """
    if not prompt or not str(prompt).strip():
        return _error_response(
            "INVALID_INPUT",
            "Prompt must be a non-empty string.",
            model=model or _get_configured_model(),
        )

    model_name = (model or "").strip() or _get_configured_model()
    effective_timeout = _get_configured_timeout(timeout_seconds)

    if not _SDK_AVAILABLE:
        return _error_response(
            "SDK_NOT_INSTALLED",
            "google-genai SDK is not installed in the active Python environment.",
            model=model_name,
        )

    _refresh_env()
    api_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    if not _is_valid_api_key(api_key):
        return _error_response(
            "MISSING_API_KEY",
            "GEMINI_API_KEY is not configured. Set a valid key in backend/.env.",
            model=model_name,
        )

    try:
        http_options = genai_types.HttpOptions(timeout=int(effective_timeout * 1000))
        client = genai.Client(api_key=api_key, http_options=http_options)

        config_kwargs: dict[str, Any] = {
            "response_mime_type": "application/json",
        }
        if system_instruction:
            config_kwargs["system_instruction"] = system_instruction
        if response_schema is not None:
            config_kwargs["response_schema"] = response_schema

        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=genai_types.GenerateContentConfig(**config_kwargs),
        )
    except Exception as exc:
        if genai_errors is not None and isinstance(exc, genai_errors.APIError):
            return _classify_api_error(exc, api_key=api_key, model_name=model_name)

        timeout_types = (TimeoutError,) + ((httpx.TimeoutException,) if httpx is not None else ())
        if isinstance(exc, timeout_types) or "timed out" in str(exc).lower():
            return _error_response(
                "TIMEOUT",
                f"Gemini request exceeded {effective_timeout}s timeout.",
                model=model_name,
                retryable=True,
            )

        network_types = (ConnectionError, OSError) + ((httpx.RequestError,) if httpx is not None else ())
        if isinstance(exc, network_types):
            return _error_response(
                "NETWORK_ERROR",
                f"Network error contacting Gemini API: {_sanitize_error_message(str(exc), api_key=api_key)}",
                model=model_name,
                retryable=True,
            )

        return _error_response(
            "UNEXPECTED_ERROR",
            f"Unexpected Gemini client error: {_sanitize_error_message(str(exc), api_key=api_key)}",
            model=model_name,
            retryable=False,
        )

    if response is None:
        return _error_response(
            "INVALID_RESPONSE",
            "Gemini returned a null response object.",
            model=model_name,
            retryable=True,
        )

    raw_text = getattr(response, "text", None)
    try:
        parsed_data = _extract_json_payload(raw_text)
    except ValueError as exc:
        if str(exc) == "EMPTY_RESPONSE":
            return _error_response(
                "INVALID_RESPONSE",
                "Gemini returned an empty response body.",
                model=model_name,
                retryable=True,
            )
        return _error_response(
            "MALFORMED_JSON",
            "Gemini returned malformed JSON that could not be parsed.",
            model=model_name,
            retryable=True,
        )
    except json.JSONDecodeError:
        return _error_response(
            "MALFORMED_JSON",
            "Gemini returned malformed JSON that could not be parsed.",
            model=model_name,
            retryable=True,
        )

    return {
        "success": True,
        "data": parsed_data,
        "model": model_name,
        "error": None,
    }


_RECOMMENDATION_SYSTEM_INSTRUCTION = (
    "You are an agronomic decision-support assistant for paddy (rice) cultivation. "
    "Generate 3 to 5 practical, farmer-friendly, conservative paddy field recommendations "
    "strictly grounded in the provided farm, satellite, weather, and XGBoost telemetry JSON. "
    "Rules you must strictly follow: "
    "1) NEVER invent, extrapolate, or guess missing metrics; if a field says Unavailable or None, acknowledge it or do not rely on it. "
    "2) NEVER override, dispute, or change the XGBoost predicted stress status or confidence. "
    "3) If isFallback or SATELLITE_UNAVAILABLE is indicated, do NOT claim recommendations come from live satellite observations. "
    "4) Focus only on safe, practical paddy management: irrigation scheduling, drainage/waterlogging prevention, soil/nutrient inspection, field scouting, and pest/disease monitoring. "
    "5) Do NOT prescribe specific chemical pesticide names/dosages or make definitive pathogen/disease diagnoses. "
    "6) Each description must clearly explain: what action to take, why it helps, and which supplied observations support it. "
    "7) Return valid JSON matching the requested schema with key 'recommendations' containing 3 to 5 items, each with keys: title, priority ('High'|'Medium'|'Low'), category, description, timeframe."
)


def generate_paddy_recommendations(
    farm_context: dict[str, Any],
    *,
    model: str | None = None,
    timeout_seconds: float | None = None,
) -> dict[str, Any]:
    """
    Requests 3-5 structured paddy crop recommendations from Gemini using the
    provided farm/telemetry context. Returns the structured response envelope
    from generate_json_content().
    """
    if not isinstance(farm_context, dict) or not farm_context:
        return _error_response(
            "INVALID_INPUT",
            "farm_context must be a non-empty dictionary.",
            model=model or _get_configured_model(),
        )

    response_schema = None
    if _SDK_AVAILABLE and genai_types is not None:
        response_schema = genai_types.Schema(
            type=genai_types.Type.OBJECT,
            required=["recommendations"],
            properties={
                "recommendations": genai_types.Schema(
                    type=genai_types.Type.ARRAY,
                    items=genai_types.Schema(
                        type=genai_types.Type.OBJECT,
                        required=["title", "priority", "category", "description", "timeframe"],
                        properties={
                            "title": genai_types.Schema(type=genai_types.Type.STRING),
                            "priority": genai_types.Schema(
                                type=genai_types.Type.STRING,
                                enum=["High", "Medium", "Low"],
                            ),
                            "category": genai_types.Schema(type=genai_types.Type.STRING),
                            "description": genai_types.Schema(type=genai_types.Type.STRING),
                            "timeframe": genai_types.Schema(type=genai_types.Type.STRING),
                        },
                    ),
                )
            },
        )

    prompt = (
        "Analyze this paddy farm monitoring snapshot and generate 3 to 5 actionable recommendations.\n"
        "Use ONLY the values supplied below. Do not invent missing values.\n\n"
        f"FARM_CONTEXT_JSON:\n{json.dumps(farm_context, indent=2, default=str)}"
    )

    return generate_json_content(
        prompt,
        system_instruction=_RECOMMENDATION_SYSTEM_INSTRUCTION,
        response_schema=response_schema,
        model=model,
        timeout_seconds=timeout_seconds,
    )
