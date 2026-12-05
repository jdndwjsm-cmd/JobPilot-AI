FROM python:3.12-slim
WORKDIR /opt/jobpilot
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements-stage05a.txt .
RUN pip install --no-cache-dir --only-binary=:all: -r requirements-stage05a.txt
COPY app app
COPY core core
COPY adapters adapters
COPY profile_policy profile_policy
COPY ui/static ui/static
RUN mkdir -p runtime /data/jobpilot && chown 10001:10001 runtime /data/jobpilot
USER 10001:10001
EXPOSE 8815
HEALTHCHECK NONE
CMD ["python","-m","app","--container"]
