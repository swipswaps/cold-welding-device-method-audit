# Dockerfile for SQLite-backed Cold-Welding Audit Explainer backend.
# Verified references:
# - GitHub Pages REST API: https://docs.github.com/rest/pages/pages
# - Kou, S. (2003). Welding Metallurgy (2nd ed.). ISBN: 0-471-43491-4.
#   https://dl.ojocv.gov.et/admin_/book/Welding%20Metallurgy%20Second%20Edition%20By%20Sindo%20Kou.pdf

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY scripts/ /app/scripts/
COPY web/ /app/web/

RUN mkdir -p /app/data && python3 /app/scripts/init_audit_db.py

EXPOSE 8080

CMD ["python3", "/app/scripts/serve_explainer.py", "--host", "0.0.0.0", "--port", "8080"]
