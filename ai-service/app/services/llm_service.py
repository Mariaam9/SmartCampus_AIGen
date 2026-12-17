
import httpx

from app.core.config import settings


class LLMConnectionError(Exception):
    pass


class LLMTimeoutError(Exception):
    pass


class LLMResponseError(Exception):
    pass


class LLMService:

    def __init__(self):
        self.base_url = settings.OLLAMA_BASE_URL.rstrip("/")
        self.model = settings.OLLAMA_MODEL

    async def generate_response(
        self, messages: list[dict], *, output_schema: dict | None = None, trust_env: bool = False, max_tokens: int | None = None, keep_alive: str | None = None
    ) -> str:

        payload = {
            "model": self.model,
            "messages": messages,
            "stream": False,
            "think": False,
            "options": {
                "temperature": settings.LLM_TEMPERATURE,
                "num_predict": max_tokens if max_tokens is not None else settings.LLM_MAX_TOKENS,
            },
        }

        if keep_alive is not None:
            payload["keep_alive"] = keep_alive

        if output_schema is not None:
            payload["format"] = output_schema
            payload["options"]["temperature"] = 0

        try:
            async with httpx.AsyncClient(
                timeout=settings.LLM_TIMEOUT, trust_env=trust_env
            ) as client:

                response = await client.post(
                    f"{self.base_url}/api/chat",
                    json=payload,
                )

                response.raise_for_status()

                try:
                    data = response.json()
                except ValueError as exc:
                    raise LLMResponseError(
                        "Ollama returned invalid JSON."
                    ) from exc

                if not isinstance(data, dict):
                    raise LLMResponseError(
                        "Ollama returned an invalid response structure."
                    )

                message = data.get("message")

                if not isinstance(message, dict):
                    raise LLMResponseError(
                        "Ollama returned an invalid message structure."
                    )

                content = message.get("content")

                if not isinstance(content, str) or not content.strip():
                    raise LLMResponseError(
                        "Ollama returned an empty assistant response."
                    )

                return content.strip()

        except httpx.TimeoutException as exc:
            raise LLMTimeoutError(
                "The LLM response timed out."
            ) from exc

        except httpx.RequestError as exc:
            raise LLMConnectionError(
                "Cannot connect to Ollama."
            ) from exc

        except httpx.HTTPStatusError as exc:
            raise LLMConnectionError(
                f"Ollama returned HTTP {exc.response.status_code}."
            ) from exc


llm_service = LLMService()
