"""Container entrypoint for JobPilot AI public-mock deployment (ModelScope 7860)."""
import asyncio
import http.client
import json
import os
from pathlib import Path
import secrets
import signal
import subprocess
import sys
import time

APP_ROOT = Path('/opt/jobpilot')
DEPLOY_ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(APP_ROOT))
sys.path.insert(0, str(DEPLOY_ROOT))

from app.config import PUBLIC_MOCK_DEPLOYMENT, reject_public_mock_env  # noqa: E402
import proxy  # noqa: E402


def wait_backend_ready(public_host, port, timeout=20.0):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        conn = None
        try:
            conn = http.client.HTTPConnection('127.0.0.1', port, timeout=2.0)
            conn.request('GET', '/health', headers={
                'Host': public_host,
                'X-Forwarded-Proto': 'https',
            })
            resp = conn.getresponse()
            raw = resp.read()
            if resp.status == 200:
                data = json.loads(raw.decode('utf-8'))
                if (data.get('status') == 'ok' and data.get('mode') == 'local-mock'
                        and data.get('model_transport') is None and data.get('worker_ready') is True):
                    return data
        except (OSError, ValueError, http.client.HTTPException):
            pass
        finally:
            if conn:
                conn.close()
        time.sleep(0.25)
    raise RuntimeError('backend failed health readiness check')


async def run_all(public_host, app_port, proxy_port, backend_env):
    backend = subprocess.Popen(
        [sys.executable, '-m', 'app', '--container', '--port', str(app_port)],
        cwd=str(APP_ROOT),
        env=backend_env,
    )
    stop_event = asyncio.Event()
    loop = asyncio.get_running_loop()
    for sig in (signal.SIGINT, signal.SIGTERM):
        try:
            loop.add_signal_handler(sig, stop_event.set)
        except NotImplementedError:
            pass

    try:
        health = await asyncio.to_thread(wait_backend_ready, public_host, app_port)
        print(json.dumps({
            'event': 'backend_ready',
            'mode': health['mode'],
            'model_transport': health['model_transport'],
            'worker_ready': health['worker_ready'],
            'build': health['build'],
        }), flush=True)
        require_https = os.environ.get('JOBPILOT_PROXY_REQUIRE_HTTPS_HEADER') == '1'
        ingress_mode = os.environ.get('JOBPILOT_INGRESS_MODE', 'direct').strip().lower()
        frame_ancestor = os.environ.get('JOBPILOT_PUBLIC_FRAME_ANCESTOR', '').strip() or None
        server, _ = await proxy.serve(
            '0.0.0.0',
            proxy_port,
            public_host=public_host,
            upstream_host='127.0.0.1',
            upstream_port=app_port,
            require_ingress_https=require_https,
            ingress_mode=ingress_mode,
            frame_ancestor=frame_ancestor,
        )
        print(json.dumps({'event': 'proxy_listening', 'port': proxy_port,
                          'ingress_mode': ingress_mode,
                          'frame_ancestor': frame_ancestor}), flush=True)
        async with server:
            while not stop_event.is_set():
                if backend.poll() is not None:
                    raise RuntimeError(f'backend exited unexpectedly with code {backend.returncode}')
                await asyncio.sleep(0.5)
    finally:
        if backend.poll() is None:
            backend.terminate()
            try:
                backend.wait(timeout=5)
            except subprocess.TimeoutExpired:
                backend.kill()


def main():
    if os.environ.get('JOBPILOT_DEPLOYMENT') != PUBLIC_MOCK_DEPLOYMENT:
        raise SystemExit('JOBPILOT_DEPLOYMENT must be public-mock')
    reject_public_mock_env(os.environ)
    public_host = os.environ.get('JOBPILOT_PUBLIC_HOST', '').strip().lower()
    if not proxy.HOST_RE.fullmatch(public_host):
        raise SystemExit('JOBPILOT_PUBLIC_HOST must be configured to one exact DNS name')

    app_port = int(os.environ.get('JOBPILOT_APP_PORT', '8815'))
    proxy_port = int(os.environ.get('JOBPILOT_PROXY_PORT', '7860'))
    deployment_id = os.environ.get('JOBPILOT_DEPLOYMENT_ID') or secrets.token_hex(16)

    env = dict(os.environ)
    env['JOBPILOT_DEPLOYMENT'] = PUBLIC_MOCK_DEPLOYMENT
    env['JOBPILOT_MODE'] = 'local-mock'
    env['JOBPILOT_PUBLIC_HOST'] = public_host
    env['JOBPILOT_PROXY_IP'] = '127.0.0.1'
    env['JOBPILOT_DEPLOYMENT_ID'] = deployment_id
    env['PYTHONDONTWRITEBYTECODE'] = '1'
    env['PYTHONUNBUFFERED'] = '1'

    # Step 1: Initialize fresh isolated ephemeral DB (clears any previous container state).
    subprocess.run(
        [sys.executable, '-B', '-m', 'app', '--container', '--init-public-mock'],
        cwd=str(APP_ROOT),
        env=env,
        check=True,
    )

    # Step 2: Launch single-worker loopback backend with process-level outbound socket guard.
    guard_dir = str(DEPLOY_ROOT / 'egress_guard')
    backend_env = dict(env)
    backend_env['PYTHONPATH'] = f'{guard_dir}{os.pathsep}{APP_ROOT}'

    asyncio.run(run_all(public_host, app_port, proxy_port, backend_env))


if __name__ == '__main__':
    main()
