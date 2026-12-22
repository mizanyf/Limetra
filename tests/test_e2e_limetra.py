import json
import subprocess
import unittest
import urllib.error
import urllib.request
from playwright.sync_api import sync_playwright

FE_URL = "http://localhost:3000"
BE_URL = "http://localhost:4000"
PSQL_PATH = r"C:\laragon\bin\postgresql\postgresql\bin\psql.exe"
TEST_EMAIL = "e2e_pytest_limetra@example.com"


def api_request(method: str, path: str, body: dict | None = None, headers: dict | None = None):
    req_headers = {"Content-Type": "application/json", **(headers or {})}
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(f"{BE_URL}{path}", data=data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=10) as res:
            return res.status, json.loads(res.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        return err.code, json.loads(err.read().decode("utf-8"))


class LimetraBackendAuthTests(unittest.TestCase):
    def tearDown(self):
        # Best-effort cleanup of synthetic test account from PostgreSQL
        try:
            subprocess.run(
                [
                    PSQL_PATH,
                    "-U", "postgres",
                    "-h", "127.0.0.1",
                    "-p", "5432",
                    "-d", "limetra",
                    "-c", f"DELETE FROM users WHERE email = '{TEST_EMAIL}';",
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=5,
                check=False,
            )
        except Exception:
            pass

    def test_be_health_and_db_connected(self):
        status, data = api_request("GET", "/api/health")
        self.assertEqual(status, 200)
        self.assertEqual(data.get("status"), "ok")
        self.assertEqual(data.get("database"), "connected")

    def test_be_auth_full_lifecycle(self):
        payload = {
            "fullName": "Pengguna Uji",
            "brandName": "Studio Uji",
            "email": TEST_EMAIL,
            "password": "password123",
        }
        status, reg = api_request("POST", "/api/auth/register", payload)
        self.assertEqual(status, 201)
        self.assertEqual(reg["user"]["role"], "brand")
        self.assertNotIn("password_hash", reg["user"])
        self.assertTrue(bool(reg.get("token")))

        # Duplicate register must return 409
        dup_status, _ = api_request("POST", "/api/auth/register", payload)
        self.assertEqual(dup_status, 409)

        # Wrong password must return 401
        bad_status, _ = api_request(
            "POST", "/api/auth/login", {"email": TEST_EMAIL, "password": "wrong"}
        )
        self.assertEqual(bad_status, 401)

        # Valid login must return 200 + token
        ok_status, login = api_request(
            "POST", "/api/auth/login", {"email": TEST_EMAIL, "password": "password123", "remember": True}
        )
        self.assertEqual(ok_status, 200)
        token = login["token"]

        # /api/auth/me with Bearer token must return matching user
        me_status, me = api_request("GET", "/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(me_status, 200)
        self.assertEqual(me["user"]["email"], TEST_EMAIL)


class LimetraFrontendE2ETests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(headless=True)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()

    def _new_page(self, width=1440, height=900):
        page = self.browser.new_page(viewport={"width": width, "height": height})
        errors = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        return page, errors

    def test_landing_hero_images_and_threejs(self):
        page, errors = self._new_page()
        res = page.goto(FE_URL, wait_until="networkidle")
        page.wait_for_timeout(400)
        self.assertEqual(res.status, 200)
        self.assertGreater(page.locator("#beranda canvas").count(), 0)
        broken = page.eval_on_selector_all(
            "img", "els => els.filter(e => !e.complete || e.naturalWidth === 0).map(e => e.src)"
        )
        self.assertEqual(broken, [])
        self.assertEqual(errors, [])
        page.close()

    def test_navbar_centered_and_active_underline(self):
        page, errors = self._new_page(1440, 900)
        page.goto(FE_URL, wait_until="networkidle")
        page.wait_for_timeout(300)

        nav_box = page.locator("header nav").first.bounding_box()
        self.assertAlmostEqual(nav_box["x"] + nav_box["width"] / 2, 720.0, delta=1.5)
        indicator = page.locator("header nav [data-nav-indicator='true']")
        self.assertEqual(float(indicator.evaluate("el => getComputedStyle(el).opacity")), 0.0)

        # Scroll to #fitur and verify GSAP sliding underline becomes visible
        page.locator("#fitur").scroll_into_view_if_needed()
        page.evaluate("() => { const r = document.getElementById('fitur').getBoundingClientRect(); window.scrollBy(0, r.top - 80); }")
        page.wait_for_timeout(450)
        self.assertGreater(float(indicator.evaluate("el => getComputedStyle(el).opacity")), 0.9)
        self.assertEqual(errors, [])
        page.close()

    def test_hero_fadeout_on_scroll(self):
        page, errors = self._new_page(1440, 900)
        page.goto(FE_URL, wait_until="networkidle")
        page.wait_for_timeout(300)
        op_top = float(page.locator("#beranda h1").evaluate("el => getComputedStyle(el.parentElement).opacity"))
        self.assertEqual(op_top, 1.0)

        page.evaluate("window.scrollTo(0, 380)")
        page.wait_for_timeout(300)
        op_scrolled = float(page.locator("#beranda h1").evaluate("el => getComputedStyle(el.parentElement).opacity"))
        pe_scrolled = page.locator("#beranda h1").evaluate("el => getComputedStyle(el.parentElement).pointerEvents")
        self.assertEqual(op_scrolled, 0.0)
        self.assertEqual(pe_scrolled, "none")
        self.assertEqual(errors, [])
        page.close()

    def test_stepper_auto_advance_and_manual_click(self):
        page, errors = self._new_page(1440, 900)
        page.goto(FE_URL, wait_until="networkidle")
        page.locator("#cara-kerja").scroll_into_view_if_needed()
        page.wait_for_timeout(300)

        def active_step():
            return page.locator('#cara-kerja button[aria-pressed="true"]').get_attribute("data-step-id")

        self.assertEqual(active_step(), "1")
        page.wait_for_timeout(4400)
        self.assertEqual(active_step(), "2")
        page.locator('#cara-kerja button[data-step-id="4"]').click()
        page.wait_for_timeout(400)
        self.assertEqual(active_step(), "4")
        self.assertEqual(errors, [])
        page.close()

    def test_tentang_kami_page(self):
        page, errors = self._new_page()
        res = page.goto(f"{FE_URL}/tentang-kami", wait_until="networkidle")
        page.wait_for_timeout(300)
        self.assertEqual(res.status, 200)
        body = page.locator("body").inner_text()
        self.assertIn("Mochammad Al Mizan Ya Hafidl", body)
        self.assertIn("Daffa Ahmad Al Attas", body)
        broken = page.eval_on_selector_all(
            "img", "els => els.filter(e => !e.complete || e.naturalWidth === 0).map(e => e.src)"
        )
        self.assertEqual(broken, [])
        self.assertEqual(errors, [])
        page.close()

    def test_custom_404_page(self):
        page, _ = self._new_page(1440, 900)
        res = page.goto(f"{FE_URL}/slug-tidak-ada-e2e", wait_until="networkidle")
        page.wait_for_timeout(300)
        self.assertEqual(res.status, 404)
        self.assertEqual(page.locator("h1").inner_text().strip(), "Halaman Tidak Ditemukan")
        self.assertGreater(page.locator("canvas").count(), 0)
        self.assertLessEqual(page.locator("h1").bounding_box()["height"], 80)
        self.assertLessEqual(page.locator("main p").first.bounding_box()["height"], 32)
        page.close()

    def test_auth_pages_split_layout_consistency(self):
        for vw, vh in [(1280, 720), (1440, 900)]:
            page, errors = self._new_page(vw, vh)
            r_login = page.goto(f"{FE_URL}/masuk", wait_until="networkidle")
            page.wait_for_timeout(250)
            a_login = page.locator("aside").bounding_box()
            s_login = page.evaluate("() => document.documentElement.scrollHeight")

            r_reg = page.goto(f"{FE_URL}/daftar", wait_until="networkidle")
            page.wait_for_timeout(250)
            a_reg = page.locator("aside").bounding_box()
            s_reg = page.evaluate("() => document.documentElement.scrollHeight")

            self.assertEqual(r_login.status, 200)
            self.assertEqual(r_reg.status, 200)
            self.assertAlmostEqual(a_login["width"], a_reg["width"], delta=0.5)
            self.assertAlmostEqual(a_login["height"], a_reg["height"], delta=0.5)
            self.assertEqual(s_login, s_reg)

            # Ensure no real team member name leaked into fullName placeholder
            ph = page.locator("#auth-fullname").get_attribute("placeholder") or ""
            self.assertNotIn("Daffa", ph)
            self.assertEqual(errors, [])
            page.close()

    def test_mobile_no_horizontal_overflow(self):
        for route in ["/", "/masuk", "/daftar", "/tentang-kami"]:
            page, errors = self._new_page(390, 844)
            page.goto(f"{FE_URL}{route}", wait_until="networkidle")
            page.wait_for_timeout(250)
            overflow = page.evaluate("() => document.documentElement.scrollWidth > document.documentElement.clientWidth")
            self.assertFalse(overflow, f"Horizontal overflow detected on {route}")
            self.assertEqual(errors, [])
            page.close()


if __name__ == "__main__":
    unittest.main(verbosity=2)
