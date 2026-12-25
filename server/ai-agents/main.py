import json
import os
from typing import Any

from crewai import Agent, Crew, LLM, Process, Task
from crewai.tools import BaseTool
from fastapi import FastAPI, File, HTTPException, UploadFile
from google import genai
from google.genai import types
from pydantic import BaseModel, Field, PrivateAttr

MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
MODEL_NAME = f"gemini/{MODEL}"
app = FastAPI(title="PETLUVIA CrewAI agents", docs_url=None, redoc_url=None)


class WriteInput(BaseModel):
    current: str = Field(min_length=1, max_length=4000)
    context: str = Field(default="", max_length=2000)


class TextInput(BaseModel):
    text: str = Field(min_length=1, max_length=8000)


class TranslateInput(TextInput):
    sourceLanguage: str = Field(min_length=2, max_length=8)
    targetLanguage: str = Field(min_length=2, max_length=8)


class PetPhotoToolInput(BaseModel):
    focus: str = Field(default="Identify the visible pet and its likely breed", max_length=500)


class PetPhotoVisionTool(BaseTool):
    name: str = "inspect_pet_photo"
    description: str = "Send the attached pet photo to Gemini vision and return grounded pet listing fields as JSON."
    args_schema: type[BaseModel] = PetPhotoToolInput
    _image_bytes: bytes = PrivateAttr()
    _mime_type: str = PrivateAttr()
    _last_result: str | None = PrivateAttr(default=None)

    def __init__(self, image_bytes: bytes, mime_type: str) -> None:
        super().__init__()
        self._image_bytes = image_bytes
        self._mime_type = mime_type

    def _run(self, focus: str = "Identify the visible pet and its likely breed") -> str:
        api_key = os.getenv("GEMINI_API_KEY", "").strip()
        if not api_key:
            raise ValueError("GEMINI_API_KEY is not configured")
        client = genai.Client(api_key=api_key)
        prompt = (
            "Inspect the pet image and return only JSON with these keys: animal (cat, dog, hamster, bird, rabbit, guinea-pig, fish, tortoise, other, or unknown), "
            "breed (specific likely breed, Mixed breed, or unknown), gender (male, female, or unknown), age (years and months object or null), "
            "size (small, medium, large, or unknown), colour (short visible coat/skin/fur description), weightKg (number only when confidently known, otherwise null), "
            "personalityTraits (array selected only from Friendly, Playful, Calm, Shy, Energetic, Affectionate, Social, Independent, Gentle, Protective, Curious, Intelligent, Quiet, Active; use [] if a single photo does not support a trait), "
            "medicalCondition (healthy, under-treatment, special-care-required, or unknown), medicalDetails (visible concern only or empty string), hasDisability (true, false, or null), "
            "vaccination, deworming, and neuteredSpayed (always unknown because a photo cannot establish these), and description (two brief factual sentences about visible appearance). "
            "Do not return or invent a pet name, location, adoption date/status, adoption fee, suitability, or compatibility. Never diagnose illness or claim a pet is healthy from a photo: use unknown unless an obvious visible injury or care need warrants special-care-required, and describe only what is visibly observed. "
            "Carefully inspect visible coat, face, ears, build, and proportions before suggesting animal, breed, colour, or size. For uncertain breed, use Mixed breed or unknown. Keep age and gender unknown when not visually supportable. " + focus
        )
        response = client.models.generate_content(
            model=MODEL,
            contents=[types.Part.from_bytes(data=self._image_bytes, mime_type=self._mime_type), prompt],
            config=types.GenerateContentConfig(temperature=0.1, response_mime_type="application/json", max_output_tokens=450),
        )
        result = (response.text or "").strip()
        if not result:
            raise ValueError("Gemini vision returned an empty response")
        self._last_result = result
        return result


def create_agent(role: str, goal: str, backstory: str, tools: list[BaseTool] | None = None, max_iter: int = 1) -> Agent:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(status_code=503, detail="GEMINI_API_KEY is not configured for CrewAI")
    llm = LLM(model=MODEL_NAME, api_key=api_key, temperature=0.2, timeout=75, max_tokens=500)
    return Agent(
        role=role,
        goal=goal,
        backstory=backstory,
        llm=llm,
        tools=tools or [],
        allow_delegation=False,
        max_iter=max_iter,
        max_retry_limit=0,
        verbose=False,
    )


def run_agent(agent: Agent, description: str, expected_output: str) -> str:
    task = Task(description=description, expected_output=expected_output, agent=agent)
    crew = Crew(agents=[agent], tasks=[task], process=Process.sequential, verbose=False)
    return str(crew.kickoff()).strip()


def parse_json_object(result: str) -> dict[str, Any]:
    start, end = result.find("{"), result.rfind("}")
    if start < 0 or end <= start:
        raise HTTPException(status_code=502, detail="The image agent did not return valid JSON")
    try:
        return json.loads(result[start : end + 1])
    except json.JSONDecodeError as error:
        raise HTTPException(status_code=502, detail="The image agent returned malformed JSON") from error


@app.get("/health")
def health() -> dict[str, bool]:
    return {"ok": True}


@app.post("/analyze-image")
def analyze_image(image: UploadFile = File(...)) -> dict[str, Any]:
    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="A valid image is required")
    contents = image.file.read(5 * 1024 * 1024 + 1)
    if len(contents) > 5 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Image exceeds 5 MB")
    try:
        vision_tool = PetPhotoVisionTool(contents, image.content_type)
        agent = create_agent(
            "Pet Photo Analyst",
            "Use the pet photo vision tool to return accurate breed and adoption fields.",
            "You must inspect the attached photo through your vision tool. Never label the breed unknown before attempting visual analysis.",
            tools=[vision_tool],
            max_iter=2,
        )
        run_agent(
            agent,
            "Call the inspect_pet_photo tool to analyze the uploaded image. Return exactly the JSON object produced by the tool without changing its breed value.",
            "A valid JSON object with the requested pet fields and no surrounding prose.",
        )
        if not vision_tool._last_result:
            raise HTTPException(status_code=502, detail="The image agent did not inspect the uploaded photo")
        return {"success": True, "data": parse_json_object(vision_tool._last_result)}
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=502, detail=f"Image agent failed: {error}") from error


@app.post("/write")
def write_description(request: WriteInput) -> dict[str, Any]:
    agent = create_agent("Pet Adoption Description Writer", "Improve a pet listing without changing its facts.", "You write concise, warm, trustworthy shelter adoption copy.")
    result = run_agent(agent, f"Rewrite the following description in 2 to 4 sentences. Preserve all facts, invent no claims, and return only the revised description.\nContext: {request.context}\nDescription: {request.current}", "Only the revised pet description.")
    return {"success": True, "data": {"description": result}}


@app.post("/proofread")
def proofread(request: TextInput) -> dict[str, Any]:
    agent = create_agent("Pet Listing Proofreader", "Correct grammar and spelling while preserving the user's meaning.", "You make only necessary language corrections and never rewrite the facts.")
    result = run_agent(agent, f"Correct spelling and grammar in this text. Keep its original meaning and tone. Return only corrected text.\n\n{request.text}", "Only the corrected text.")
    return {"success": True, "data": {"corrected": result}}


@app.post("/translate")
def translate(request: TranslateInput) -> dict[str, Any]:
    agent = create_agent("Pet Listing Translator", "Translate an adoption description faithfully and naturally.", "You preserve animal-care details, names, and tone while translating.")
    result = run_agent(agent, f"Translate this text from language code {request.sourceLanguage} into language code {request.targetLanguage}. Preserve meaning and return only the translation.\n\n{request.text}", "Only the translated text.")
    return {"success": True, "data": {"translated": result}}
