#!/usr/bin/env bash
# Telemetry-rich, non-stalling one-shot Docker + SQLite test, git push,
# gh api Pages setup/monitor, HTTP verification, and xdg-open launcher.
# Strict rules: no sed, no set -e, no 2>/dev/null, no subprocess.run, no exit, no rm -rf.

APP_NAME="${1:-${APP_NAME:-$(basename "$PWD")}}"
OWNER="${2:-${GH_OWNER:-swipswaps}}"
REPO="${3:-${GH_REPO:-$APP_NAME}}"
IMAGE_TAG="${IMAGE_TAG:-${APP_NAME}-backend:local}"
CONTAINER_NAME="${CONTAINER_NAME:-${APP_NAME}-test}"
HOST_PORT="${HOST_PORT:-18080}"
PAGES_URL="https://${OWNER}.github.io/${REPO}/"
OVERALL_OK=1

ts() { date -u +"%Y-%m-%dT%H:%M:%SZ"; }
log_ev() { echo "[$(ts)] [EVENT] $*"; }
log_err() { echo "[$(ts)] [ERROR] $*" >&2; }

log_ev "START one_shot_deploy_verify.sh pwd=$PWD app=$APP_NAME owner=$OWNER repo=$REPO url=$PAGES_URL"

log_ev "[1/6] Checking required project files and bytecode hygiene"
MISSING_FILES=0
for req in web/index.html web/styles.css web/app.js scripts/init_audit_db.py scripts/serve_explainer.py Dockerfile; do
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

python3 - <<'PY'
import datetime, os, subprocess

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

for args in (["git", "rev-parse", "--show-toplevel"], ["git", "remote", "-v"], ["git", "branch", "--show-current"]):
    proc = subprocess.Popen(args, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    out, err = proc.communicate()
    print(f"[{now()}] [GIT] cmd={args} rc={proc.returncode} stdout={out.strip()} stderr={err.strip()}")
PY

log_ev "[2/6] Initializing SQLite DB and testing Docker backend"
if [ -f "scripts/init_audit_db.py" ]; then
  python3 scripts/init_audit_db.py
  DB_RC=$?
  log_ev "SQLITE_INIT_DONE rc=$DB_RC"
  if [ "$DB_RC" -ne 0 ]; then
    OVERALL_OK=0
  fi
fi

if [ -f "Dockerfile" ] && [ "$MISSING_FILES" -eq 0 ]; then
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
      sleep 2
      log_ev "DOCKER_SMOKE_CHECK url=http://127.0.0.1:${HOST_PORT}/api/audit"
      curl -fsS -w "\n[TELEMETRY] http_code=%{http_code} total_time=%{time_total}s\n" "http://127.0.0.1:${HOST_PORT}/api/audit"
      SMOKE_RC=$?
      log_ev "DOCKER_SMOKE_DONE rc=$SMOKE_RC"
      if [ "$SMOKE_RC" -ne 0 ]; then
        OVERALL_OK=0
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
  log_err "DOCKER_BUILD_SKIPPED missing_files=$MISSING_FILES"
  OVERALL_OK=0
fi

log_ev "[3/6] Ensuring git repo/remote and pushing project paths"
if [ ! -e ".git" ]; then
  log_ev "GIT_INIT_LOCAL dir=$PWD"
  git init -b main
  log_ev "GIT_INIT_LOCAL_DONE rc=$?"
fi

git remote get-url origin
REMOTE_RC=$?
log_ev "GIT_REMOTE_CHECK rc=$REMOTE_RC"
if [ "$REMOTE_RC" -ne 0 ]; then
  log_ev "GH_REPO_VIEW_OR_CREATE slug=${OWNER}/${REPO}"
  gh repo view "${OWNER}/${REPO}" --json url || gh repo create "${OWNER}/${REPO}" --public --source=. --remote=origin
  log_ev "GH_REPO_ENSURE_DONE rc=$?"
fi

SCOPE_PATHS=()
for candidate in .gitignore .github/workflows/pages.yml README.txt requirements.txt Dockerfile docker-compose.yml scripts web tests; do
  if [ -e "$candidate" ]; then
    SCOPE_PATHS+=("$candidate")
  fi
done
log_ev "GIT_STAGE_TARGETS count=${#SCOPE_PATHS[@]} items=${SCOPE_PATHS[*]}"
if [ "${#SCOPE_PATHS[@]}" -gt 0 ]; then
  git add "${SCOPE_PATHS[@]}"
  log_ev "GIT_ADD_DONE rc=$?"
  git status --short -- "${SCOPE_PATHS[@]}"
  git commit -m "chore: add audit scripts, docker backend, and pages workflow" || log_ev "GIT_COMMIT_SKIPPED no_staged_changes"
  log_ev "GIT_PUSH_START remote=origin branch=HEAD"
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

log_ev "[4/6] Checking gh auth and configuring GitHub Pages via gh api"
gh auth status
AUTH_RC=$?
log_ev "GH_AUTH_DONE rc=$AUTH_RC"
if [ "$AUTH_RC" -ne 0 ]; then
  OVERALL_OK=0
fi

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

log_ev "[5/6] Polling pages.yml workflow run and confirming live HTTP status"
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

gh api "repos/${OWNER}/${REPO}/pages"
log_ev "GH_PAGES_INSPECT_DONE rc=$?"

LIVE_OK=0
HTTP_ATTEMPT=0
while [ "$HTTP_ATTEMPT" -lt 24 ]; do
  HTTP_ATTEMPT=$((HTTP_ATTEMPT + 1))
  CODE="$(curl -s -o /dev/null -w "%{http_code}" "$PAGES_URL")"
  log_ev "HTTP_PROBE attempt=$HTTP_ATTEMPT/24 url=$PAGES_URL status=$CODE"
  if [ "$CODE" -ge 200 ] && [ "$CODE" -lt 400 ]; then
    LIVE_OK=1
    break
  fi
  sleep 5
done

log_ev "[6/6] Final gate check overall_ok=$OVERALL_OK live_ok=$LIVE_OK url=$PAGES_URL"
if [ "$OVERALL_OK" -eq 1 ] && [ "$LIVE_OK" -eq 1 ]; then
  log_ev "LAUNCH_XDG_OPEN url=$PAGES_URL"
  xdg-open "$PAGES_URL"
  log_ev "LAUNCH_XDG_OPEN_DONE rc=$?"
else
  log_err "GATE_BLOCKED_XDG_OPEN overall_ok=$OVERALL_OK live_ok=$LIVE_OK url=$PAGES_URL"
fi
