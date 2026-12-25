# PETLUVIA CrewAI worker

The Express server starts this local FastAPI worker automatically. It exposes four independent endpoints; each request creates one CrewAI agent and one task, then uses the configured Gemini model.

## Local setup

Use Python 3.10 through 3.13. From `server/`, create and install the worker environment:

```powershell
python -m venv ai-agents/.venv
ai-agents/.venv/Scripts/python.exe -m pip install -r ai-agents/requirements.txt
```

Set `GEMINI_API_KEY` in `server/.env`, then start the Express server as usual. On Windows, `AI_AGENT_VENV=ai-agents/.venv` selects the local virtual environment.

The Docker image installs the same requirements and sets `AI_AGENT_VENV=/opt/petluvia-ai`. Production deployments must provide `GEMINI_API_KEY` as a runtime secret; the local `.env` file is not copied into the image.
