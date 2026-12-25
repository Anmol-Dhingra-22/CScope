"""Exercise the real SDK client lifetime without contacting Gemini."""
import asyncio
import json
import os
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from backend import app


def failure(status):
    return app.genai_errors.APIError(status, {"error": {"message": "private response"}})


class TutorTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.enterContext(patch.dict(os.environ, {
            "CSCOPE_API_ONLY": "true", "GEMINI_API_KEY": "test-key", "GEMINI_MODEL": app.FLASH_LITE_MODEL
        }))
        self.sleep = self.enterContext(patch.object(app.asyncio, "sleep"))
        self.generate = self.enterContext(patch.object(app.genai.models.AsyncModels, "generate_content"))
        self.request = SimpleNamespace(headers={}, client=None)
        self.payload = app.ChatRequest(message="Explain this step.")
        self.success = SimpleNamespace(candidates=[], text="A pointer stores an address.")

    async def chat(self):
        response = await app.chat(self.payload, self.request)
        return json.loads(response.body)

    async def test_retries_then_recovers(self):
        self.generate.side_effect = [failure(503), failure(502), self.success]
        result = await self.chat()
        self.assertEqual(result["model"], app.FLASH_LITE_MODEL)
        self.assertEqual(result["attempts"], 3)
        self.assertEqual([c.args[0] for c in self.sleep.await_args_list], [1, 2])

    async def test_exhausted_primary_uses_backup_once(self):
        self.generate.side_effect = [failure(503), failure(504), failure(500), self.success]
        result = await self.chat()
        self.assertEqual(result["model"], app.DEFAULT_MODEL)
        self.assertEqual(result["attempts"], 4)
        self.assertEqual([c.kwargs["model"] for c in self.generate.await_args_list],
                         [app.FLASH_LITE_MODEL] * 3 + [app.DEFAULT_MODEL])

    async def test_backup_failure_stops_and_sanitises(self):
        self.generate.side_effect = failure(503)
        with self.assertRaises(app.HTTPException) as caught:
            await self.chat()
        self.assertEqual(caught.exception.status_code, 503)
        self.assertNotIn("private response", caught.exception.detail)
        self.assertEqual(self.generate.await_count, 4)

    async def test_hydrogen_still_fails_over_to_helium(self):
        os.environ["GEMINI_MODEL"] = app.DEFAULT_MODEL
        self.generate.side_effect = [app.httpx2.ReadTimeout("timed out"), self.success]
        result = await self.chat()
        self.assertEqual(result["model"], app.HELIUM_MODEL)

    async def test_stalled_primary_is_cancelled(self):
        cancelled = asyncio.Event()

        async def generate(**kwargs):
            if kwargs["model"] == app.FLASH_LITE_MODEL:
                try:
                    await asyncio.Future()
                finally:
                    cancelled.set()
            return self.success

        self.generate.side_effect = generate
        with patch.object(app, "TEXT_PRIMARY_SECONDS", 0.02):
            result = await self.chat()
        self.assertTrue(cancelled.is_set())
        self.assertEqual(result["model"], app.DEFAULT_MODEL)

    async def test_total_deadline_cancels_backup(self):
        async def generate(**kwargs):
            if kwargs["model"] == app.FLASH_LITE_MODEL:
                raise failure(503)
            await asyncio.Future()

        self.generate.side_effect = generate
        with patch.object(app, "TEXT_TIMEOUT_SECONDS", 0.5), self.assertRaises(app.HTTPException) as caught:
            await self.chat()
        self.assertEqual(caught.exception.status_code, 504)
        self.assertEqual(self.generate.await_count, 4)

    async def test_no_switch_on_quota_or_auth_errors(self):
        for status in (401, 403, 429):
            self.generate.reset_mock()
            self.generate.side_effect = failure(status)
            with self.assertRaises(app.HTTPException) as caught:
                await self.chat()
            self.assertNotIn("private response", caught.exception.detail)
            self.assertEqual(self.generate.await_count, 1)

    async def test_visualisation_still_uses_schema(self):
        self.payload.preferVisualisation = True
        self.generate.return_value = SimpleNamespace(
            candidates=[], text='{"reply":"Example","visualisation":null}')
        self.assertEqual((await self.chat())["reply"], "Example")
        self.assertIsNotNone(self.generate.await_args.kwargs["config"].response_schema)
