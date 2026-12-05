"""Local launch configuration and build fingerprint."""
from dataclasses import dataclass
from hashlib import sha256
from pathlib import Path
import ipaddress
import os
import re
import sys

from .model_settings import ModelSettings

ROOT = Path(__file__).resolve().parents[1]
STATIC = ROOT / 'ui' / 'static'
RUNTIME = ROOT / 'runtime'
LOCAL_LIVE_CAMPAIGN = 'v13-c1-20261204'
LOCAL_LIVE_DB = 'v13_c1_20261204.sqlite3'
LOCAL_LIVE_COOKIE = 'jobpilot_v13_c1_20261204'
LOCAL_LIVE_PORT = 24817
PUBLIC_MOCK_DEPLOYMENT = 'public-mock'
PUBLIC_MOCK_ROOT = Path('/tmp/jobpilot-public-mock')
PUBLIC_MOCK_DB = 'ephemeral.sqlite3'
PUBLIC_MOCK_FORBIDDEN_EXACT = frozenset({
    'JOBPILOT_LIVE_ENABLED',
    'JOBPILOT_LOCAL_CAMPAIGN',
    'JOBPILOT_DB_NAME',
    'JOBPILOT_SESSION_COOKIE',
    'JOBPILOT_PUBLIC_ATTEMPTS',
    'JOBPILOT_PUBLIC_MICRO',
    'JOBPILOT_MODEL_TRANSPORT',
    'JOBPILOT_TEST_TRANSPORT',
    'JOBPILOT_PROVIDER',
    'OPENAI_API_KEY',
    'OPENAI_BASE_URL',
    'OPENAI_API_BASE',
    'DASHSCOPE_API_KEY',
    'DASHSCOPE_BASE_URL',
    'DEEPSEEK_API_KEY',
    'DEEPSEEK_BASE_URL',
    'ANTHROPIC_API_KEY',
    'GEMINI_API_KEY',
    'GOOGLE_API_KEY',
    'AZURE_OPENAI_API_KEY',
    'OPENROUTER_API_KEY',
    'MODELSCOPE_API_KEY',
    'MODELSCOPE_SDK_TOKEN',
    'MODELSCOPE_ACCESS_TOKEN',
    'API_KEY',
    'AUTH_TOKEN',
    'LLM_API_KEY',
    'MODEL_API_KEY',
})
PUBLIC_MOCK_FORBIDDEN_PREFIXES = (
    'JOBPILOT_MODEL_',
    'JOBPILOT_LIVE_',
    'JOBPILOT_TEST_',
)
# Exact, publicly verifiable embedding ancestors permitted for public-mock only.
PUBLIC_FRAME_ANCESTORS = frozenset({'https://www.modelscope.cn'})
PUBLIC_FRAME_ANCESTOR_ENV = 'JOBPILOT_PUBLIC_FRAME_ANCESTOR'


def reject_public_mock_env(environ=None):
    """Fail closed on any live, model, credential, or transport env var (even if empty)."""
    env = os.environ if environ is None else environ
    if 'JOBPILOT_MODE' in env and env['JOBPILOT_MODE'] != 'local-mock':
        raise ValueError('public-mock mode requires JOBPILOT_MODE=local-mock or unset')
    for key in env:
        upper = key.upper()
        if upper in PUBLIC_MOCK_FORBIDDEN_EXACT or upper.startswith(PUBLIC_MOCK_FORBIDDEN_PREFIXES):
            raise ValueError('forbidden model or live configuration in public-mock mode')

LOCAL_LIVE_MODEL = {
    'dialect': 'dashscope',
    'provider': 'Aliyun Model Studio',
    'model': 'qwen-flash-2025-07-28',
    'endpoint': 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    'price_version': 'dashscope-beijing-flash-20261204',
    'input_rate': 150_000,
    'output_rate': 1_500_000,
    'reasoning_rate': 1_500_000,
    'max_input_bytes': 24_000,
    'max_output': 1800,
    'total': 200_000,
    'daily': 200_000,
    'evaluation_limit': 1,
    'session_limit': 5,
}


@dataclass(frozen=True)
class Settings:
    path: Path
    global_budget: int = 3_000_000
    workspace_budget: int = 300_000
    max_input_units: int = 60_000
    mode: str = 'local-mock'
    model: ModelSettings | None = None

    public_host: str | None = None
    proxy_ip: str | None = None
    deployment_id: str | None = None
    public_attempts: int = 0
    public_micro: int = 0
    local_live_campaign: bool = False
    public_mock: bool = False
    frame_ancestor: str | None = None

    def validate_public(self):
        if self.local_live_campaign:
            self.validate_local_campaign()
        if self.public_mock:
            if self.local_live_campaign or self.mode != 'local-mock' or self.model is not None:
                raise ValueError('public-mock forbids live or model settings')
            if self.public_attempts != 0 or self.public_micro != 0:
                raise ValueError('public-mock forbids live quota settings')
            if self.frame_ancestor is not None and self.frame_ancestor not in PUBLIC_FRAME_ANCESTORS:
                raise ValueError('public frame ancestor must be one exact allowlisted HTTPS origin')
            if (self.public_host is None or not re.fullmatch(
                    r'(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}',
                    self.public_host)):
                raise ValueError('public host must be one exact DNS name')
            if not self.proxy_ip or str(ipaddress.ip_address(self.proxy_ip)) != self.proxy_ip:
                raise ValueError('one exact trusted proxy address is required')
            if not self.deployment_id or not re.fullmatch(r'[a-f0-9]{32}', self.deployment_id):
                raise ValueError('ephemeral deployment identity is required')
            posix_path = self.path.as_posix()
            if (self.path.name == LOCAL_LIVE_DB or posix_path == '/data/jobpilot/product.sqlite3'
                    or posix_path.startswith('/data/jobpilot/')):
                raise ValueError('public-mock must use an isolated ephemeral database path')
            return
        if self.frame_ancestor is not None:
            raise ValueError('public frame ancestor requires public-mock deployment')
        if self.public_host is None:
            if any((self.proxy_ip, self.deployment_id, self.public_attempts, self.public_micro)):
                raise ValueError('public settings require public mode')
            return
        if not re.fullmatch(r'(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}',
                            self.public_host):
            raise ValueError('public host must be one exact DNS name')
        if not self.proxy_ip or str(ipaddress.ip_address(self.proxy_ip)) != self.proxy_ip:
            raise ValueError('one exact trusted proxy address is required')
        if not self.deployment_id or not re.fullmatch(r'[a-f0-9]{32}', self.deployment_id):
            raise ValueError('persistent deployment identity is required')
        if not 1 <= self.public_attempts <= 100 or not 1 <= self.public_micro <= 5_000_000:
            raise ValueError('explicit public quota is required')
        if self.model and (self.model.total > self.public_micro or self.model.daily > 1_500_000
                           or self.model.session_limit > 2 or self.model.max_output > 2048
                           or self.model.input_rate <= 0 or self.model.output_rate <= 0):
            raise ValueError('public model settings exceed the allowed bounds')

    def validate_local_campaign(self):
        if (self.public_host is not None or self.mode != 'live' or self.model is None
                or self.path.name != LOCAL_LIVE_DB
                or any(getattr(self.model, key) != value for key, value in LOCAL_LIVE_MODEL.items())
                or self.model.allowed_response_models != (LOCAL_LIVE_MODEL['model'],)):
            raise ValueError('V13-C1 local campaign configuration mismatch')

    @classmethod
    def local(cls, *, admin=False):
        name = os.environ.get('JOBPILOT_DB_NAME', 'stage05a.sqlite3')
        if not re.fullmatch(r'[a-zA-Z0-9_-]+\.sqlite3', name):
            raise ValueError('JOBPILOT_DB_NAME must be a local sqlite3 filename')
        path = RUNTIME / name
        if path.resolve().parent != RUNTIME or RUNTIME.resolve() != RUNTIME or path.is_symlink():
            raise ValueError('database must be within the project runtime directory')
        def limit(key, default):
            value = int(os.environ.get(key, default))
            if not 1 <= value <= 100_000_000:
                raise ValueError('invalid budget configuration')
            return value
        deployment = os.environ.get('JOBPILOT_DEPLOYMENT', 'local')
        if deployment not in ('local', 'public', PUBLIC_MOCK_DEPLOYMENT):
            raise ValueError('unsupported deployment mode')
        frame_ancestor = os.environ.get(PUBLIC_FRAME_ANCESTOR_ENV) or None
        if frame_ancestor is not None and deployment != PUBLIC_MOCK_DEPLOYMENT:
            raise ValueError('public frame ancestor requires public-mock deployment')
        if deployment == PUBLIC_MOCK_DEPLOYMENT:
            reject_public_mock_env(os.environ)
            if os.name != 'posix':
                raise ValueError('public-mock deployment requires a posix container')
            volume = PUBLIC_MOCK_ROOT
            if (volume.is_symlink() or (volume.exists() and volume.resolve() != volume)
                    or volume.parent.resolve() != volume.parent):
                raise ValueError('public-mock requires an isolated non-symlink ephemeral directory')
            path = volume / PUBLIC_MOCK_DB
            if path.is_symlink():
                raise ValueError('public-mock database must not be a symlink')
            settings = cls(
                path,
                limit('JOBPILOT_GLOBAL_UNITS', 3_000_000),
                limit('JOBPILOT_WORKSPACE_UNITS', 300_000),
                mode='local-mock',
                model=None,
                public_host=os.environ.get('JOBPILOT_PUBLIC_HOST', ''),
                proxy_ip=os.environ.get('JOBPILOT_PROXY_IP'),
                deployment_id=os.environ.get('JOBPILOT_DEPLOYMENT_ID'),
                public_attempts=0,
                public_micro=0,
                local_live_campaign=False,
                public_mock=True,
                frame_ancestor=frame_ancestor,
            )
            settings.validate_public()
            return settings
        mode = os.environ.get('JOBPILOT_MODE', 'local-mock')
        if mode not in ('local-mock', 'live'):
            raise ValueError('unsupported model mode')
        model = ModelSettings.from_env() if mode == 'live' else None
        campaign = os.environ.get('JOBPILOT_LOCAL_CAMPAIGN')
        guarded = campaign is not None or name == LOCAL_LIVE_DB
        if guarded:
            expected = ['-m', 'app', '--port', str(LOCAL_LIVE_PORT)]
            if (campaign != LOCAL_LIVE_CAMPAIGN or deployment != 'local'
                    or os.environ.get('JOBPILOT_SESSION_COOKIE') != LOCAL_LIVE_COOKIE
                    or (not admin and sys.orig_argv[-len(expected):] != expected)):
                raise ValueError('V13-C1 requires the authorized loopback launcher')
        public = {}
        if deployment == 'public':
            volume = Path('/data/jobpilot')
            if os.name != 'posix' or volume.resolve() != volume or 'JOBPILOT_DB_NAME' in os.environ:
                raise ValueError('public deployment requires the fixed persistent volume')
            path = volume / 'product.sqlite3'
            public = dict(public_host=os.environ.get('JOBPILOT_PUBLIC_HOST', ''),
                          proxy_ip=os.environ.get('JOBPILOT_PROXY_IP'),
                          deployment_id=os.environ.get('JOBPILOT_DEPLOYMENT_ID'),
                          public_attempts=limit('JOBPILOT_PUBLIC_ATTEMPTS', 0),
                          public_micro=limit('JOBPILOT_PUBLIC_MICRO', 0))
        settings = cls(path, limit('JOBPILOT_GLOBAL_UNITS', 3_000_000),
                       limit('JOBPILOT_WORKSPACE_UNITS', 300_000), mode=mode, model=model,
                       local_live_campaign=guarded, **public)
        settings.validate_public()
        if guarded and not admin:
            from .model_ledger import check_local_campaign
            check_local_campaign(settings)
        return settings


def public_volume_mounted(path):
    # Linux mountinfo recognizes bind mounts even when the device number is unchanged.
    try:
        return any(line.split()[4] == path.as_posix()
                   for line in Path('/proc/self/mountinfo').read_text().splitlines())
    except OSError:
        return False


def build_id():
    digest = sha256()
    for folder in ('app', 'adapters', 'core', 'profile_policy', 'ui/static'):
        for path in sorted((ROOT / folder).rglob('*')):
            if path.suffix in {'.py', '.mjs', '.css', '.html', '.sql', '.json'}:
                digest.update(path.relative_to(ROOT).as_posix().encode() + b'\0')
                digest.update(path.read_bytes() + b'\0')
    return digest.hexdigest()


if __name__ == '__main__':
    from . import model_ledger

    command = sys.argv[1:]
    if command not in (['--provision-v13-c1'], ['--check-v13-c1']):
        raise SystemExit('Expected an explicit V13-C1 ledger operation.')
    try:
        campaign_settings = Settings.local(admin=True)
        if not campaign_settings.local_live_campaign:
            raise ValueError('V13-C1 authorization missing')
        operation = (model_ledger.provision_local_campaign if command == ['--provision-v13-c1']
                     else model_ledger.check_local_campaign)
        operation(campaign_settings)
    except Exception as error:
        from .db import Problem
        raise SystemExit(error.code if isinstance(error, Problem) else 'v13_c1_ledger_operation_refused') from None
