"""In-memory sliding-window rate limiter (per process). Use a shared store such as Redis when
running several API processes."""
from __future__ import annotations

import threading
import time
from collections import defaultdict, deque


class RateLimiter:
    def __init__(self, limit: int, window_seconds: float):
        self.limit, self.window = limit, window_seconds
        self.hits: dict[str, deque] = defaultdict(deque)
        self.lock = threading.Lock()

    def check(self, key: str) -> float:
        """Record a hit. Returns 0 if allowed, otherwise seconds until the next attempt is allowed."""
        now = time.monotonic()
        with self.lock:
            q = self.hits[key]
            while q and now - q[0] > self.window:
                q.popleft()
            if len(q) >= self.limit:
                return self.window - (now - q[0])
            q.append(now)
            return 0.0

    def retry_after(self, key: str) -> float:
        """Seconds until `key` may try again (0 if not blocked); does not record a hit."""
        now = time.monotonic()
        with self.lock:
            q = self.hits.get(key)
            if not q:
                return 0.0
            while q and now - q[0] > self.window:
                q.popleft()
            return self.window - (now - q[0]) if len(q) >= self.limit else 0.0

    def hit(self, key: str) -> None:
        with self.lock:
            self.hits[key].append(time.monotonic())

    def reset(self, key: str) -> None:
        with self.lock:
            self.hits.pop(key, None)
