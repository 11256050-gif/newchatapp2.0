import os
import tempfile
import unittest
from pathlib import Path

database = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
database.close()
os.environ["DATABASE_PATH"] = database.name
os.environ["JWT_SECRET"] = "test-secret"

from fastapi.testclient import TestClient

from app.main import app


class FriendshipMessageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.context = TestClient(app)
        cls.client = cls.context.__enter__()

        cls.alice = cls.register_and_login("friend-test-alice@example.com")
        cls.bob = cls.register_and_login("friend-test-bob@example.com")
        cls.charlie = cls.register_and_login("friend-test-charlie@example.com")

    @classmethod
    def tearDownClass(cls):
        cls.context.__exit__(None, None, None)
        Path(database.name).unlink(missing_ok=True)

    @classmethod
    def register_and_login(cls, username: str):
        password = "password123"
        registered = cls.client.post(
            "/auth/register",
            json={
                "username": username,
                "password": password,
                "display_name": f"{username} 的顯示名稱",
            },
        )
        if registered.status_code != 200:
            raise AssertionError(registered.text)

        logged_in = cls.client.post(
            "/auth/login",
            json={"username": username, "password": password},
        )
        if logged_in.status_code != 200:
            raise AssertionError(logged_in.text)
        return logged_in.json()

    @staticmethod
    def headers(session: dict):
        return {"Authorization": f"Bearer {session['access_token']}"}

    def test_friendship_and_messages_are_visible_to_both_users(self):
        alice_user = self.alice["user"]
        bob_user = self.bob["user"]
        charlie_user = self.charlie["user"]
        avatar = "data:image/jpeg;base64,dGVzdC1hdmF0YXI="

        updated = self.client.put(
            f"/users/{bob_user['id']}",
            headers=self.headers(self.bob),
            json={"name": "老吉", "birthday": None, "avatar_url": avatar},
        )
        self.assertEqual(updated.status_code, 200)

        added = self.client.post(
            f"/users/{alice_user['id']}/friends",
            headers=self.headers(self.alice),
            json={"friend_id": bob_user["username"]},
        )
        self.assertEqual(added.status_code, 200)
        added_charlie = self.client.post(
            f"/users/{alice_user['id']}/friends",
            headers=self.headers(self.alice),
            json={"friend_id": charlie_user["username"]},
        )
        self.assertEqual(added_charlie.status_code, 200)

        alice_friends = self.client.get(
            f"/users/{alice_user['id']}/friends",
            headers=self.headers(self.alice),
        )
        bob_friends = self.client.get(
            f"/users/{bob_user['id']}/friends",
            headers=self.headers(self.bob),
        )
        bob_as_seen_by_alice = next(
            friend
            for friend in alice_friends.json()
            if friend["id"] == bob_user["id"]
        )
        self.assertEqual(bob_as_seen_by_alice["name"], "老吉")
        self.assertEqual(bob_as_seen_by_alice["avatar_url"], avatar)
        self.assertIn(alice_user["id"], [friend["id"] for friend in bob_friends.json()])

        sent = self.client.post(
            f"/chats/{alice_user['id']}/{bob_user['id']}/messages",
            headers=self.headers(self.alice),
            json={"text": "雙方都應該看得到"},
        )
        self.assertEqual(sent.status_code, 200)
        sent_to_charlie = self.client.post(
            f"/chats/{alice_user['id']}/{charlie_user['id']}/messages",
            headers=self.headers(self.alice),
            json={"text": "這是另一個獨立聊天室"},
        )
        self.assertEqual(sent_to_charlie.status_code, 200)

        for session, user, friend in (
            (self.alice, alice_user, bob_user),
            (self.bob, bob_user, alice_user),
        ):
            messages = self.client.get(
                f"/chats/{user['id']}/{friend['id']}/messages",
                headers=self.headers(session),
            )
            self.assertEqual(messages.status_code, 200)
            self.assertEqual(
                [message["text"] for message in messages.json()],
                ["雙方都應該看得到"],
            )

        chats = self.client.get(
            f"/users/{alice_user['id']}/chats",
            headers=self.headers(self.alice),
        )
        self.assertEqual(chats.status_code, 200)
        summaries = {
            item["friend"]["id"]: item
            for item in chats.json()
        }
        self.assertEqual(
            summaries[bob_user["id"]]["last_message"]["text"],
            "雙方都應該看得到",
        )
        self.assertEqual(
            summaries[charlie_user["id"]]["last_message"]["text"],
            "這是另一個獨立聊天室",
        )
        self.assertTrue(summaries[bob_user["id"]]["last_time"])
        self.assertTrue(summaries[charlie_user["id"]]["last_time"])


if __name__ == "__main__":
    unittest.main()
