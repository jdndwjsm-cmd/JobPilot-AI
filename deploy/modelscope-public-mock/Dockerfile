FROM python:3.12-slim
WORKDIR /opt/jobpilot
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    JOBPILOT_DEPLOYMENT=public-mock \
    JOBPILOT_MODE=local-mock \
    JOBPILOT_PROXY_IP=127.0.0.1 \
    JOBPILOT_INGRESS_MODE=modelscope-fc \
    JOBPILOT_APP_PORT=8815 \
    JOBPILOT_PROXY_PORT=7860

COPY requirements-stage05a.txt .
RUN pip install --no-cache-dir --only-binary=:all: -r requirements-stage05a.txt

COPY app app
COPY core core
COPY adapters adapters
COPY profile_policy profile_policy
COPY ui/static ui/static
COPY deploy/modelscope-public-mock /opt/jobpilot-public-mock

RUN mkdir -p /tmp/jobpilot-public-mock && \
    chmod 700 /tmp/jobpilot-public-mock && \
    chown -R 10001:10001 /opt/jobpilot /opt/jobpilot-public-mock /tmp/jobpilot-public-mock

USER 10001:10001
EXPOSE 7860
HEALTHCHECK NONE
CMD ["python", "/opt/jobpilot-public-mock/entrypoint.py"]
