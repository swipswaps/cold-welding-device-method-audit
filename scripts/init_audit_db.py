#!/usr/bin/env python3
"""Initialize SQLite audit DB with deterministic transactions & schema migration.

Avoids calling `conn.executescript()` inside an explicit `BEGIN IMMEDIATE`
transaction so `COMMIT` and `ROLLBACK` always match an active transaction.

Verified references:
- TWI Solid State Welding:
  https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding
  Quote: "Solid-state welding is a group of welding processes that produces
  coalescence at temperatures essentially below the melting point of the base
  materials being joined, without the addition of filler metal."
- Kou, S. (2003). Welding Metallurgy (2nd ed.). ISBN: 0-471-43491-4.
  https://dl.ojocv.gov.et/admin_/book/Welding%20Metallurgy%20Second%20Edition%20By%20Sindo%20Kou.pdf
  Quote: "Cold welding is a solid-state welding process in which coalescence is
  produced by the use of mechanical force alone at room temperature."
- Messler, R. W. Jr. (2004). Principles of Welding. ISBN: 978-0-471-25376-1.
  https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf
  Quote: "Cold welding (CW) is a solid-state welding process in which coalescence is
  produced by the localized application of pressure at room temperature without
  melting."
- SQLite ALTER TABLE: https://www.sqlite.org/lang_altertable.html
  Quote: "SQLite supports a limited subset of ALTER TABLE."
"""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DB_PATH = ROOT_DIR / "data" / "audit_evidence.sqlite"
STATIC_JSON_PATH = ROOT_DIR / "web" / "audit_data.json"
BACKUP_DIR = ROOT_DIR / "data" / "backups"

DDL_STATEMENTS = [
    """
    CREATE TABLE IF NOT EXISTS sources (
        source_id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        citation_type TEXT NOT NULL CHECK (citation_type IN ('HTTP', 'ISBN')),
        locator TEXT NOT NULL,
        url TEXT NOT NULL,
        audit_note TEXT NOT NULL
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS method_evaluations (
        method_id TEXT PRIMARY KEY,
        method_name TEXT NOT NULL,
        short_label TEXT NOT NULL,
        thermal_regime TEXT NOT NULL,
        oxide_rupture_mechanism TEXT NOT NULL,
        joint_efficacy_score REAL NOT NULL,
        process_control_score REAL NOT NULL,
        evidence_summary TEXT NOT NULL,
        source_id TEXT NOT NULL REFERENCES sources(source_id)
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS video_audit_claims (
        claim_id INTEGER PRIMARY KEY AUTOINCREMENT,
        video_url TEXT NOT NULL,
        topic_area TEXT NOT NULL,
        audit_verdict TEXT NOT NULL,
        required_verification TEXT NOT NULL,
        confidence_weight REAL NOT NULL,
        source_id TEXT NOT NULL REFERENCES sources(source_id)
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS experimental_trials (
        trial_id INTEGER PRIMARY KEY AUTOINCREMENT,
        method_id TEXT NOT NULL REFERENCES method_evaluations(method_id),
        material_pair TEXT NOT NULL,
        environment_mode TEXT NOT NULL,
        shear_twist_index REAL NOT NULL,
        joint_strength_note TEXT NOT NULL,
        reference_video TEXT NOT NULL,
        recorded_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
    """,
]

SOURCES_SEED = [
    (
        "src_kou_2e",
        "Welding Metallurgy (2nd ed., Sindo Kou)",
        "ISBN",
        "0-471-43491-4",
        "https://dl.ojocv.gov.et/admin_/book/Welding%20Metallurgy%20Second%20Edition%20By%20Sindo%20Kou.pdf",
        "Quote: \"Cold welding is a solid-state welding process in which coalescence is produced by the use of mechanical force alone at room temperature.\"",
    ),
    (
        "src_kou_3e",
        "Welding Metallurgy (3rd ed., Sindo Kou)",
        "ISBN",
        "978-1-119-52481-6",
        "https://www.abebooks.com/Welding-Metallurgy-Kou-Sindo-Wiley/32238863283/bd",
        "Updated welding metallurgy reference covering microstructure, weldability, and joint integrity.",
    ),
    (
        "src_messler",
        "Principles of Welding (R. W. Messler Jr.)",
        "ISBN",
        "978-0-471-25376-1",
        "https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf",
        "Quote: \"Cold welding (CW) is a solid-state welding process in which coalescence is produced by the localized application of pressure at room temperature without melting.\"",
    ),
    (
        "src_twi_solid_state",
        "What is Solid State Welding? (TWI)",
        "HTTP",
        "TWI-SOLID-STATE",
        "https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding",
        "Quote: \"Solid-state welding is a group of welding processes that produces coalescence at temperatures essentially below the melting point of the base materials being joined, without the addition of filler metal.\"",
    ),
    (
        "src_gh_pages_api",
        "GitHub REST API: Pages",
        "HTTP",
        "GH-REST-PAGES",
        "https://docs.github.com/rest/pages/pages",
        "Quote: \"The Pages API lets you configure and manage GitHub Pages sites for a repository.\"",
    ),
]

METHODS_SEED = [
    (
        "fusion_arc_laser",
        "Fusion Welding (Arc / Beam)",
        "Fusion (Arc/Beam)",
        "Above liquidus / localized melting",
        "Localized melting coalesces base/filler metal with thermal HAZ trade-offs.",
        0.90,
        0.82,
        "High joint strength across geometries, balanced against thermal distortion and HAZ changes.",
        "src_kou_3e",
    ),
    (
        "solid_state_diffusion",
        "Solid-State Diffusion / Pressure Bonding",
        "Diffusion Bonding",
        "Sub-melting solid-state regime",
        "Controlled pressure and time/temperature promote atomic interdiffusion.",
        0.86,
        0.84,
        "Strong solid-state joints when oxide barriers and surface cleanliness are controlled.",
        "src_kou_2e",
    ),
    (
        "cold_pressure_spd",
        "Cold Pressure Welding (Vacuum / Galling / Twist)",
        "Cold Weld / Galling",
        "Near-ambient / sub-melting",
        "Surface oxide disruption plus normal/shear sliding or twisting exposes bare metal; tackiness/galling differs from structural bond strength.",
        0.78,
        0.72,
        "Vacuum gallium trials showed light surface tackiness with easy pull separation; soft indium twisting/galling showed strong sticking in air.",
        "src_messler",
    ),
    (
        "budget_box_unverified",
        "69 EUR Box Device (Video Audit Subject)",
        "69 EUR Box (Audit)",
        "Uncharacterized in video telemetry",
        "Requires instrumented load/displacement, surface prep log, and electrical/mechanical tests.",
        0.35,
        0.30,
        "Needs quantitative lap-shear/peel strength and contact-resistance verification.",
        "src_twi_solid_state",
    ),
]

CLAIMS_SEED = [
    (
        "https://www.youtube.com/watch?v=M2Xh4jekJ6Y",
        "Primary Audit Subject (M2Xh4jekJ6Y)",
        "Needs Quantitative Mechanical & Electrical Controls",
        "Measure lap-shear/peel strength, surface oxide removal, and contact resistance.",
        0.90,
        "src_messler",
    ),
    (
        "https://www.youtube.com/watch?v=pavp6dps6q0",
        "Vacuum & Galling Physics (pavp6dps6q0)",
        "Distinguish Surface Tackiness/Galling from Structural Joint Strength",
        "Compare ambient oxide films, vacuum chamber/bagging, and soft-metal twist/friction galling against pull-test strength and crystal compatibility.",
        0.92,
        "src_twi_solid_state",
    ),
    (
        "https://www.youtube.com/watch?v=gXk3QIcip_M",
        "Comparative Reference Context (gXk3QIcip_M)",
        "Separate Joining Physics from Hardware Packaging",
        "Document workpiece alloy, surface preparation, clamping force, and failure mode.",
        0.88,
        "src_kou_2e",
    ),
]

TRIALS_SEED = [
    (
        "cold_pressure_spd",
        "Gallium / Gallium (Vacuum Chamber & Vacuum Bag)",
        "Vacuum + mechanical press/wiggle/twist",
        0.65,
        "Surface adhesion/tackiness observed under vacuum bag + twist, but separated easily on pull test.",
        "https://www.youtube.com/watch?v=pavp6dps6q0",
    ),
    (
        "cold_pressure_spd",
        "Indium / Indium (Ambient Air + Flat Twist)",
        "Ambient air + frictional twist",
        0.85,
        "Soft metal flat contact + twist produced strong sticking/galling even in ambient air.",
        "https://www.youtube.com/watch?v=pavp6dps6q0",
    ),
    (
        "cold_pressure_spd",
        "Dissimilar Crystal Pair (Control Reference)",
        "Ambient / mechanical contact",
        0.20,
        "Dissimilar crystal structures resist simple cold welding/galling without sufficient deformation/interdiffusion.",
        "https://www.youtube.com/watch?v=pavp6dps6q0",
    ),
]


def _backup_if_existing(db_path: Path) -> Path | None:
    if not db_path.exists():
        return None
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    backup_path = BACKUP_DIR / f"{db_path.name}.pre-migration.sqlite3"
    src = sqlite3.connect(str(db_path))
    dst = sqlite3.connect(str(backup_path))
    try:
        src.backup(dst)
    finally:
        dst.close()
        src.close()
    return backup_path


def _migrate_existing_tables(conn: sqlite3.Connection) -> list[str]:
    applied: list[str] = []
    tables = {
        row[0]
        for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")
    }
    if "method_evaluations" in tables:
        cols = {
            row[1]
            for row in conn.execute("PRAGMA table_info(method_evaluations)")
        }
        if "short_label" not in cols:
            conn.execute(
                "ALTER TABLE method_evaluations ADD COLUMN short_label TEXT NOT NULL DEFAULT 'Unlabeled Method'"
            )
            conn.execute(
                "UPDATE method_evaluations SET short_label = method_name WHERE short_label = 'Unlabeled Method'"
            )
            applied.append("method_evaluations.short_label")
    return applied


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
        trials = [dict(r) for r in conn.execute("SELECT * FROM experimental_trials ORDER BY trial_id ASC")]
    return {"sources": sources, "methods": methods, "claims": claims, "trials": trials}


def init_db(db_path: Path = DB_PATH, json_path: Path = STATIC_JSON_PATH) -> Path:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    json_path.parent.mkdir(parents=True, exist_ok=True)
    _backup_if_existing(db_path)

    conn = sqlite3.connect(db_path, isolation_level=None)
    tx_open = False
    try:
        conn.execute("PRAGMA foreign_keys = ON;")
        conn.execute("BEGIN IMMEDIATE")
        tx_open = True
        _migrate_existing_tables(conn)
        for ddl in DDL_STATEMENTS:
            conn.execute(ddl)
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
                (method_id, method_name, short_label, thermal_regime, oxide_rupture_mechanism,
                 joint_efficacy_score, process_control_score, evidence_summary, source_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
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
        existing_trials = conn.execute("SELECT COUNT(*) FROM experimental_trials").fetchone()[0]
        if existing_trials == 0:
            conn.executemany(
                """
                INSERT INTO experimental_trials
                    (method_id, material_pair, environment_mode, shear_twist_index,
                     joint_strength_note, reference_video)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                TRIALS_SEED,
            )
        integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]
        if integrity != "ok":
            raise RuntimeError(f"SQLite integrity check failed: {integrity}")
        conn.execute("COMMIT")
        tx_open = False
    except Exception:
        if tx_open and conn.in_transaction:
            conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()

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
            "experimental_trials": conn.execute("SELECT COUNT(*) FROM experimental_trials").fetchone()[0],
        }
        cols = [row[1] for row in conn.execute("PRAGMA table_info(method_evaluations)")]
    print(
        json.dumps(
            {
                "database": str(path),
                "json_export": str(STATIC_JSON_PATH),
                "method_evaluations_columns": cols,
                "counts": counts,
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
