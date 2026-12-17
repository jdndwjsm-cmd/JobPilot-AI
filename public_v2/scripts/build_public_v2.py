"""Deterministic pure-static builder for JobPilot V2.0 Public Edition (V6.6-F1 Single Active Frontend).

Builds dist/ with:
- Clean V6.6-F1 presentation layer (v66_base.css, v66_desktop.css, v66_mobile.css, v66_shell.fragment.html,
  v66_init.js, v66_bridge.js, v66_app.js, v66_tour.js, v66_mobile_copy.js)
- Mature public sandbox adapter & config (public_docx.js, public_fixtures.js, public_sandbox_adapter.js,
  public_control_session.js, public_config.js)
- Genuine multi-page static routes (root, subpath, refresh, legacy deep links)
- Zero third-party runtime dependencies or retired display assets in dist/
- Zero-leakage static audit & deterministic BUILD_MANIFEST.json
"""
from __future__ import annotations

import hashlib
import json
import pathlib
import re
import shutil

REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]
PUB_V2 = REPO_ROOT / 'public_v2'
ADAPTER_DIR = PUB_V2 / 'adapter'
LAYER_DIR = PUB_V2 / 'layer'
DIST_DIR = REPO_ROOT / 'dist'

ACTIVE_ADAPTER_FILES = (
    'public_docx.js',
    'public_fixtures.js',
    'public_sandbox_adapter.js',
    'public_control_session.js',
)

ACTIVE_LAYER_FILES = (
    'public_config.js',
    'v66_init.js',
    'v66_base.css',
    'v66_desktop.css',
    'v66_mobile.css',
    'v66_bridge.js',
    'v66_app.js',
    'v66_tour.js',
    'v66_mobile_copy.js',
)

# (out_rel_path, public_route, public_sub, page_title, depth)
PAGES = (
    ('index.html', 'workbench', '', 'JobPilot Agent · 求职智能助手（公开体验）', 0),
    ('overview/index.html', 'workbench', '', 'Agent 工作台 · JobPilot Agent', 1),
    ('boss/index.html', 'explore', 'boss', '岗位探索 · BOSS · JobPilot Agent', 1),
    ('zhaopin/index.html', 'explore', 'zhaopin', '岗位探索 · 智联 · JobPilot Agent', 1),
    ('evaluation/index.html', 'eval', '', '岗位评估 · JobPilot Agent', 1),
    ('favorites/index.html', 'fav', '', '收藏管理 · JobPilot Agent', 1),
    ('greetings/index.html', 'comm', '', '沟通助手 · JobPilot Agent', 1),
    ('knowledge/index.html', 'kb', '', '岗位知识库 · JobPilot Agent', 1),
    ('settings/index.html', 'settings', '', '资料与设置 · JobPilot Agent', 1),
    ('results/index.html', 'history', 'results', '历史档案 · JobPilot Agent', 1),
    ('history/index.html', 'history', '', '历史记录 · JobPilot Agent', 1),
    ('research/index.html', 'research', '', '历史记录 · 岗证补证（只读） · JobPilot Agent', 1),
)

CSP_HEADER = (
    "default-src 'self'; "
    "script-src 'self'; "
    "style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data: blob:; "
    "connect-src 'self'; "
    "base-uri 'self'; "
    "form-action 'none'"
)


def render_page_html(shell_body: str, public_route: str, public_sub: str, page_title: str, depth: int) -> str:
    root = '../' * depth if depth > 0 else './'
    sub_attr = f' data-public-sub="{public_sub}"' if public_sub else ''
    return (
        '<!DOCTYPE html>\n'
        '<html lang="zh-CN">\n'
        '<head>\n'
        '  <meta charset="UTF-8">\n'
        '  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n'
        f'  <meta http-equiv="Content-Security-Policy" content="{CSP_HEADER}">\n'
        f'  <script src="{root}assets/v66_init.js"></script>\n'
        f'  <title>{page_title}</title>\n'
        f'  <link rel="icon" type="image/svg+xml" href="{root}favicon.svg">\n'
        f'  <link rel="stylesheet" href="{root}assets/v66_base.css">\n'
        f'  <link rel="stylesheet" href="{root}assets/v66_desktop.css">\n'
        f'  <link rel="stylesheet" href="{root}assets/v66_mobile.css">\n'
        '</head>\n'
        f'<body data-public-root="{root}" data-public-route="{public_route}"{sub_attr}>\n'
        f'{shell_body}\n'
        f'  <script src="{root}assets/public_docx.js" defer></script>\n'
        f'  <script src="{root}assets/public_fixtures.js" defer></script>\n'
        f'  <script src="{root}assets/public_sandbox_adapter.js" defer></script>\n'
        f'  <script src="{root}assets/public_control_session.js" defer></script>\n'
        f'  <script src="{root}assets/public_config.js" defer></script>\n'
        f'  <script src="{root}assets/v66_bridge.js" defer></script>\n'
        f'  <script src="{root}assets/v66_app.js" defer></script>\n'
        f'  <script src="{root}assets/v66_tour.js" defer></script>\n'
        f'  <script src="{root}assets/v66_mobile_copy.js" defer></script>\n'
        '</body>\n'
        '</html>\n'
    )


def build() -> None:
    if DIST_DIR.exists():
        shutil.rmtree(DIST_DIR)
    assets_dir = DIST_DIR / 'assets'
    assets_dir.mkdir(parents=True, exist_ok=True)

    # 1. Copy ONLY active adapter and V6.6-F1 presentation assets
    for name in ACTIVE_ADAPTER_FILES:
        src = ADAPTER_DIR / name
        if not src.is_file():
            raise FileNotFoundError(f'Missing required adapter asset: {src}')
        shutil.copy2(src, assets_dir / name)

    for name in ACTIVE_LAYER_FILES:
        src = LAYER_DIR / name
        if not src.is_file():
            raise FileNotFoundError(f'Missing required V6.6-F1 layer asset: {src}')
        shutil.copy2(src, assets_dir / name)

    shell_path = LAYER_DIR / 'v66_shell.fragment.html'
    if not shell_path.is_file():
        raise FileNotFoundError(f'Missing required V6.6-F1 shell fragment: {shell_path}')
    shell_body = shell_path.read_text(encoding='utf-8').strip()

    # 2. Write crisp SVG favicon
    favicon_svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">'
        '<rect width="32" height="32" rx="8" fill="#1f5c43"/>'
        '<circle cx="16" cy="16" r="4.5" fill="none" stroke="#f0f8f2" stroke-width="2.2"/>'
        '<path d="M16 5v4M16 23v4M5 16h4M23 16h4M8.2 8.2l2.8 2.8M21 21l2.8 2.8M8.2 23.8l2.8-2.8M21 11l2.8-2.8" '
        'stroke="#f0f8f2" stroke-width="2" stroke-linecap="round"/>'
        '</svg>'
    )
    (DIST_DIR / 'favicon.svg').write_text(favicon_svg, encoding='utf-8')

    # 3. Render all 12 static multi-page routes
    for out_rel, pub_route, pub_sub, title, depth in PAGES:
        out_path = DIST_DIR / out_rel
        out_path.parent.mkdir(parents=True, exist_ok=True)
        rendered = render_page_html(shell_body, pub_route, pub_sub, title, depth)
        out_path.write_text(rendered, encoding='utf-8', newline='\n')

    # 4. ModelScope Static / GitHub Pages compatibility marker
    (DIST_DIR / '.nojekyll').write_text('', encoding='utf-8')

    # 5. Deterministic manifest + Zero-Leakage Static Audit
    forbidden_patterns = {
        'win_user_path': re.compile(r'C:\\' + 'Users\\|C:/' + 'Users/|/Users/'),
        'api_key_like': re.compile(r'sk-[A-Za-z0-9]{16,}|ghp_[A-Za-z0-9]{20,}'),
        'private_key_pem': re.compile(r'-----BEGIN [A-Z ]*PRIVATE KEY-----'),
    }

    manifest_files = []
    leaks = []
    total_bytes = 0
    for f in sorted(DIST_DIR.rglob('*')):
        if not f.is_file() or f.name == 'BUILD_MANIFEST.json':
            continue
        raw = f.read_bytes()
        total_bytes += len(raw)
        rel = f.relative_to(DIST_DIR).as_posix()
        manifest_files.append({
            'path': rel,
            'bytes': len(raw),
            'sha256': hashlib.sha256(raw).hexdigest(),
        })
        txt = raw.decode('utf-8', errors='ignore')
        for k, pat in forbidden_patterns.items():
            if pat.search(txt):
                leaks.append({'file': rel, 'rule': k})

    manifest = {
        'product': 'JobPilot AI V2.0 Public Static Edition (V6.6-F1 Single Active Frontend)',
        'hosting_target': 'ModelScope Static (primary) / Any Static Host',
        'frontend_architecture': 'v66_f1_single_active_multipage',
        'active_assets': list(ACTIVE_ADAPTER_FILES) + list(ACTIVE_LAYER_FILES),
        'file_count': len(manifest_files),
        'total_bytes': total_bytes,
        'zero_leak_audit_passed': len(leaks) == 0,
        'leaks': leaks,
        'files': manifest_files,
    }
    (DIST_DIR / 'BUILD_MANIFEST.json').write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2),
        encoding='utf-8',
        newline='\n',
    )
    print(f'Built dist/: {len(manifest_files)} files, {total_bytes / 1024:.1f} KB, zero_leak_audit={len(leaks) == 0}')
    if leaks:
        print('LEAK DETECTED:', leaks)
        raise SystemExit(2)


if __name__ == '__main__':
    build()
