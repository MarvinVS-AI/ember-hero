"""Gera uma imagem com a API Gemini a partir de um prompt + imagens de referência.

Uso:
  python gerar.py saida.png "prompt..." ref1.webp [ref2.png ...] [--modelo NOME] [--aspecto 16:9]
Tenta os modelos em ordem até um funcionar (cota/erro passa para o próximo).
Precisa de $env:GEMINI_API_KEY.
"""
import base64, json, mimetypes, os, sys, urllib.request, urllib.error

MODELOS = ["gemini-3-pro-image", "nano-banana-pro-preview", "gemini-3.1-flash-image", "gemini-2.5-flash-image"]


def chamar(modelo, prompt, refs, aspecto):
    parts = [{"text": prompt}]
    for r in refs:
        mime = mimetypes.guess_type(r)[0] or "image/png"
        if r.endswith(".webp"):
            mime = "image/webp"
        with open(r, "rb") as f:
            parts.append({"inline_data": {"mime_type": mime, "data": base64.b64encode(f.read()).decode()}})
    cfg = {"responseModalities": ["IMAGE", "TEXT"]}
    if aspecto:
        cfg["imageConfig"] = {"aspectRatio": aspecto}
    body = json.dumps({"contents": [{"parts": parts}], "generationConfig": cfg}).encode()
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent"
    req = urllib.request.Request(url, data=body, headers={
        "Content-Type": "application/json", "x-goog-api-key": os.environ["GEMINI_API_KEY"]})
    with urllib.request.urlopen(req, timeout=300) as resp:
        return json.load(resp)


def main():
    args = sys.argv[1:]
    modelos, aspecto = MODELOS, None
    if "--modelo" in args:
        i = args.index("--modelo"); modelos = [args[i + 1]]; del args[i:i + 2]
    if "--aspecto" in args:
        i = args.index("--aspecto"); aspecto = args[i + 1]; del args[i:i + 2]
    saida, prompt, refs = args[0], args[1], args[2:]
    for m in modelos:
        try:
            data = chamar(m, prompt, refs, aspecto)
        except urllib.error.HTTPError as e:
            print(f"[{m}] HTTP {e.code}: {e.read().decode()[:300]}")
            continue
        for c in data.get("candidates", []):
            for p in c.get("content", {}).get("parts", []):
                d = p.get("inlineData") or p.get("inline_data")
                if d:
                    with open(saida, "wb") as f:
                        f.write(base64.b64decode(d["data"]))
                    print(f"[{m}] OK -> {saida} ({d.get('mimeType')})")
                    return
                if "text" in p:
                    print(f"[{m}] texto: {p['text'][:200]}")
        print(f"[{m}] sem imagem: {json.dumps(data)[:300]}")
    sys.exit(1)


if __name__ == "__main__":
    main()
