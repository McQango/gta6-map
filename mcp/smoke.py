import json, pathlib
from playwright.sync_api import sync_playwright

"""Run from the repo root with MCP Inspector on PATH and the loopback server running."""
import os
import subprocess


def inspect(method, *args):
    raw = subprocess.check_output(
        [
            "mcp-inspector",
            "--cli",
            os.getenv("MAP_ENDPOINT", "http://127.0.0.1:8788/mcp"),
            "--transport",
            "http",
            "--method",
            method,
            *args,
        ]
    )
    return json.loads(raw)


tools = inspect("tools/list")["tools"]
assert len(tools) == 13
inputs = {
    "search_locations": ["query=prison"],
    "get_location_details": ["id=L527"],
    "find_nearby_activities": ["originId=L527"],
    "update_gameplay_progress": ["completionPercent=75"],
    "find_vehicles": ["kind=randy"],
    "show_map": ['ids=["L527","L914"]', "route=true"],
    "export_map_snapshot": ['ids=["L527"]'],
}
for tool in tools:
    name = tool["name"]
    args = inputs.get(name, [])
    value = inspect(
        "tools/call", "--tool-name", name, *(["--tool-arg", *args] if args else [])
    )
    assert not value.get("isError"), name
    content = value["structuredContent"]
    assert content["profile"] == "disconnected"
    if name == "show_map":
        result = value
    if name == "update_gameplay_progress":
        assert content["saved"] is False
    if name == "search_locations":
        assert content["results"][0]["id"] == "L527"
doc = inspect("resources/read", "--uri", "ui://leonida/map-v1.html")["contents"][0][
    "text"
]
with sync_playwright() as p:
    b = (
        p.webkit.launch()
        if os.getenv("WEBKIT")
        else p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    )
    for width in [390, 1100]:
        page = b.new_page(viewport=dict(width=width, height=844))
        page.on("pageerror", lambda e: print("error", str(e)[:180]))
        page.on("console", lambda m: print(m.text[:140]) if m.type == "error" else None)
        page.route(
            "https://mcqango.github.io/gta6-map/**",
            lambda r: (
                r.fulfill(
                    path="public/" + r.request.url.split("/gta6-map/")[1],
                    headers={"Access-Control-Allow-Origin": "*"},
                )
                if pathlib.Path(
                    "public/" + r.request.url.split("/gta6-map/")[1]
                ).exists()
                else r.abort()
            ),
        )
        page.set_content(
            '<body style="margin:0"><iframe style="width:100%;height:800px;border:none"></iframe>'
        )
        page.evaluate(
            """([doc,data])=>{
  let f=document.querySelector('iframe')
  window.onmessage=({data:d})=>{
  const send=t=>f.contentWindow.postMessage({jsonrpc:'2.0',...t},'*')
  if(d.method==='ui/initialize')send({id:d.id,result:{protocolVersion:d.params.protocolVersion,hostInfo:{name:'test',version:'1'},hostCapabilities:{openLinks:{}},hostContext:{displayMode:'inline',availableDisplayModes:['inline','fullscreen']}}})
  if(d.method==='ui/notifications/initialized')send({method:'ui/notifications/tool-result',params:data})
  if(d.method==='ui/open-link'){window.url=d.params.url;send({id:d.id,result:{}})}
  if(d.method==='ui/request-display-mode')send({id:d.id,result:d.params})
  };f.srcdoc=doc}""",
            [doc, result],
        )
        f = page.frames[1]
        page.set_default_timeout(5000)
        page.wait_for_timeout(1100)
        print(
            width,
            f.locator("body").inner_text()[:170],
            f.locator("img.leaflet-tile-loaded").count(),
        )
        assert f.locator("img.leaflet-tile-loaded").count() > 0
        f.locator(".linked-target").first.click(force=True)
        print(f.locator("footer").inner_text())
        f.locator("nav button").first.click()
        f.locator("input").last.uncheck()
        f.locator("nav button").first.click()
        assert f.locator(".linked-target").count() == 1
        f.get_by_text("Website", exact=False).click()
        page.wait_for_timeout(150)
        assert "stop=L527&" in page.evaluate("window.url")
        f.get_by_text("Expand").click()
        f.get_by_text("Shrink").click()
        f.get_by_text("PNG", exact=True).click()
        f.locator("dialog img").wait_for()
        print("png", f.locator("dialog img").evaluate("i=>i.naturalWidth"))
        page.close()
