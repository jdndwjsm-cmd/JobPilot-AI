"""One-command local launch without proxy headers or request logging."""
import argparse
import os

import uvicorn


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8815)
    parser.add_argument('--container', action='store_true', help='for a loopback-published container')
    parser.add_argument('--provision-public', action='store_true', help='initialize a new, mounted demo volume offline')
    parser.add_argument('--init-public-mock', action='store_true', help='initialize a fresh ephemeral public-mock database')
    args = parser.parse_args()
    if args.port in {8786,8803,8807} or not 1024 <= args.port <= 65535:
        parser.error('choose an independent unprivileged product port')
    if args.provision_public and args.init_public_mock:
        parser.error('choose either --provision-public or --init-public-mock')
    deployment = os.environ.get('JOBPILOT_DEPLOYMENT', 'local')
    public = deployment == 'public'
    public_mock = deployment == 'public-mock'
    if args.provision_public:
        if not public or not args.container or os.environ.get('JOBPILOT_MODE', 'local-mock') != 'local-mock':
            parser.error('public provisioning requires container mode with live disabled')
        from .config import Settings, public_volume_mounted
        from .db import Database
        from .main import instance_lock
        from . import model_ledger, tasks
        cfg = Settings.local()
        if not public_volume_mounted(cfg.path.parent):
            parser.error('the public data volume must be mounted before provisioning')
        with instance_lock(cfg.path):
            # Exclusive creation. This is an offline admin command, never a server startup path.
            with cfg.path.open('xb'):
                pass
            db = Database(cfg.path)
            db.initialize()
            with db.transaction(True) as cx:
                tasks.initialize(cx)
                model_ledger.provision_public(cx, cfg)
        return
    if args.init_public_mock:
        if not public_mock or not args.container or os.environ.get('JOBPILOT_MODE', 'local-mock') != 'local-mock':
            parser.error('public-mock initialization requires container mode with public-mock deployment')
        from .config import Settings
        from .db import Database
        from .main import instance_lock
        from . import public_demo, tasks
        cfg = Settings.local()
        public_demo.prepare_public_mock_dir(cfg.path.parent)
        with instance_lock(cfg.path):
            for candidate in (cfg.path, cfg.path.with_name(cfg.path.name + '-wal'),
                              cfg.path.with_name(cfg.path.name + '-shm')):
                if candidate.is_symlink():
                    parser.error('public-mock database must not be a symlink')
                if candidate.exists():
                    candidate.unlink()
            fd = os.open(cfg.path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
            os.close(fd)
            if os.name == 'posix':
                os.chmod(cfg.path, 0o600)
            db = Database(cfg.path)
            db.initialize()
            with db.transaction(True) as cx:
                tasks.initialize(cx)
                public_demo.provision_public_mock(cx, cfg)
            if os.name == 'posix':
                os.chmod(cfg.path, 0o600)
        return
    if (public or public_mock) and not args.container:
        parser.error('public mode requires the controlled container launcher')
    if args.container and not (public or public_mock) and os.environ.get('JOBPILOT_MODE') == 'live':
        parser.error('live mode is restricted to local loopback in R2')
    bind_host = '127.0.0.1' if (public_mock or not args.container) else '0.0.0.0'
    uvicorn.run('app.main:app', host=bind_host, port=args.port,
                workers=1, access_log=False, proxy_headers=False, ws='none',
                limit_concurrency=32 if (public or public_mock) else None,
                timeout_keep_alive=5)


if __name__ == '__main__':
    main()
