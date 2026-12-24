"""
End-to-End Local Smoke Test Suite for JEE Genius AI Backend.

Runs against an isolated temporary SQLite database using FastAPI TestClient
and mocks external Gemini HTTP calls so it never consumes API quota.
"""

import hashlib
import hmac
import json
import os
import shutil
import sys
import tempfile
from unittest.mock import patch

# Ensure backend root and .venv site-packages are importable regardless of cwd
TESTS_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(TESTS_DIR)
VENV_SITE_PACKAGES = os.path.join(BACKEND_DIR, ".venv", "Lib", "site-packages")

if os.path.isdir(VENV_SITE_PACKAGES) and VENV_SITE_PACKAGES not in sys.path:
    sys.path.insert(0, VENV_SITE_PACKAGES)
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)


def run_smoke_tests() -> None:
    tmp_dir = tempfile.mkdtemp(prefix="jee_genius_smoke_")
    db_path = os.path.join(tmp_dir, "smoke_test.db")

    # Configure isolated environment before importing app/database
    os.environ["DATABASE_URL"] = f"sqlite:///{db_path.replace(os.sep, '/')}"
    os.environ["JWT_SECRET"] = "smoke_test_jwt_secret_key_for_local_ci_2026"
    os.environ["RAZORPAY_KEY_ID"] = os.environ.get("RAZORPAY_KEY_ID") or "rzp_test_smoke_id"
    os.environ["RAZORPAY_KEY_SECRET"] = os.environ.get("RAZORPAY_KEY_SECRET") or "smoke_test_razorpay_secret"

    try:
        from fastapi.testclient import TestClient
        import main as backend_main
        import routers.ai as ai_router
        import routers.payments as payments_router

        # Ensure payments router uses the configured test secret even if imported earlier
        payments_router.RAZORPAY_KEY_SECRET = os.environ["RAZORPAY_KEY_SECRET"]

        def fake_call_gemini_api(prompt, system_instruction=None, max_tokens=2048, is_json=False, use_search=False):
            if is_json:
                return json.dumps({
                    "title": "Rotational Mechanics",
                    "branches": [
                        {
                            "name": "Torque & Angular Momentum",
                            "color": "#6366f1",
                            "nodes": ["tau = r x F", "L = I * omega", "Conservation of L"]
                        }
                    ]
                })
            if max_tokens <= 1024:
                return (
                    "**Free Preview:** Newton's Second Law states $\\vec{F} = m\\vec{a}$.\n\n"
                    "Upgrade to **JEE Genius Pro** to unlock full step-by-step JEE Advanced derivations!"
                )
            return (
                "**Masterclass Derivation:** Starting from $\\vec{F} = \\frac{d\\vec{p}}{dt}$, "
                "for constant mass $m$, $\\vec{F} = m\\vec{a}$..."
            )

        with patch.object(ai_router, "call_gemini_api", side_effect=fake_call_gemini_api):
            client = TestClient(backend_main.app)

            # 1. Health check
            r = client.get("/api/health")
            assert r.status_code == 200, f"Health check failed: {r.status_code} {r.text}"
            health = r.json()
            assert health.get("status") in ("ok", "healthy"), f"Unexpected health payload: {health}"
            print("[PASS] 1. GET /api/health")

            # 2. Auth: Register, Login, Me, OTP
            test_email = "smoke.student@jeegenius.in"
            test_password = "StrongPassword123!"
            r = client.post("/api/auth/register", json={
                "name": "Smoke Student",
                "email": test_email,
                "password": test_password,
                "targetExam": "JEE Main & Advanced",
                "targetYear": "2026",
            })
            assert r.status_code in (200, 201), f"Register failed: {r.status_code} {r.text}"
            reg_data = r.json()
            token = reg_data.get("token") or reg_data.get("access_token")
            assert token, f"Missing token in register response: {reg_data}"

            r = client.post("/api/auth/login", json={"email": test_email, "password": test_password})
            assert r.status_code == 200, f"Login failed: {r.status_code} {r.text}"
            token = r.json().get("token") or r.json().get("access_token")
            headers = {"Authorization": f"Bearer {token}"}

            r = client.get("/api/auth/me", headers=headers)
            assert r.status_code == 200, f"/api/auth/me failed: {r.status_code} {r.text}"
            assert r.json()["user"]["email"] == test_email
            assert r.json()["user"]["plan"] == "free"

            r = client.post("/api/auth/send-otp", json={"email": test_email, "purpose": "verify"})
            assert r.status_code == 200 and r.json().get("success") is True
            r_bad_otp = client.post("/api/auth/verify-otp", json={"email": test_email, "otp": "000000"})
            assert r_bad_otp.status_code == 400
            print("[PASS] 2. Auth register / login / me / OTP")

            # 3. AI Tier Enforcement & Mindmap JSON
            for i in range(1, 6):
                r = client.post("/api/ai/generate", headers=headers, json={
                    "prompt": f"Explain kinematics equation number {i}",
                    "type": "chat",
                })
                assert r.status_code == 200, f"Free AI query #{i} failed: {r.status_code} {r.text}"
                data = r.json()
                assert data.get("queriesUsed") == i, f"Expected queriesUsed={i}, got {data.get('queriesUsed')}"

            # 6th distinct live query for free user must be blocked with 403
            r_limit = client.post("/api/ai/generate", headers=headers, json={
                "prompt": "Explain sixth distinct topic thermodynamics",
                "type": "chat",
            })
            assert r_limit.status_code == 403, f"Expected 403 on 6th free query, got {r_limit.status_code}"

            # Cache hit on previously asked query still returns 200 without burning quota
            r_cache = client.post("/api/ai/generate", headers=headers, json={
                "prompt": "Explain kinematics equation number 1",
                "type": "chat",
            })
            assert r_cache.status_code == 200, f"Cache hit failed: {r_cache.status_code}"

            # Daily challenge endpoint
            r_dc = client.get("/api/ai/daily-challenge", headers=headers)
            assert r_dc.status_code == 200, f"Daily challenge failed: {r_dc.status_code}"
            print("[PASS] 3. AI tier quota (5/day), cache hit, daily challenge")

            # 4. Analytics: save-score, pyq-attempt, performance
            r = client.post("/api/analytics/save-score", headers=headers, json={
                "subject": "Physics",
                "chapter": "Kinematics",
                "score": 80,
                "total": 100,
            })
            assert r.status_code == 200, f"save-score failed: {r.status_code} {r.text}"

            r = client.post("/api/analytics/pyq-attempt", headers=headers, json={
                "subject": "Chemistry",
                "chapter": "Mole Concept",
                "year": "2024",
                "questionId": "pyq_smoke_1",
                "isCorrect": True,
                "timeSpentSeconds": 45,
            })
            assert r.status_code == 200, f"pyq-attempt failed: {r.status_code} {r.text}"

            r = client.get("/api/analytics/performance", headers=headers)
            assert r.status_code == 200, f"performance failed: {r.status_code} {r.text}"
            print("[PASS] 4. Analytics save-score / pyq-attempt / performance")

            # 5. Notes CRUD
            r = client.post("/api/notes", headers=headers, json={
                "title": "Smoke Test Note",
                "content": "E = mc^2",
                "subject": "Physics",
                "tags": "relativity,formula",
                "isPinned": True,
            })
            assert r.status_code == 200, f"Create note failed: {r.status_code} {r.text}"
            note_id = r.json()["id"]

            r = client.get("/api/notes", headers=headers)
            assert r.status_code == 200 and any(n["id"] == note_id for n in r.json())

            r = client.put(f"/api/notes/{note_id}", headers=headers, json={"title": "Updated Smoke Note"})
            assert r.status_code == 200 and r.json()["title"] == "Updated Smoke Note"

            r = client.delete(f"/api/notes/{note_id}", headers=headers)
            assert r.status_code == 200
            print("[PASS] 5. Notes CRUD (create / list / update / delete)")

            # 6. System, NCERT, Marketplace
            assert client.get("/api/system/notifications", headers=headers).status_code == 200
            assert client.get("/api/ncert/books", headers=headers).status_code == 200
            assert client.get("/api/marketplace", headers=headers).status_code == 200
            print("[PASS] 6. System notifications / NCERT books / Marketplace")

            # 7. Payments: reject invalid signature, accept valid HMAC signature, check invoice
            r_bad_pay = client.post("/api/payments/verify", headers=headers, json={
                "razorpay_order_id": "order_smoke_123",
                "razorpay_payment_id": "pay_smoke_456",
                "razorpay_signature": "invalid_signature",
                "plan": "pro",
            })
            assert r_bad_pay.status_code == 400, f"Expected 400 for invalid signature, got {r_bad_pay.status_code}"

            order_id = "order_smoke_123"
            payment_id = "pay_smoke_456"
            valid_sig = hmac.new(
                os.environ["RAZORPAY_KEY_SECRET"].encode("utf-8"),
                f"{order_id}|{payment_id}".encode("utf-8"),
                hashlib.sha256,
            ).hexdigest()

            r_good_pay = client.post("/api/payments/verify", headers=headers, json={
                "razorpay_order_id": order_id,
                "razorpay_payment_id": payment_id,
                "razorpay_signature": valid_sig,
                "plan": "pro",
            })
            assert r_good_pay.status_code == 200, f"Valid payment verify failed: {r_good_pay.status_code} {r_good_pay.text}"
            assert r_good_pay.json()["user"]["plan"] == "pro"

            r_inv = client.get("/api/payments/invoices", headers=headers)
            assert r_inv.status_code == 200 and len(r_inv.json().get("invoices", [])) >= 1

            # Pro user can now generate mindmap JSON without hitting the 5/day limit
            r_mindmap = client.post("/api/ai/generate", headers=headers, json={
                "prompt": "Rotational Mechanics",
                "type": "mindmap",
            })
            assert r_mindmap.status_code == 200, f"Pro mindmap failed: {r_mindmap.status_code} {r_mindmap.text}"
            parsed_mm = json.loads(r_mindmap.json()["response"])
            assert "branches" in parsed_mm
            print("[PASS] 7. Payments HMAC verify / GST invoice / Pro AI unlock")

            # 8. Account Deletion (Play Store / App Store compliance)
            r_del = client.delete("/api/auth/delete-account", headers=headers)
            assert r_del.status_code == 200 and r_del.json().get("success") is True
            r_after_del = client.get("/api/auth/me", headers=headers)
            assert r_after_del.status_code == 401
            print("[PASS] 8. DELETE /api/auth/delete-account")

        print("\nALL SMOKE TESTS PASSED SUCCESSFULLY.")
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


if __name__ == "__main__":
    run_smoke_tests()
