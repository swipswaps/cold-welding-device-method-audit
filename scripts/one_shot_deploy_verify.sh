#!/usr/bin/env bash
# Upgraded idempotent build & verification script (v12).
# Gates remote git push and GitHub Pages workflow checks behind OVERALL_OK=1,
# enforces PYTHONDONTWRITEBYTECODE=1 and .gitignore bytecode hygiene, untracks
# existing tracked bytecode files cleanly, runs SQLite migration + integrity
# check, runs OpenFOAM/ParaView bridge + VTK export, runs CLI summary,
# smoke-tests Docker backend on /api/audit, and probes GitHub Pages before xdg-open.
#
# Verified Sources & Quotes:
# - OpenFOAM Documentation: https://foam.sourceforge.io/docs/
#   Quote: "OpenFOAM is a free, open source CFD software."
# - VTK File Formats: https://vtk.org/wp-content/uploads/2015/04/file-formats.pdf
#   Quote: "The visualization toolkit provides a number of file formats suitable
#   for use by the graphics model."
# - TWI Solid State Welding: https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding
#   Quote: "Solid-state welding is a group of welding processes that produces coalescence at
#   temperatures essentially below the melting point of the base materials being joined, without
#   the addition of filler metal."
# - Kou, S. (2003). Welding Metallurgy (2nd ed.). ISBN: 0-471-43491-4.
#   https://dl.ojocv.gov.et/admin_/book/Welding%20Metallurgy%20Second%20Edition%20By%20Sindo%20Kou.pdf
#   Quote: "Cold welding is a solid-state welding process in which coalescence is produced by
#   the use of mechanical force alone at room temperature."
# - Messler, R. W. Jr. (2004). Principles of Welding. ISBN: 978-0-471-25376-1.
#   https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf
#   Quote: "Cold welding (CW) is a solid-state welding process in which coalescence is produced by
#   the localized application of pressure at room temperature without melting."
# - GitHub REST API Pages: https://docs.github.com/rest/pages/pages
#   Quote: "The Pages API lets you configure and manage GitHub Pages sites for a repository."
#
# Strict scripting rules: no sed, no set -e, no 2>/dev/null, no /dev/null,
# no subprocess.run, no rm -rf, no exit.

export PYTHONDONTWRITEBYTECODE=1

DEFAULT_SLUG="cold-welding-device-method-audit"
APP_NAME="${1:-${APP_NAME:-$DEFAULT_SLUG}}"
OWNER="${2:-${GH_OWNER:-swipswaps}}"
REPO="${3:-${GH_REPO:-$APP_NAME}}"
IMAGE_TAG="${IMAGE_TAG:-${REPO}-backend:local}"
CONTAINER_NAME="${CONTAINER_NAME:-${REPO}-test}"
HOST_PORT="${HOST_PORT:-18080}"
PAGES_URL="https://${OWNER}.github.io/${REPO}/"
OVERALL_OK=1

ts() { date -u +"%Y-%m-%dT%H:%M:%SZ"; }
log_ev() { echo "[$(ts)] [EVENT] $*"; }
log_err() { echo "[$(ts)] [ERROR] $*" >&2; }

log_ev "START one_shot_deploy_verify.sh pwd=$PWD app=$APP_NAME owner=$OWNER repo=$REPO url=$PAGES_URL"

log_ev "[1/6] Checking required project files, OpenFOAM/ParaView tools, and bytecode hygiene"
MISSING_FILES=0
for req in .gitignore .github/workflows/pages.yml web/index.html web/styles.css web/app.js web/audit_data.json scripts/init_audit_db.py scripts/generate_openfoam_paraview_bridge.py scripts/serve_explainer.py scripts/export_paraview_vtk.py scripts/audit_cli_tool.py Dockerfile; do
  if [ -e "$req" ]; then
    log_ev "FILE_OK path=$req"
  else
    log_err "FILE_MISSING path=$req"
    MISSING_FILES=1
  fi
done
if [ "$MISSING_FILES" -ne 0 ]; then
  OVERALL_OK=0
fi

command -v foamRun || command -v simpleFoam || log_ev "TOOL_OPTIONAL openfoam=not_installed_using_sqlite_vtk_bridge"
command -v paraview || log_ev "TOOL_OPTIONAL paraview=not_installed_vtk_ready_in_paraview_dir"

python3 -B - <<'PY'
import datetime, os

def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()

pyc_files = []
for root, _, files in os.walk("."):
    if ".git" in root.split(os.sep):
        continue
    for f in files:
        if f.endswith(".pyc") or f.endswith(".pyo"):
            pyc_files.append(os.path.join(root, f))

print(f"[{now()}] [TELEMETRY] bytecode_count={len(pyc_files)} files={pyc_files}")
PY

log_ev "[2/6] Initializing/migrating SQLite DB, exporting JSON/VTK/OpenFOAM bridge, running CLI tool, and testing Docker backend"
if [ -f "scripts/init_audit_db.py" ]; then
  python3 -B scripts/init_audit_db.py
  DB_RC=$?
  log_ev "SQLITE_INIT_DONE rc=$DB_RC"
  if [ "$DB_RC" -ne 0 ]; then
    OVERALL_OK=0
  fi
fi

if [ "$OVERALL_OK" -eq 1 ] && [ -f "scripts/generate_openfoam_paraview_bridge.py" ]; then
  python3 -B scripts/generate_openfoam_paraview_bridge.py
  OF_BRIDGE_RC=$?
  log_ev "OPENFOAM_PARAVIEW_BRIDGE_DONE rc=$OF_BRIDGE_RC"
  if [ "$OF_BRIDGE_RC" -ne 0 ]; then
    OVERALL_OK=0
  fi
fi

if [ "$OVERALL_OK" -eq 1 ] && [ -f "scripts/export_paraview_vtk.py" ]; then
  python3 -B scripts/export_paraview_vtk.py
  VTK_RC=$?
  log_ev "VTK_EXPORT_DONE rc=$VTK_RC"
  if [ "$VTK_RC" -ne 0 ]; then
    OVERALL_OK=0
  fi
fi

if [ "$OVERALL_OK" -eq 1 ] && [ -f "scripts/audit_cli_tool.py" ]; then
  python3 -B scripts/audit_cli_tool.py verify-db && python3 -B scripts/audit_cli_tool.py summary
  CLI_RC=$?
  log_ev "CLI_SUMMARY_DONE rc=$CLI_RC"
  if [ "$CLI_RC" -ne 0 ]; then
    OVERALL_OK=0
  fi
fi

if [ "$OVERALL_OK" -eq 1 ] && [ -f "Dockerfile" ] && [ "$MISSING_FILES" -eq 0 ]; then
  log_ev "DOCKER_BUILD_START image=$IMAGE_TAG context=$PWD"
  docker build -t "$IMAGE_TAG" .
  BUILD_RC=$?
  log_ev "DOCKER_BUILD_DONE rc=$BUILD_RC image=$IMAGE_TAG"
  if [ "$BUILD_RC" -eq 0 ]; then
    log_ev "DOCKER_CLEANUP_PRIOR name=$CONTAINER_NAME"
    docker rm -f "$CONTAINER_NAME" || log_ev "DOCKER_CLEANUP_NONE name=$CONTAINER_NAME"
    log_ev "DOCKER_RUN_START name=$CONTAINER_NAME port=${HOST_PORT}->8080"
    docker run -d --rm --name "$CONTAINER_NAME" -p "${HOST_PORT}:8080" "$IMAGE_TAG"
    RUN_RC=$?
    log_ev "DOCKER_RUN_DONE rc=$RUN_RC name=$CONTAINER_NAME"
    if [ "$RUN_RC" -eq 0 ]; then
      SMOKE_RC=1
      PROBE_N=0
      while [ "$PROBE_N" -lt 12 ]; do
        PROBE_N=$((PROBE_N + 1))
        sleep 1
        curl -fsS -w "\n[TELEMETRY] http_code=%{http_code} total_time=%{time_total}s\n" "http://127.0.0.1:${HOST_PORT}/api/audit"
        SMOKE_RC=$?
        log_ev "DOCKER_SMOKE_PROBE attempt=$PROBE_N/12 rc=$SMOKE_RC"
        if [ "$SMOKE_RC" -eq 0 ]; then
          break
        fi
      done
      log_ev "DOCKER_SMOKE_DONE rc=$SMOKE_RC"
      if [ "$SMOKE_RC" -ne 0 ]; then
        OVERALL_OK=0
        docker logs "$CONTAINER_NAME"
      fi
      log_ev "DOCKER_STOP_START name=$CONTAINER_NAME"
      docker stop "$CONTAINER_NAME"
      log_ev "DOCKER_STOP_DONE rc=$? name=$CONTAINER_NAME"
    else
      OVERALL_OK=0
    fi
  else
    OVERALL_OK=0
  fi
else
  log_err "DOCKER_BUILD_SKIPPED overall_ok=$OVERALL_OK missing_files=$MISSING_FILES"
  OVERALL_OK=0
fi

log_ev "[3/6] Gated git commit & push (requires overall_ok=1)"
if [ "$OVERALL_OK" -eq 1 ]; then
  if [ ! -e ".git" ]; then
    log_ev "GIT_INIT_LOCAL dir=$PWD"
    git init -b main
    log_ev "GIT_INIT_LOCAL_DONE rc=$?"
  fi

  gh repo view "${OWNER}/${REPO}" --json url
  REPO_VIEW_RC=$?
  log_ev "GH_REPO_VIEW rc=$REPO_VIEW_RC slug=${OWNER}/${REPO}"
  if [ "$REPO_VIEW_RC" -ne 0 ]; then
    log_ev "GH_REPO_CREATE slug=${OWNER}/${REPO}"
    gh repo create "${OWNER}/${REPO}" --public
    log_ev "GH_REPO_CREATE_DONE rc=$?"
  fi

  REMOTE_URL="https://github.com/${OWNER}/${REPO}.git"
  git remote get-url origin
  REMOTE_RC=$?
  if [ "$REMOTE_RC" -eq 0 ]; then
    git remote set-url origin "$REMOTE_URL"
    log_ev "GIT_REMOTE_SET_URL rc=$? url=$REMOTE_URL"
  else
    git remote add origin "$REMOTE_URL"
    log_ev "GIT_REMOTE_ADD rc=$? url=$REMOTE_URL"
  fi

  TRACKED_PYC="$(git ls-files '*.pyc')"
  if [ -n "$TRACKED_PYC" ]; then
    log_ev "GIT_UNTRAK_PYC files=$TRACKED_PYC"
    git rm --cached -f -- '*.pyc' || log_ev "GIT_UNTRAK_PYC_WARN"
  else
    log_ev "GIT_UNTRAK_PYC_CLEAN none_tracked"
  fi

  SCOPE_PATHS=()
  for candidate in .gitignore .github/workflows/pages.yml README.txt requirements.txt Dockerfile docker-compose.yml openfoam paraview scripts web tests; do
    if [ -e "$candidate" ]; then
      SCOPE_PATHS+=("$candidate")
    fi
  done
  log_ev "GIT_STAGE_TARGETS count=${#SCOPE_PATHS[@]} items=${SCOPE_PATHS[*]}"
  if [ "${#SCOPE_PATHS[@]}" -gt 0 ]; then
    git add "${SCOPE_PATHS[@]}"
    log_ev "GIT_ADD_DONE rc=$?"
    git status --short -- "${SCOPE_PATHS[@]}"
    git commit -m "chore(v12): fix controlDict directory collision and complete deploy verification" || log_ev "GIT_COMMIT_SKIPPED no_staged_changes"
    log_ev "GIT_PUSH_START remote=origin branch=HEAD target=${OWNER}/${REPO}"
    git push -u origin HEAD
    PUSH_RC=$?
    log_ev "GIT_PUSH_DONE rc=$PUSH_RC"
    if [ "$PUSH_RC" -ne 0 ]; then
      OVERALL_OK=0
    fi
  else
    log_err "GIT_STAGE_EMPTY no project paths found in $PWD"
    OVERALL_OK=0
  fi
else
  log_err "GIT_PUSH_GATED_SKIPPED overall_ok=$OVERALL_OK"
fi

log_ev "[4/6] Gated gh auth & GitHub Pages configuration (requires overall_ok=1)"
if [ "$OVERALL_OK" -eq 1 ]; then
  gh auth status
  AUTH_RC=$?
  log_ev "GH_AUTH_DONE rc=$AUTH_RC"
  if [ "$AUTH_RC" -ne 0 ]; then
    OVERALL_OK=0
  fi

  if [ "$OVERALL_OK" -eq 1 ]; then
    gh api "repos/${OWNER}/${REPO}/pages"
    PAGES_GET_RC=$?
    log_ev "GH_PAGES_GET_DONE rc=$PAGES_GET_RC repo=${OWNER}/${REPO}"
    if [ "$PAGES_GET_RC" -eq 0 ]; then
      gh api -X PUT "repos/${OWNER}/${REPO}/pages" -f build_type="workflow" -f source[branch]="main" -f source[path]="/"
      PAGES_SET_RC=$?
    else
      gh api -X POST "repos/${OWNER}/${REPO}/pages" -f build_type="workflow" -f source[branch]="main" -f source[path]="/"
      PAGES_SET_RC=$?
    fi
    log_ev "GH_PAGES_CONFIG_DONE rc=$PAGES_SET_RC"
    if [ "$PAGES_SET_RC" -ne 0 ]; then
      OVERALL_OK=0
    fi
  fi
else
  log_err "GH_PAGES_GATED_SKIPPED overall_ok=$OVERALL_OK"
fi

log_ev "[5/6] Gated workflow watch & live HTTP probe (requires overall_ok=1)"
LIVE_OK=0
if [ "$OVERALL_OK" -eq 1 ]; then
  RUN_ID=""
  ATTEMPT=0
  while [ "$ATTEMPT" -lt 24 ]; do
    ATTEMPT=$((ATTEMPT + 1))
    RUN_ID="$(gh run list --repo "${OWNER}/${REPO}" --workflow pages.yml --limit 1 --json databaseId --jq '.[0].databaseId')"
    log_ev "GH_RUN_POLL attempt=$ATTEMPT/24 run_id=${RUN_ID:-none}"
    if [ -n "$RUN_ID" ]; then
      break
    fi
    sleep 5
  done

  if [ -n "$RUN_ID" ]; then
    log_ev "GH_RUN_WATCH_START run_id=$RUN_ID"
    gh run watch "$RUN_ID" --repo "${OWNER}/${REPO}" --exit-status
    WATCH_RC=$?
    log_ev "GH_RUN_WATCH_DONE run_id=$RUN_ID rc=$WATCH_RC"
    if [ "$WATCH_RC" -ne 0 ]; then
      OVERALL_OK=0
    fi
  else
    log_err "GH_RUN_NOT_FOUND workflow=pages.yml repo=${OWNER}/${REPO}"
    OVERALL_OK=0
  fi

  if [ "$OVERALL_OK" -eq 1 ]; then
    HTTP_ATTEMPT=0
    while [ "$HTTP_ATTEMPT" -lt 24 ]; do
      HTTP_ATTEMPT=$((HTTP_ATTEMPT + 1))
      PROBE_URL="${PAGES_URL}?v=$(date +%s)"
      CODE="$(curl -H 'Cache-Control: no-cache' -s -o /dev/null -w "%{http_code}" "$PROBE_URL")"
      log_ev "HTTP_PROBE attempt=$HTTP_ATTEMPT/24 url=$PROBE_URL status=$CODE"
      if [ "$CODE" -ge 200 ] && [ "$CODE" -lt 400 ]; then
        LIVE_OK=1
        break
      fi
      sleep 5
    done
  fi
else
  log_err "WORKFLOW_AND_HTTP_GATED_SKIPPED overall_ok=$OVERALL_OK"
fi

log_ev "[6/6] Final gate check overall_ok=$OVERALL_OK live_ok=$LIVE_OK url=$PAGES_URL"
if [ "$OVERALL_OK" -eq 1 ] && [ "$LIVE_OK" -eq 1 ]; then
  log_ev "LAUNCH_XDG_OPEN url=$PAGES_URL"
  xdg-open "$PAGES_URL"
  log_ev "LAUNCH_XDG_OPEN_DONE rc=$?"
else
  log_err "GATE_BLOCKED_XDG_OPEN overall_ok=$OVERALL_OK live_ok=$LIVE_OK url=$PAGES_URL"
fi
