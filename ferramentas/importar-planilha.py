import json
import re
from datetime import date
from pathlib import Path
from tempfile import NamedTemporaryFile

from openpyxl import load_workbook

from dados_planilha import FICHAS, PLANILHA, PORCAO, TECNICA, VALORES, dados_catalogo, tabelas


def texto(valor, decimal=False):
    if valor is None:
        return ""
    if isinstance(valor, bool):
        raise ValueError("use texto ou número, sem valores lógicos")
    if isinstance(valor, date):
        raise ValueError("use texto, sem datas automáticas do Excel")
    valor = str(valor).strip()
    if decimal and re.fullmatch(r"[+-]?\d+\.\d+", valor):
        valor = valor.replace(".", ",")
    return valor


def validar_codigo(valor, tamanho, nome):
    if not valor or valor == "Não se aplica":
        return
    if not re.fullmatch(rf"[0-9]{{{tamanho}}}", valor):
        raise ValueError(f"{nome} deve ter {tamanho} dígitos")
    soma = sum(int(d) * (3 if i % 2 == 0 else 1)
               for i, d in enumerate(reversed(valor[:-1])))
    if int(valor[-1]) != (-soma) % 10:
        raise ValueError(f"{nome} com dígito verificador incorreto")


def ler_aba(wb, nome, cabecalho, esperadas):
    if nome not in wb.sheetnames:
        raise ValueError(f"Aba {nome}, linha 1: aba não encontrada")
    aba = wb[nome]
    if [aba.cell(1, i).value for i in range(1, len(cabecalho) + 1)] != cabecalho:
        raise ValueError(f"Aba {nome}, linha 1: cabeçalho alterado")
    chaves = set(esperadas)
    fixas = len(esperadas[0])
    dados = {}
    for numero, linha in enumerate(aba.iter_rows(min_row=2), 2):
        if all(c.value is None for c in linha):
            continue
        try:
            if any(c.data_type == "f" for c in linha):
                raise ValueError("não use fórmulas")
            colunas_decimais = {
                "Ficha técnica": {6, 7},
                "Rótulo": {2, 4},
                "Nutricional": {3, 4, 5},
            }[nome]
            valores = [texto(c.value, i in colunas_decimais) for i, c in enumerate(linha)]
            chave = tuple(valores[:fixas])
            if chave not in chaves:
                raise ValueError("slug, produto, apresentação ou nutriente desconhecido")
            if chave in dados:
                raise ValueError("linha repetida")
            if any(valores[len(cabecalho):]):
                raise ValueError("colunas adicionais preenchidas")
            campos = valores[fixas:len(cabecalho)]
            if nome == "Ficha técnica":
                validar_codigo(campos[1], 14, "DUN")
                validar_codigo(campos[2], 13, "EAN")
            if nome == "Nutricional" and chave[2] == "Açúcares totais (g)" and campos[2]:
                raise ValueError("deixe o %VD de açúcares totais em branco")
            dados[chave] = campos
        except ValueError as erro:
            raise ValueError(f"Aba {nome}, linha {numero}: {erro}") from erro
    for numero, chave in enumerate(esperadas, 2):
        if chave not in dados:
            raise ValueError(f"Aba {nome}, linha esperada {numero}: falta a linha de {' / '.join(chave)}")
    return dados


def main():
    catalogo = dados_catalogo()
    wb = load_workbook(PLANILHA)
    try:
        abas = {nome: ler_aba(wb, nome, *dados) for nome, dados in tabelas(catalogo).items()}
    finally:
        wb.close()
    fichas = {}
    for p in catalogo["produtos"]:
        chave = (p["slug"], p["nome"])
        campos_rotulo = dict(zip(PORCAO, abas["Rótulo"][chave]))
        fichas[p["slug"]] = {
            "apresentacoes": [
                {"nome": f, **dict(zip(TECNICA, abas["Ficha técnica"][(*chave, f)]))}
                for f in p["formatos"]
            ],
            "nutricional": {
                **campos_rotulo,
                "linhas": {
                    k: dict(zip(VALORES, abas["Nutricional"][(*chave, rotulo)]))
                    for k, rotulo in catalogo["nutrientes"]
                },
            },
        }
    temporario = None
    try:
        with NamedTemporaryFile("w", encoding="utf-8", dir=FICHAS.parent, delete=False) as arquivo:
            temporario = Path(arquivo.name)
            json.dump(fichas, arquivo, ensure_ascii=False, indent=2)
            arquivo.write("\n")
        temporario.replace(FICHAS)
    finally:
        if temporario and temporario.exists():
            temporario.unlink()
    print(f"{len(fichas)} fichas importadas para {FICHAS}.")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError) as erro:
        raise SystemExit(str(erro))
