"""¿Hay alguien escuchando en un puerto de esta PC? Se lo pregunta a Windows (menos de 1 ms).

Intentar conectarse a un puerto cerrado no falla enseguida en Windows: hay que esperar a que se
agote el tiempo. Eso le sumaba más de medio segundo a cada apertura de la app.
"""
from __future__ import annotations

import ctypes
import socket
import sys


def _tabla(puerto: int) -> bool:
    ip = ctypes.WinDLL("iphlpapi")
    for familia, fila, pos in ((2, 24, 8), (23, 56, 20)):      # IPv4 e IPv6: tamaño de fila y dónde va el puerto
        largo = ctypes.c_ulong(0)
        ip.GetExtendedTcpTable(None, ctypes.byref(largo), False, familia, 3, 0)    # 3: solo los que escuchan
        for _ in range(4):                                     # la tabla puede crecer entre las dos llamadas
            buf = ctypes.create_string_buffer(largo.value + 1024)
            largo = ctypes.c_ulong(len(buf))
            r = ip.GetExtendedTcpTable(buf, ctypes.byref(largo), False, familia, 3, 0)
            if r != 122:                                       # ERROR_INSUFFICIENT_BUFFER
                break
        if r:
            raise OSError(r, "GetExtendedTcpTable")
        n = int.from_bytes(buf.raw[:4], "little")
        for i in range(n):
            p = 4 + i * fila + pos
            if int.from_bytes(buf.raw[p:p + 2], "big") == puerto:
                return True
    return False


def abierto(puerto: int, espera: float = 0.4) -> bool:
    if sys.platform == "win32":
        try:
            return _tabla(puerto)
        except Exception:
            pass                                               # plan B: conectarse
    try:
        with socket.create_connection(("127.0.0.1", puerto), timeout=espera):
            return True
    except OSError:
        return False
