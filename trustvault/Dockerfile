FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd -m vault && mkdir /data && chown vault:vault /data
COPY . .
USER vault
ENV DATABASE=/data/vault.db
EXPOSE 8000
CMD ["gunicorn","--bind","0.0.0.0:8000","--workers","2","app:create_app()"]
