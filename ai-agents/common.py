"""Shared CLI, environment and prompt helpers (no direct API/SDK calls)."""
from __future__ import annotations

import os
import re
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AGENT_DIR = Path(__file__).resolve().parent
ALLOWED_MODELS = {"gemini-3.8-flash", "gemini-3.5-flash-lite"}


def load_env_file() -> None:
    """Read simple KEY=VALUE lines from repo-root .env without extra packages."""
    env_file = ROOT / ".env"
    if not env_file.exists():
        return
    for raw_line in env_file.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key, value = key.strip(), value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in {"'", '"'}:
            value = value[1:-1]
        # Existing process variables win; do not overwrite a deliberate environment setting.
        if key and key not in os.environ:
            os.environ[key] = value


def safe_filename(value: str) -> str:
    value = re.sub(r"[^\w.-]+", "-", value.strip(), flags=re.UNICODE).strip("-.")
    return (value[:70] or "output").lower()


def load_prompt(filename: str) -> str:
    path = AGENT_DIR / "prompts" / filename
    if not path.is_file():
        raise FileNotFoundError(f"Prompt file is missing: {path}")
    return path.read_text(encoding="utf-8")


def call_gemini(prompt: str, model: str, input_file: Path | None = None, timeout: int = 300, system: str | None = None) -> str:
    """Run official gemini-api CLI. No Python SDK or direct HTTP/API calls."""
    if model not in ALLOWED_MODELS:
        raise ValueError(f"Model not allowed: {model}. Choose one of: {', '.join(sorted(ALLOWED_MODELS))}")
    load_env_file()
    if not os.environ.get("GEMINI_API_KEY"):
        raise RuntimeError("GEMINI_API_KEY not found. Add it to the repository-root .env file or export it in your shell.")
    executable = shutil.which("gemini-api")
    if not executable:
        raise RuntimeError("gemini-api CLI not found. Install it using the steps in ai-agents/README.md.")
    command = [executable, "generate"] if input_file is None else [executable, "analyze", "--input", str(input_file)]
    if input_file is None:
        command.append(prompt)
    else:
        command.append(prompt)
    system_prompt = system or ("Follow the task instructions carefully. Respond in the requested format. "
                               "Use simple Pakistani Urdu and clear English where requested. Do not invent facts.")
    command.extend(["--model", model, "--system", system_prompt, "--stream=false"])
    env = os.environ.copy()
    # English: child process receives the key from .env; key is never printed or passed as a CLI argument.
    try:
        result = subprocess.run(command, cwd=ROOT, env=env, capture_output=True,
                                text=True, encoding="utf-8", errors="replace", timeout=timeout, check=False)
    except subprocess.TimeoutExpired as exc:
        raise TimeoutError(f"Gemini CLI timed out after {timeout} seconds.") from exc
    if result.returncode != 0:
        # Avoid echoing command arguments or environment variables; CLI stderr may include provider details.
        detail = result.stderr.strip()[-1800:] or "No error details returned."
        raise RuntimeError(f"Gemini CLI failed (exit {result.returncode}):\n{detail}")
    output = result.stdout.strip()
    if not output:
        raise RuntimeError("Gemini CLI returned an empty response.")
    return output
