FROM node:20-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive
ENV PYTHONUNBUFFERED=1

# Install Python 3, FFmpeg, Hindi/Devanagari + Latin fonts, and Pillow libraqm deps
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    python3-pip \
    python3-pil \
    ffmpeg \
    ca-certificates \
    fonts-noto-core \
    fonts-lohit-deva \
    fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/* \
    && ln -sf /usr/bin/python3 /usr/local/bin/python

# Install yt-dlp & imageio-ffmpeg for Python backend
RUN pip3 install --no-cache-dir --break-system-packages yt-dlp imageio-ffmpeg

WORKDIR /app

# Copy backend scripts
COPY backend ./backend

# Install frontend dependencies & build Next.js production app
COPY frontend/package*.json ./frontend/
RUN cd frontend && npm ci

COPY frontend ./frontend
RUN mkdir -p frontend/public/clips && cd frontend && npm run build

EXPOSE 3000

CMD ["sh", "-c", "cd frontend && npx next start -H 0.0.0.0 -p ${PORT:-3000}"]
