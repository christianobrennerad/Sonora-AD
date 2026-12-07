FROM python:3.12-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY server.py persistent_catalog.py ./
COPY web/ web/
COPY private/ private/
RUN mkdir -p /app/data && useradd -u 10001 -m cine && chown -R cine:cine /app
USER cine
ENV PORT=8000 CINE_DATA=/app/data PYTHONUNBUFFERED=1
EXPOSE 8000
CMD ["python", "server.py"]
