import os
import tempfile
import unittest
from pathlib import Path

database = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
database.close()
os.environ["DATABASE_PATH"] = database.name
os.environ.pop("DATABASE_URL", None)
os.environ["JWT_SECRET"] = "test-secret"

from fastapi.testclient import TestClient

from app.main import app


class RegistrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.context = TestClient(app)
        cls.client = cls.context.__enter__()

    @classmethod
    def tearDownClass(cls):
        cls.context.__exit__(None, None, None)
        Path(database.name).unlink(missing_ok=True)

    def test_registration_requires_email(self):
        invalid = self.client.post(
            "/auth/register",
            json={"username": "not-an-email", "password": "password123"},
        )
        self.assertEqual(invalid.status_code, 422)

    def test_email_login_is_case_insensitive(self):
        registered = self.client.post(
            "/auth/register",
            json={
                "username": "Student.One@example.com",
                "password": "password123",
                "display_name": "學生一",
            },
        )
        self.assertEqual(registered.status_code, 200)

        login = self.client.post(
            "/auth/login",
            json={
                "username": "student.one@EXAMPLE.COM",
                "password": "password123",
            },
        )
        self.assertEqual(login.status_code, 200)


if __name__ == "__main__":
    unittest.main()
