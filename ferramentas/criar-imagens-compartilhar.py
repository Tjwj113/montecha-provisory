import json
import subprocess
from pathlib import Path

from PIL import Image, ImageOps

RAIZ = Path(__file__).resolve().parents[1]


def main():
    produtos = json.loads(subprocess.check_output(
        ["node", "-e", "console.log(JSON.stringify(require('./js/produtos-dados').PRODUTOS))"],
        cwd=RAIZ, encoding="utf-8"
    ))
    destino = RAIZ / "img" / "compartilhar"
    destino.mkdir(exist_ok=True)
    for produto in produtos:
        origem = RAIZ / "img" / "produtos" / f"{produto['foto']}-embalagem.webp"
        with Image.open(origem) as foto:
            foto = ImageOps.contain(foto.convert("RGB"), (1200, 630), Image.Resampling.LANCZOS)
            imagem = Image.new("RGB", (1200, 630), "#F8F5F1")
            imagem.paste(foto, ((1200 - foto.width) // 2, (630 - foto.height) // 2))
            imagem.save(destino / f"{produto['slug']}.jpg", quality=92, optimize=True)
    print(f"{len(produtos)} imagens de compartilhamento geradas.")


if __name__ == "__main__":
    main()
