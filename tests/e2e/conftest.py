import os
import socket
import subprocess
import time
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / "dist"
PORT = 4329
BASE = f"http://127.0.0.1:{PORT}"


def _wait_port(port, timeout=10):
    end = time.time() + timeout
    while time.time() < end:
        with socket.socket() as s:
            if s.connect_ex(("127.0.0.1", port)) == 0:
                return
        time.sleep(0.1)
    raise RuntimeError("static server did not start")


@pytest.fixture(scope="session")
def server():
    assert DIST.exists(), "run `npm run build` first"
    proc = subprocess.Popen(
        ["python3", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "-d", str(DIST)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    _wait_port(PORT)
    yield BASE
    proc.terminate()
    proc.wait()


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=swiftshader", "--disable-gpu"])
        yield b
        b.close()


@pytest.fixture
def page(browser, server):
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    # Keep tests off the live exchange-rate service; tests that need it route their own fixture.
    ctx.route("https://open.er-api.com/**", lambda route: route.abort())
    pg = ctx.new_page()
    pg.set_default_timeout(5000)
    errors = []
    # Chromium reports a skipped cross-document view transition (a service worker activating mid-navigation) as an
    # uncaught InvalidStateError with no script frame; the navigation itself completes. Not a page bug.
    pg.on("pageerror", lambda e: "Transition was aborted because of invalid state" in str(e) or errors.append(str(e)))
    pg.errors = errors
    yield pg
    ctx.close()


@pytest.fixture
def base(server):
    return server
