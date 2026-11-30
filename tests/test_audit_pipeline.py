"""Tests for SQLite schema, verified citations, and HTTP /api/audit endpoint.

Verified references:
- Messler, R. W. Jr. (2004). Principles of Welding. ISBN: 978-0-471-25376-1.
  https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf
- Cold Welding Physics & Oxide Rupture Reference:
  https://www.weldfabworld.com/cold-welding/
"""

from __future__ import annotations

import json
import sqlite3
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from init_audit_db import init_db  # noqa: E402
from serve_explainer import query_audit_payload  # noqa: E402


def test_sqlite_and_api_roundtrip(tmp_path: Path) -> None:
    db_file = tmp_path / "test_audit.sqlite"
    init_db(db_file)

    with sqlite3.connect(db_file) as conn:
        source_count = conn.execute("SELECT COUNT(*) FROM sources").fetchone()[0]
        method_count = conn.execute("SELECT COUNT(*) FROM method_evaluations").fetchone()[0]
        claim_count = conn.execute("SELECT COUNT(*) FROM video_audit_claims").fetchone()[0]

    assert source_count >= 5
    assert method_count >= 4
    assert claim_count >= 3

    payload = query_audit_payload(db_file)
    assert len(payload["sources"]) == source_count
    for src in payload["sources"]:
        assert src["citation_type"] in ("HTTP", "ISBN")
        assert src["url"].startswith("https://")
        assert len(src["locator"].strip()) > 0

    proc = subprocess.Popen(
        [sys.executable, str(ROOT / "scripts" / "serve_explainer.py"), "--port", "18089"],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    time.sleep(1.2)
    try:
        with urllib.request.urlopen("http://127.0.0.1:18089/api/audit", timeout=5) as resp:
            assert resp.status == 200
            data = json.loads(resp.read().decode("utf-8"))
            assert "methods" in data and "sources" in data and "claims" in data
    finally:
        proc.terminate()
        out, err = proc.communicate(timeout=5)
        assert isinstance(out, str)
        assert isinstance(err, str)
