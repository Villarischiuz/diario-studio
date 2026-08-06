from pathlib import Path
from playwright.sync_api import sync_playwright


html_url = (Path(__file__).resolve().parent.parent / "diario-studio.html").as_uri()
console_errors = []
page_errors = []
requests = []

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
    page.on("pageerror", lambda exc: page_errors.append(str(exc)))
    page.on("request", lambda req: requests.append(req.url))
    page.goto(html_url)
    page.wait_for_load_state("networkidle")

    assert page.locator("#brandSub").inner_text() == "Smart Industry Engineering · 58 settimane · 398.5 ore"
    assert page.get_by_role("tab").count() == 11
    assert page.get_by_role("tabpanel").count() == 11
    assert page.locator("#s-oggi").is_visible()

    page.get_by_role("tab", name="Settimana").click()
    assert page.locator("#s-settimana").is_visible()
    page.get_by_role("tab", name="Settimana").press("ArrowRight")
    assert page.locator("#s-percorso").is_visible()

    page.get_by_role("tab", name="Oggi").click()
    first_task = page.locator("#pianoOggi > li").first
    first_task.get_by_role("button", name=lambda name: name.startswith("Aggiungi prova")).click()
    assert page.locator("#taskDialog").is_visible()
    page.locator("#taskEvidenceValue").fill("output smoke test")
    page.locator("#taskEvidenceSave").click()
    assert not page.locator("#taskDialog").is_visible()

    first_task = page.locator("#pianoOggi > li").first
    first_task.locator("select[data-a=status]").select_option("done")
    assert "Completata" in first_task.inner_text()

    page.get_by_role("tab", name="Settimana").click()
    page.locator("#btnChiudiWk").click()
    assert page.locator("#weekDialog").is_visible()
    page.locator("#weekEvidence").fill("smoke://deliverable")
    page.locator("#weekCriterion").check()
    page.locator("input[name=weekDecision][value=parziale]").check()
    page.locator("#weekIncomplete").fill("Restano attività aperte")
    page.locator("#weekSave").click()
    assert not page.locator("#weekDialog").is_visible()
    assert "In corso" in page.locator("#wkMeta").inner_text()

    page.get_by_role("tab", name="Impostazioni").click()
    assert "schema 3, app 3.0.0" in page.locator("#cfgInfo").inner_text()

    assert not page_errors, page_errors
    assert not console_errors, console_errors
    assert requests == [html_url], requests
    print("BROWSER_SMOKE_OK")
    print("tabs=11; evidence=ok; explicit_completion=ok; partial_closure=ok; offline_requests=1")
    browser.close()
