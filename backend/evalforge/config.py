import os
from pathlib import Path

DATABASE_URL = os.getenv("EVALFORGE_DATABASE_URL", "sqlite:///./evalforge.db")
OLLAMA_URL = os.getenv("EVALFORGE_OLLAMA_URL", "http://127.0.0.1:11434").rstrip("/")
OPENAI_URL = os.getenv("EVALFORGE_OPENAI_URL", "").rstrip("/")
OPENAI_KEY = os.getenv("EVALFORGE_OPENAI_KEY", "")
MIGRATIONS = Path(__file__).resolve().parent.parent

ANTHROPIC_KEY = os.getenv("EVALFORGE_ANTHROPIC_KEY", "")
GEMINI_KEY = os.getenv("EVALFORGE_GEMINI_KEY", "")
HF_KEY = os.getenv("EVALFORGE_HF_KEY", "")
CUSTOM_URL = os.getenv("EVALFORGE_CUSTOM_URL", "")
CUSTOM_KEY = os.getenv("EVALFORGE_CUSTOM_KEY", "")
