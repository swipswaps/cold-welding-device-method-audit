#!/usr/bin/env python3
"""Export SQLite method evaluations to a legacy VTK dataset for ParaView.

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
"""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DB_PATH = ROOT_DIR / "data" / "audit_evidence.sqlite"
VTK_OUT = ROOT_DIR / "paraview" / "method_evaluations.vtk"


def export_vtk(db_path: Path = DB_PATH, vtk_out: Path = VTK_OUT) -> Path:
    vtk_out.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(db_path) as conn:
        rows = conn.execute(
            """
            SELECT method_id, joint_efficacy_score, process_control_score
            FROM method_evaluations
            ORDER BY method_id ASC
            """
        ).fetchall()

    n = max(1, len(rows))
    lines = [
        "# vtk DataFile Version 3.0",
        "Cold-welding method audit scores exported from SQLite",
        "ASCII",
        "DATASET STRUCTURED_POINTS",
        f"DIMENSIONS {n} 1 1",
        "ORIGIN 0.0 0.0 0.0",
        "SPACING 1.0 1.0 1.0",
        f"POINT_DATA {n}",
        "SCALARS joint_efficacy float 1",
        "LOOKUP_TABLE default",
    ]
    if rows:
        lines.extend(f"{float(r[1]):.4f}" for r in rows)
        lines.extend(["SCALARS process_control float 1", "LOOKUP_TABLE default"])
        lines.extend(f"{float(r[2]):.4f}" for r in rows)
    else:
        lines.extend(["0.0000", "SCALARS process_control float 1", "LOOKUP_TABLE default", "0.0000"])

    vtk_out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return vtk_out


def main() -> None:
    out = export_vtk()
    print(json.dumps({"vtk_file": str(out), "exists": out.exists()}, indent=2))


if __name__ == "__main__":
    main()
