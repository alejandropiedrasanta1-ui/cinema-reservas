"""Interfaz de respaldo del lanzador con Qt, para PC sin WebView2. launcher.py la importa solo
si la necesita, para no retrasar cada apertura."""
from __future__ import annotations

import sys
import threading

from PySide6.QtCore import QRectF, Qt, QTimer, Signal
from PySide6.QtGui import QColor, QFont, QLinearGradient, QPainter
from PySide6.QtWidgets import QApplication, QLabel, QMessageBox

import license_core as lic
from license_ui import ask_license
from ui_common import Frameless, GradientButton, font, paint_bokeh

TEAL, BRONZE = "#14808a", "#a97a4c"


# ── splash de arranque ───────────────────────────────────────────
class Splash(Frameless):
    status = Signal(float, str, str)
    failed = Signal(str, str)
    done = Signal()

    def __init__(self):
        super().__init__()
        self.setFixedSize(600, 330)
        self.drag_height = 330
        self.pct = self.shown = 0.0
        self.bad = False
        self.t = QLabel("Iniciando…", self)
        self.t.setGeometry(0, 168, 600, 34)
        self.t.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.t.setFont(font(14, QFont.Weight.DemiBold))
        self.t.setStyleSheet("color:#fff;background:transparent;")
        self.d = QLabel("", self)
        self.d.setGeometry(40, 244, 520, 40)
        self.d.setWordWrap(True)
        self.d.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.d.setFont(font(9.5, QFont.Weight.Normal, "Consolas"))
        self.d.setStyleSheet("color:#8fa4ab;background:transparent;")
        self.retry = GradientButton("Reintentar", TEAL, BRONZE, self, 44)
        self.retry.setGeometry(220, 276, 160, 44)
        self.retry.hide()
        self.status.connect(self._status)
        self.failed.connect(self._failed)
        tm = QTimer(self)
        tm.timeout.connect(self._tick)
        tm.start(16)
        self.center()

    def paint_bg(self, p: QPainter, r: QRectF):
        g = QLinearGradient(r.topLeft(), r.bottomRight())
        g.setColorAt(0, QColor("#06222c"))
        g.setColorAt(1, QColor("#2c2926"))
        p.fillRect(r, g)
        paint_bokeh(p, r, 5, ["#7fe3ee", "#f1c28a", "#ffffff"], 18)
        p.setPen(QColor("#ffffff"))
        p.setFont(font(24, QFont.Weight.Black))
        p.drawText(QRectF(0, 40, r.width(), 44), Qt.AlignmentFlag.AlignCenter, "CINEMA RESERVAS")
        p.setPen(QColor("#8fa4ab"))
        p.setFont(font(9, QFont.Weight.DemiBold))
        p.drawText(QRectF(0, 86, r.width(), 22), Qt.AlignmentFlag.AlignCenter,
                   "G E S T O R   D E   R E S E R V A S")
        tr = QRectF(100, 218, 400, 10)
        p.setPen(Qt.PenStyle.NoPen)
        p.setBrush(QColor("#1d3340"))
        p.drawRoundedRect(tr, 5, 5)
        w = max(10.0, tr.width() * self.shown / 100)
        p.setBrush(QColor("#ff6b6b") if self.bad else QColor("#2bb9c4"))
        p.drawRoundedRect(QRectF(tr.left(), tr.top(), w, tr.height()), 5, 5)

    def _status(self, pct, title, detail):
        if pct >= 0:
            self.pct = pct
        if title:
            self.t.setText(title)
            self.t.setStyleSheet("color:#fff;background:transparent;")
        if detail is not None:
            self.d.setText(detail[:160])

    def _failed(self, title, detail):
        self.bad = True
        self.pct = 100
        self.t.setText(title)
        self.t.setStyleSheet("color:#ff8f8f;background:transparent;")
        self.d.setText(detail)
        self.retry.show()

    def _tick(self):
        self.shown += (self.pct - self.shown) * 0.15
        self.update()


def uninstall(do_uninstall) -> int:
    box = QMessageBox(QMessageBox.Icon.Question, "Desinstalar Cinema Reservas",
                      "¿Desinstalar Cinema Reservas?\n\nTus reservas y respaldos (carpeta app) se pueden conservar.")
    keep = box.addButton("Desinstalar y conservar mis datos", QMessageBox.ButtonRole.AcceptRole)
    wipe = box.addButton("Desinstalar todo", QMessageBox.ButtonRole.DestructiveRole)
    box.addButton("Cancelar", QMessageBox.ButtonRole.RejectRole)
    box.exec()
    c = box.clickedButton()
    if c not in (keep, wipe):
        return 0
    do_uninstall(c is wipe)
    QMessageBox.information(None, "Cinema Reservas", "Cinema Reservas se desinstalo correctamente.")
    return 0


def main(arg: str, st, starter, version, do_uninstall) -> int:
    app = QApplication(sys.argv)
    app.setStyle("Fusion")
    if arg == "--uninstall":
        return uninstall(do_uninstall)

    if not st.valid:
        if not ask_license(app, version(), lic.screen_reason(st)):
            return 0

    from types import SimpleNamespace
    splash = Splash()
    splash.show()
    splash.setWindowOpacity(1.0)
    ui = SimpleNamespace(status=splash.status.emit, failed=splash.failed.emit, done=splash.done.emit)

    def go():
        splash.retry.hide()
        splash.bad = False
        splash.pct = splash.shown = 0
        ui.status(20, "Preparando…", "")
        threading.Thread(target=starter, args=(ui,), daemon=True).start()

    splash.retry.clicked.connect(go)
    splash.done.connect(lambda: QTimer.singleShot(1500, app.quit))
    QTimer.singleShot(250, go)
    return app.exec()
