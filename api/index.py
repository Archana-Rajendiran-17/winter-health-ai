import os
import sys

# Ensure backend/ is on sys.path so `app.*` imports resolve on Vercel
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from app.main import app  # noqa: E402, F401
