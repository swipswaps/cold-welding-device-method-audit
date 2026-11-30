#!/usr/bin/env python3
"""CLI tool to inspect SQLite audit records, log vacuum/galling/twist trials,
verify schema integrity, and sync JSON/VTK artifacts.

Verified references:
- Messler, R. W. Jr. (2004). Principles of Welding. ISBN: 978-0-471-25376-1.
  https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf
  Quote: "Cold welding (CW) is a solid-state welding process in which coalescence is
  produced by the localized application of pressure at room temperature without
  melting."
- TWI Solid State Welding:
  https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding
  Quote: "Solid-state welding is a group of welding processes that produces
  coalescence at temperatures essentially below the melting point of the base
  materials being joined, without the addition of filler metal."
"""

from __future__ import annotations

import argparse
import json
import sqlite3

from export_paraview_vtk import export_vtk
from init_audit_db import DB_PATH, STATIC_JSON_PATH, init_db, query_payload_from_db


def verify_db() -> dict:
    init_db()
    with sqlite3.connect(DB_PATH) as conn:
        integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]
        cols = [row[1] for row in conn.execute("PRAGMA table_info(method_evaluations)")]
    required = {"method_id", "method_name", "short_label", "joint_efficacy_score", "process_control_score"}
    missing = sorted(required - set(cols))
    if integrity != "ok" or missing:
        raise RuntimeError(f"DB verification failed: integrity={integrity} missing={missing}")
    return {"database": str(DB_PATH), "integrity": integrity, "missing_columns": missing}


def log_trial(
    method_id: str,
    material_pair: str,
    environment_mode: str,
    shear_twist_index: float,
    joint_strength_note: str,
    reference_video: str,
) -> dict:
    init_db()
    clamped = max(0.0, min(1.0, float(shear_twist_index)))
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("PRAGMA foreign_keys = ON;")
        conn.execute(
            """
            INSERT INTO experimental_trials
                (method_id, material_pair, environment_mode, shear_twist_index,
                 joint_strength_note, reference_video)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (method_id, material_pair, environment_mode, clamped, joint_strength_note, reference_video),
        )
        conn.commit()
    payload = query_payload_from_db(DB_PATH)
    STATIC_JSON_PATH.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    vtk_path = export_vtk()
    return {
        "status": "recorded",
        "trials_count": len(payload["trials"]),
        "json_export": str(STATIC_JSON_PATH),
        "vtk_file": str(vtk_path),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Cold-welding audit CLI, verifier & trial logger")
    sub = parser.add_subparsers(dest="cmd", required=True)

    sub.add_parser("summary", help="Print JSON summary of DB records and exports")
    sub.add_parser("verify-db", help="Run integrity and schema verification")

    trial_p = sub.add_parser("log-trial", help="Record an experimental cold-weld/galling/twist trial")
    trial_p.add_argument("--method-id", default="cold_pressure_spd")
    trial_p.add_argument("--material-pair", required=True)
    trial_p.add_argument("--environment-mode", required=True)
    trial_p.add_argument("--shear-twist-index", type=float, default=0.5)
    trial_p.add_argument("--joint-strength-note", required=True)
    trial_p.add_argument("--reference-video", default="https://www.youtube.com/watch?v=pavp6dps6q0")

    args = parser.parse_args()
    if args.cmd == "verify-db":
        print(json.dumps(verify_db(), indent=2))
    elif args.cmd == "summary":
        verify_db()
        vtk_path = export_vtk()
        payload = query_payload_from_db(DB_PATH)
        print(
            json.dumps(
                {
                    "methods": len(payload["methods"]),
                    "claims": len(payload["claims"]),
                    "trials": payload["trials"],
                    "vtk_file": str(vtk_path),
                },
                indent=2,
            )
        )
    elif args.cmd == "log-trial":
        res = log_trial(
            method_id=args.method_id,
            material_pair=args.material_pair,
            environment_mode=args.environment_mode,
            shear_twist_index=args.shear_twist_index,
            joint_strength_note=args.joint_strength_note,
            reference_video=args.reference_video,
        )
        print(json.dumps(res, indent=2))


if __name__ == "__main__":
    main()
