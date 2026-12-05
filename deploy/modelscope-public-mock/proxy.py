"""Controlled HTTP/1.1 reverse proxy for JobPilot AI public-mock containers.

Listens on 0.0.0.0:7860 and forwards strictly validated requests to loopback 127.0.0.1:8815.
Never rewrites arbitrary Host headers, strips all untrusted forwarding headers, never
fabricates visitor IPs, and enforces conservative global concurrency/rate/size/timeout limits.
"""
import asyncio
from collections import deque
import json
import os
import re
import time

HOST_RE = re.compile(r'(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}')
FC_INTERNAL_HOST_RE = re.compile(
    r'^(?:[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:fcapp\.run|fc\.aliyuncs\.com|ms\.show)'
    r'|localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}'
    r'|192\.168\.\d{1,3}\.\d{1,3}|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3})(?::\d{1,5})?$'
)
INGRESS_MODES = frozenset({'direct', 'modelscope-fc'})
ALLOWED_METHODS = frozenset({'GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'})
FORWARD_HEADER_ALLOWLIST = frozenset({
    'accept',
    'accept-encoding',
    'accept-language',
    'cache-control',
    'content-type',
    'cookie',
    'origin',
    'sec-fetch-dest',
    'sec-fetch-mode',
    'sec-fetch-site',
    'user-agent',
    'x-jobpilot-client',
    'x-jobpilot-workspace',
})
STRIPPED_PREFIXES = ('x-forwarded-',)
STRIPPED_EXACT = frozenset({'forwarded', 'x-real-ip', 'true-client-ip', 'cf-connecting-ip', 'via'})
PUBLIC_FRAME_ANCESTORS = frozenset({'https://www.modelscope.cn'})
CSP = ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")


def _csp(frame_ancestor=None):
    ancestors = frame_ancestor if frame_ancestor else "'none'"
    return ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data:; connect-src 'self'; base-uri 'none'; "
            f"frame-ancestors {ancestors}; form-action 'self'")


def _reject_log(code, detail):
    """Sanitized rejection diagnostics: never logs cookies, tokens, or query values."""
    try:
        print(json.dumps({'event': 'proxy_reject', 'code': code, 'detail': detail},
                         ensure_ascii=False), flush=True)
    except (OSError, ValueError):
        pass

MAX_HEADER_BYTES = 16 * 1024
# ModelScope/FC injects ~60 platform and tracing headers on browser iframe requests;
# 64 was too low. 128 remains bounded by MAX_HEADER_BYTES and the global rate limits.
MAX_HEADERS = 128
MAX_BODY_BYTES = 768 * 1024
HEADER_TIMEOUT = 5.0
BODY_TIMEOUT = 10.0
UPSTREAM_CONNECT_TIMEOUT = 3.0
UPSTREAM_READ_TIMEOUT = 30.0
MAX_CONCURRENCY = 32
GLOBAL_RATE_LIMIT = 600
GLOBAL_RATE_WINDOW = 60.0


def _normalize_host(raw):
    value = raw.strip().lower()
    if value.endswith(':443'):
        value = value[:-4]
    return value


def _error_bytes(status, reason, code, message, csp=CSP):
    body = json.dumps({'error': {'code': code, 'message': message}}, ensure_ascii=False).encode('utf-8')
    headers = (
        f'HTTP/1.1 {status} {reason}\r\n'
        f'Content-Type: application/json; charset=utf-8\r\n'
        f'Content-Length: {len(body)}\r\n'
        f'Connection: close\r\n'
        f'Content-Security-Policy: {csp}\r\n'
        f'X-Content-Type-Options: nosniff\r\n'
        f'Referrer-Policy: no-referrer\r\n'
        f'Cache-Control: no-store\r\n'
        f'Strict-Transport-Security: max-age=31536000\r\n\r\n'
    ).encode('ascii')
    return headers + body


class GlobalRateLimiter:
    def __init__(self, limit=GLOBAL_RATE_LIMIT, window=GLOBAL_RATE_WINDOW):
        self.limit = limit
        self.window = window
        self.events = deque()

    def allow(self):
        now = time.monotonic()
        cutoff = now - self.window
        while self.events and self.events[0] <= cutoff:
            self.events.popleft()
        if len(self.events) >= self.limit:
            return False
        self.events.append(now)
        return True


class PublicMockProxy:
    def __init__(self, public_host, *, upstream_host='127.0.0.1', upstream_port=8815,
                 max_concurrency=MAX_CONCURRENCY, rate_limit=GLOBAL_RATE_LIMIT,
                 rate_window=GLOBAL_RATE_WINDOW, header_timeout=HEADER_TIMEOUT,
                 body_timeout=BODY_TIMEOUT, upstream_timeout=UPSTREAM_READ_TIMEOUT,
                 require_ingress_https=False, ingress_mode='direct', frame_ancestor=None):
        if not HOST_RE.fullmatch(public_host):
            raise ValueError('JOBPILOT_PUBLIC_HOST must be one exact DNS name')
        if upstream_host not in ('127.0.0.1', '::1'):
            raise ValueError('proxy upstream must be loopback only')
        if ingress_mode not in INGRESS_MODES:
            raise ValueError('unsupported proxy ingress mode')
        if frame_ancestor is not None and frame_ancestor not in PUBLIC_FRAME_ANCESTORS:
            raise ValueError('frame ancestor must be one exact allowlisted HTTPS origin')
        self.public_host = public_host
        self.upstream_host = upstream_host
        self.upstream_port = upstream_port
        self.max_concurrency = max_concurrency
        self.active = 0
        self.limiter = GlobalRateLimiter(rate_limit, rate_window)
        self.header_timeout = header_timeout
        self.body_timeout = body_timeout
        self.upstream_timeout = upstream_timeout
        self.require_ingress_https = require_ingress_https
        self.ingress_mode = ingress_mode
        self.frame_ancestor = frame_ancestor
        self.csp = _csp(frame_ancestor)

    async def _send_error(self, writer, status, reason, code, message):
        try:
            writer.write(_error_bytes(status, reason, code, message, self.csp))
            await writer.drain()
            if writer.can_write_eof():
                writer.write_eof()
            await asyncio.sleep(0.01)
        except OSError:
            pass

    async def handle_client(self, reader, writer):
        if self.active >= self.max_concurrency:
            await self._send_error(writer, 503, 'Service Unavailable', 'proxy_busy', '当前访问并发已满，请稍后再试。')
            writer.close()
            try:
                await writer.wait_closed()
            except OSError:
                pass
            return
        self.active += 1
        try:
            await self._process(reader, writer)
        finally:
            self.active -= 1
            try:
                writer.close()
                await writer.wait_closed()
            except OSError:
                pass

    async def _read_head(self, reader):
        buf = bytearray()
        while True:
            chunk = await asyncio.wait_for(reader.read(4096), timeout=self.header_timeout)
            if not chunk:
                return None, b''
            buf.extend(chunk)
            idx = buf.find(b'\r\n\r\n')
            if idx != -1:
                return bytes(buf[:idx]), bytes(buf[idx + 4:])
            if len(buf) > MAX_HEADER_BYTES:
                raise OverflowError('header_too_large')

    async def _process(self, reader, writer):
        try:
            raw_head, remainder = await self._read_head(reader)
        except asyncio.TimeoutError:
            await self._send_error(writer, 408, 'Request Timeout', 'request_timeout', '请求头超时。')
            return
        except OverflowError:
            await self._send_error(writer, 431, 'Request Header Fields Too Large', 'header_too_large', '请求头过大。')
            return
        except OSError:
            return
        if raw_head is None:
            return

        if not self.limiter.allow():
            await self._send_error(writer, 429, 'Too Many Requests', 'rate_limited', '当前在线体验访问频繁，请稍后再试。')
            return

        lines = raw_head.split(b'\r\n')
        if not lines or len(lines) - 1 > MAX_HEADERS:
            names = []
            for raw_line in lines[1:]:
                if b':' in raw_line:
                    names.append(raw_line.split(b':', 1)[0].decode('ascii', 'ignore').strip().lower())
            _reject_log('invalid_request', {'headers': len(lines) - 1, 'limit': MAX_HEADERS,
                                            'names': names[:80]})
            await self._send_error(writer, 400, 'Bad Request', 'invalid_request', '请求格式无效。')
            return
        try:
            req_line = lines[0].decode('ascii')
            method, target, version = req_line.split(' ')
        except (UnicodeDecodeError, ValueError):
            _reject_log('invalid_request_line', {'spaces': lines[0].count(b' '),
                                                 'prefix': lines[0][:16].decode('ascii', 'ignore')})
            await self._send_error(writer, 400, 'Bad Request', 'invalid_request', '请求行无效。')
            return
        if method not in ALLOWED_METHODS or version not in ('HTTP/1.1', 'HTTP/1.0'):
            _reject_log('invalid_method', {'method': method[:12], 'version': version[:16]})
            await self._send_error(writer, 400, 'Bad Request', 'invalid_request', '不支持的请求方法或协议版本。')
            return
        if not target.startswith('/') or target.startswith('//') or any(ord(c) < 32 or ord(c) == 127 for c in target):
            _reject_log('invalid_target', {'prefix': target[:24], 'length': len(target),
                                           'has_query': '?' in target})
            await self._send_error(writer, 400, 'Bad Request', 'invalid_target', '请求路径无效。')
            return

        hosts = []
        forwarded_hosts = []
        forwarded_protos = []
        content_lengths = []
        has_te = False
        safe_headers = []
        for raw_line in lines[1:]:
            if b':' not in raw_line:
                await self._send_error(writer, 400, 'Bad Request', 'invalid_header', '请求头无效。')
                return
            name_b, val_b = raw_line.split(b':', 1)
            try:
                name = name_b.decode('ascii').strip()
                value = val_b.decode('latin-1').strip()
            except UnicodeDecodeError:
                await self._send_error(writer, 400, 'Bad Request', 'invalid_header', '请求头编码无效。')
                return
            if not name or any(ch.isspace() for ch in name) or '\r' in value or '\n' in value:
                await self._send_error(writer, 400, 'Bad Request', 'invalid_header', '请求头格式无效。')
                return
            lower = name.lower()
            if lower == 'host':
                hosts.append(value)
            elif lower == 'x-forwarded-host':
                forwarded_hosts.append(value)
            elif lower == 'x-forwarded-proto':
                forwarded_protos.append(value.lower())
            elif lower == 'transfer-encoding':
                has_te = True
            elif lower == 'content-length':
                content_lengths.append(value)
            elif lower in STRIPPED_EXACT or lower.startswith(STRIPPED_PREFIXES):
                continue
            elif lower in FORWARD_HEADER_ALLOWLIST:
                safe_headers.append((name, value))

        if has_te or len(content_lengths) > 1:
            await self._send_error(writer, 400, 'Bad Request', 'invalid_framing', '请求体编码不受支持。')
            return

        # Strict exact Host verification: never rewrite an arbitrary Host into public_host.
        if self.ingress_mode == 'modelscope-fc':
            # ModelScope Alibaba Cloud FC gateway passes the external hostname via X-Forwarded-Host
            # and sets Host to either public_host or an FC internal service address.
            raw_host = hosts[0].strip().lower() if len(hosts) == 1 else ''
            host_ok = len(hosts) == 1 and (
                _normalize_host(raw_host) == self.public_host or bool(FC_INTERNAL_HOST_RE.fullmatch(raw_host))
            )
            xfh_ok = len(forwarded_hosts) == 1 and _normalize_host(forwarded_hosts[0]) == self.public_host
            if not (host_ok and xfh_ok):
                await self._send_error(writer, 400, 'Bad Request', 'invalid_host', '请求主机无效。')
                return
        else:
            if len(hosts) != 1 or _normalize_host(hosts[0]) != self.public_host:
                await self._send_error(writer, 400, 'Bad Request', 'invalid_host', '请求主机无效。')
                return
            if forwarded_hosts:
                if len(forwarded_hosts) != 1 or _normalize_host(forwarded_hosts[0]) != self.public_host:
                    await self._send_error(writer, 400, 'Bad Request', 'invalid_host', '转发主机与配置不匹配。')
                    return
        if forwarded_protos:
            if any(proto != 'https' for proto in forwarded_protos):
                await self._send_error(writer, 403, 'Forbidden', 'untrusted_proxy', '需要可信 HTTPS 入口。')
                return
        elif self.require_ingress_https:
            await self._send_error(writer, 403, 'Forbidden', 'untrusted_proxy', '需要可信 HTTPS 入口。')
            return

        body_len = 0
        if content_lengths:
            if not content_lengths[0].isdigit():
                await self._send_error(writer, 400, 'Bad Request', 'invalid_length', '请求长度无效。')
                return
            body_len = int(content_lengths[0])
            if body_len > MAX_BODY_BYTES:
                await self._send_error(writer, 413, 'Payload Too Large', 'request_too_large', '请求超过大小上限。')
                return

        body = bytearray(remainder)
        if len(body) > body_len:
            body = body[:body_len]
        try:
            while len(body) < body_len:
                need = body_len - len(body)
                chunk = await asyncio.wait_for(reader.read(min(16384, need)), timeout=self.body_timeout)
                if not chunk:
                    await self._send_error(writer, 400, 'Bad Request', 'incomplete_body', '请求体不完整。')
                    return
                body.extend(chunk)
        except asyncio.TimeoutError:
            await self._send_error(writer, 408, 'Request Timeout', 'body_timeout', '请求体读取超时。')
            return

        # Forward to loopback upstream with strictly stripped forwarding headers and single Host/proto.
        upstream_lines = [
            f'{method} {target} HTTP/1.1',
            f'Host: {self.public_host}',
            'X-Forwarded-Proto: https',
            'Connection: close',
        ]
        if body_len or method in ('POST', 'PUT', 'PATCH', 'DELETE'):
            upstream_lines.append(f'Content-Length: {body_len}')
        for name, value in safe_headers:
            upstream_lines.append(f'{name}: {value}')
        payload = ('\r\n'.join(upstream_lines) + '\r\n\r\n').encode('latin-1') + bytes(body)

        try:
            up_reader, up_writer = await asyncio.wait_for(
                asyncio.open_connection(self.upstream_host, self.upstream_port),
                timeout=UPSTREAM_CONNECT_TIMEOUT,
            )
        except (OSError, asyncio.TimeoutError):
            await self._send_error(writer, 502, 'Bad Gateway', 'upstream_unavailable', '本地模拟服务暂不可用。')
            return

        try:
            up_writer.write(payload)
            await up_writer.drain()
            while True:
                chunk = await asyncio.wait_for(up_reader.read(65536), timeout=self.upstream_timeout)
                if not chunk:
                    break
                writer.write(chunk)
                await writer.drain()
        except (OSError, asyncio.TimeoutError):
            pass
        finally:
            try:
                up_writer.close()
                await up_writer.wait_closed()
            except OSError:
                pass


async def serve(listen_host='0.0.0.0', listen_port=7860, **kwargs):
    public_host = kwargs.pop('public_host', None) or os.environ.get('JOBPILOT_PUBLIC_HOST', '').strip().lower()
    frame_ancestor = (kwargs.pop('frame_ancestor', None)
                      or os.environ.get('JOBPILOT_PUBLIC_FRAME_ANCESTOR', '').strip() or None)
    proxy = PublicMockProxy(public_host, frame_ancestor=frame_ancestor, **kwargs)
    server = await asyncio.start_server(proxy.handle_client, listen_host, listen_port, backlog=64)
    return server, proxy


def main():
    listen_port = int(os.environ.get('JOBPILOT_PROXY_PORT', '7860'))
    upstream_port = int(os.environ.get('JOBPILOT_APP_PORT', '8815'))
    require_https = os.environ.get('JOBPILOT_PROXY_REQUIRE_HTTPS_HEADER') == '1'

    async def runner():
        server, _ = await serve(
            '0.0.0.0',
            listen_port,
            upstream_host='127.0.0.1',
            upstream_port=upstream_port,
            require_ingress_https=require_https,
        )
        async with server:
            await server.serve_forever()

    asyncio.run(runner())


if __name__ == '__main__':
    main()
