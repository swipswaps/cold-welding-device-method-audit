#!/usr/bin/env python3
"""Initialize SQLite audit DB and export static JSON snapshot for GitHub Pages.

Verified references:
- Kou, S. (2003). Welding Metallurgy (2nd ed.). ISBN: 0-471-43491-4.
  https://dl.ojocv.gov.et/admin_/book/Welding%20Metallurgy%20Second%20Edition%20By%20Sindo%20Kou.pdf
- Kou, S. (2020). Welding Metallurgy (3rd ed.). ISBN: 978-1-119-52481-6.
  https://www.abebooks.com/Welding-Metallurgy-Kou-Sindo-Wiley/32238863283/bd
- Messler, R. W. Jr. (2004). Principles of Welding. ISBN: 978-0-471-25376-1.
  https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf
- TWI Solid State Welding Guide:
  https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding
- GitHub Pages REST API:
  https://docs.github.com/rest/pages/pages
"""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DB_PATH = ROOT_DIR / "data" / "audit_evidence.sqlite"
STATIC_JSON_PATH = ROOT_DIR / "web" / "audit_data.json"

SCHEMA_SQL = """
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS sources (
    source_id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    citation_type TEXT NOT NULL CHECK (citation_type IN ('HTTP', 'ISBN')),
    locator TEXT NOT NULL,
    url TEXT NOT NULL,
    audit_note TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS method_evaluations (
    method_id TEXT PRIMARY KEY,
    method_name TEXT NOT NULL,
    thermal_regime TEXT NOT NULL,
    oxide_rupture_mechanism TEXT NOT NULL,
    joint_efficacy_score REAL NOT NULL,
    process_control_score REAL NOT NULL,
    evidence_summary TEXT NOT NULL,
    source_id TEXT NOT NULL REFERENCES sources(source_id)
);

CREATE TABLE IF NOT EXISTS video_audit_claims (
    claim_id INTEGER PRIMARY KEY AUTOINCREMENT,
    video_url TEXT NOT NULL,
    topic_area TEXT NOT NULL,
    audit_verdict TEXT NOT NULL,
    required_verification TEXT NOT NULL,
    confidence_weight REAL NOT NULL,
    source_id TEXT NOT NULL REFERENCES sources(source_id)
);
"""

SOURCES_SEED = [
    (
        "src_kou_2e",
        "Welding Metallurgy (2nd ed., Sindo Kou)",
        "ISBN",
        "0-471-43491-4",
        "https://dl.ojocv.gov.et/admin_/book/Welding%20Metallurgy%20Second%20Edition%20By%20Sindo%20Kou.pdf",
        "Metallurgical solid-state bonding, interfacial bonding, and joint evaluation principles.",
    ),
    (
        "src_kou_3e",
        "Welding Metallurgy (3rd ed., Sindo Kou)",
        "ISBN",
        "978-1-119-52481-6",
        "https://www.abebooks.com/Welding-Metallurgy-Kou-Sindo-Wiley/32238863283/bd",
        "Updated reference coverage for welding metallurgy and weld integrity.",
    ),
    (
        "src_messler",
        "Principles of Welding (R. W. Messler Jr.)",
        "ISBN",
        "978-0-471-25376-1",
        "https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf",
        "Covers cold welding deformation mechanics and surface oxide film disruption.",
    ),
    (
        "src_twi_solid_state",
        "What is Solid State Welding? (TWI)",
        "HTTP",
        "TWI-SOLID-STATE",
        "https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding",
        "Explains solid-state joining below base-metal melting points and surface preparation requirements.",
    ),
    (
        "src_gh_pages_api",
        "GitHub REST API: Pages",
        "HTTP",
        "GH-REST-PAGES",
        "https://docs.github.com/rest/pages/pages",
        "Official specification for configuring workflow-based GitHub Pages deployments.",
    ),
]

METHODS_SEED = [
    (
        "cold_pressure_spd",
        "Cold Pressure Welding (SPD)",
        "Near-ambient / below recrystallization",
        "Plastic deformation fractures surface oxide films to expose virgin metal.",
        0.78,
        0.72,
        "Requires clean ductile surfaces and sufficient compressive strain.",
        "src_messler",
    ),
    (
        "budget_box_unverified",
        "69 EUR Box Device (Video Audit Subject)",
        "Uncharacterized in video telemetry",
        "Requires instrumented load/displacement, surface prep log, and electrical/mechanical tests.",
        0.35,
        0.30,
        "Needs quantitative lap-shear/peel strength and contact-resistance verification.",
        "src_twi_solid_state",
    ),
    (
        "solid_state_diffusion",
        "Solid-State Diffusion / Pressure Bonding",
        "Sub-melting solid-state regime",
        "Controlled pressure and time/temperature promote atomic interdiffusion.",
        0.86,
        0.84,
        "Strong solid-state joints when oxide barriers and surface cleanliness are controlled.",
        "src_kou_2e",
    ),
    (
        "fusion_arc_laser",
        "Fusion Welding (Arc / Beam)",
        "Above liquidus / localized melting",
        "Localized melting coalesces base/filler metal with thermal HAZ trade-offs.",
        0.90,
        0.82,
        "High joint strength across geometries, balanced against thermal distortion and HAZ changes.",
        "src_kou_3e",
    ),
]

CLAIMS_SEED = [
    (
        "https://www.youtube.com/watch?v=M2Xh4jekJ6Y",
        "Device Efficacy vs. Marketing Claim",
        "Needs Quantitative Mechanical & Electrical Controls",
        "Measure lap-shear/peel strength, surface oxide removal, and contact resistance.",
        0.90,
        "src_messler",
    ),
    (
        "https://www.youtube.com/watch?v=M2Xh4jekJ6Y",
        "Method Transparency",
        "Separate Joining Physics from Hardware Packaging",
        "Document workpiece alloy, surface preparation, clamping force, and failure mode.",
        0.88,
        "src_kou_2e",
    ),
]


def query_payload_from_db(db_path: Path) -> dict:
    with sqlite3.connect(db_path) as conn:
        conn.row_factory = sqlite3.Row
        sources = [dict(r) for r in conn.execute("SELECT * FROM sources ORDER BY source_id")]
        methods = [
            dict(r)
            for r in conn.execute(
                """
                SELECT m.*, s.title AS source_title, s.citation_type, s.locator, s.url AS source_url
                FROM method_evaluations m
                JOIN sources s ON m.source_id = s.source_id
                ORDER BY m.joint_efficacy_score DESC
                """
            )
        ]
        claims = [
            dict(r)
            for r in conn.execute(
                """
                SELECT c.*, s.title AS source_title, s.citation_type, s.locator, s.url AS source_url
                FROM video_audit_claims c
                JOIN sources s ON c.source_id = s.source_id
                ORDER BY c.claim_id ASC
                """
            )
        ]
    return {"sources": sources, "methods": methods, "claims": claims}


def init_db(db_path: Path = DB_PATH, json_path: Path = STATIC_JSON_PATH) -> Path:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    json_path.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(db_path) as conn:
        conn.executescript(SCHEMA_SQL)
        conn.executemany(
            """
            INSERT OR REPLACE INTO sources
                (source_id, title, citation_type, locator, url, audit_note)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            SOURCES_SEED,
        )
        conn.executemany(
            """
            INSERT OR REPLACE INTO method_evaluations
                (method_id, method_name, thermal_regime, oxide_rupture_mechanism,
                 joint_efficacy_score, process_control_score, evidence_summary, source_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            METHODS_SEED,
        )
        conn.execute("DELETE FROM video_audit_claims")
        conn.execute("DELETE FROM sqlite_sequence WHERE name='video_audit_claims'")
        conn.executemany(
            """
            INSERT INTO video_audit_claims
                (video_url, topic_area, audit_verdict, required_verification,
                 confidence_weight, source_id)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            CLAIMS_SEED,
        )
        conn.commit()

    payload = query_payload_from_db(db_path)
    json_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    return db_path


def main() -> None:
    path = init_db()
    with sqlite3.connect(path) as conn:
        counts = {
            "sources": conn.execute("SELECT COUNT(*) FROM sources").fetchone()[0],
            "method_evaluations": conn.execute("SELECT COUNT(*) FROM method_evaluations").fetchone()[0],
            "video_audit_claims": conn.execute("SELECT COUNT(*) FROM video_audit_claims").fetchone()[0],
        }
    print(json.dumps({"database": str(path), "json_export": str(STATIC_JSON_PATH), "counts": counts}, indent=2))


if __name__ == "__main__":
    main()
