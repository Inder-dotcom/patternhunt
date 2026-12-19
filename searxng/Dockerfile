# Patternhunt's own search engine: SearXNG (open-source metasearch), free and unmetered.
# Runs as a Hugging Face Space (Docker, free CPU). See README.md here.
FROM searxng/searxng:latest
COPY settings.yml /etc/searxng/settings.yml
# Listen on IPv4: the image's default (::) fails where IPv6 is off.
ENV GRANIAN_HOST=0.0.0.0 GRANIAN_PORT=8080
EXPOSE 8080
