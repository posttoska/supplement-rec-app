"""Argon2id password hashing + verification.

argon2-cffi's PasswordHasher uses sensible defaults (memory_cost=64 MiB,
time_cost=3, parallelism=4 as of v23.x). Salt is generated per-hash and
encoded into the returned string. We don't need to manage salts ourselves.
"""

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError

_hasher = PasswordHasher()


def hash_password(plaintext: str) -> str:
    """Returns a self-contained argon2id hash string (~100 chars) safe to store."""
    return _hasher.hash(plaintext)


def verify_password(stored_hash: str, plaintext: str) -> bool:
    """True iff `plaintext` matches `stored_hash`. Returns False on any mismatch
    or malformed hash — callers should never branch on the exception types.
    """
    try:
        return _hasher.verify(stored_hash, plaintext)
    except (VerifyMismatchError, InvalidHashError):
        return False
