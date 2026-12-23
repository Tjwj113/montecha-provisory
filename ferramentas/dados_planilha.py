"""Colunas e linhas esperadas, compartilhadas pela criação e importação."""

import json
import subprocess
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
PLANILHA = RAIZ / "docs" / "FICHAS-PRODUTOS.xlsx"
FICHAS = RAIZ / "ferramentas" / "fichas.json"

TECNICA = {
    "codigo": "Código", "dun": "DUN", "ean": "EAN 13", "pesoCaixa": "Peso por caixa",
    "unidadesCaixa": "Unidades por caixa", "validade": "Validade",
}
PORCAO = {"porcao": "Porção", "medidaCaseira": "Medida caseira", "porcoesEmbalagem": "Porções por embalagem"}
VALORES = {"g100": "100 g", "porcao": "Porção", "vd": "%VD"}


def dados_catalogo():
    return json.loads(subprocess.check_output(
        ["node", "-e", "console.log(JSON.stringify({produtos: require('./js/produtos-dados').PRODUTOS, nutrientes: require('./ferramentas/modelo-produto').nutrientes}))"],
        cwd=RAIZ, encoding="utf-8"
    ))


def tabelas(catalogo):
    produtos = catalogo["produtos"]
    nutrientes = catalogo["nutrientes"]
    return {
        "Ficha técnica": (
            ["Slug", "Produto", "Apresentação", *TECNICA.values()],
            [(p["slug"], p["nome"], f) for p in produtos for f in p["formatos"]],
        ),
        "Rótulo": (
            ["Slug", "Produto", *PORCAO.values()],
            [(p["slug"], p["nome"]) for p in produtos],
        ),
        "Nutricional": (
            ["Slug", "Produto", "Nutriente", *VALORES.values()],
            [(p["slug"], p["nome"], rotulo) for p in produtos for _, rotulo in nutrientes],
        ),
    }
