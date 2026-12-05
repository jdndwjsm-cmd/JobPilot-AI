"""Controlled loopback-only outbound socket guard for public-mock backend process."""
import ipaddress
import socket

_ORIG_CONNECT = socket.socket.connect
_ORIG_CONNECT_EX = socket.socket.connect_ex
_ORIG_CREATE_CONNECTION = socket.create_connection


def _is_loopback_host(host):
    if host in ('localhost', '127.0.0.1', '::1', ''):
        return True
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


def _check_address(sock, address):
    if sock.family in (socket.AF_INET, socket.AF_INET6):
        host = address[0] if isinstance(address, tuple) and address else ''
        if not _is_loopback_host(host):
            raise PermissionError('public-mock outbound network blocked')
    elif hasattr(socket, 'AF_UNIX') and sock.family == socket.AF_UNIX:
        return
    else:
        raise PermissionError('public-mock unsupported socket family blocked')


def _guarded_connect(self, address):
    _check_address(self, address)
    return _ORIG_CONNECT(self, address)


def _guarded_connect_ex(self, address):
    _check_address(self, address)
    return _ORIG_CONNECT_EX(self, address)


def _guarded_create_connection(address, *args, **kwargs):
    host = address[0] if isinstance(address, tuple) and address else ''
    if not _is_loopback_host(host):
        raise PermissionError('public-mock outbound network blocked')
    return _ORIG_CREATE_CONNECTION(address, *args, **kwargs)


socket.socket.connect = _guarded_connect
socket.socket.connect_ex = _guarded_connect_ex
socket.create_connection = _guarded_create_connection
