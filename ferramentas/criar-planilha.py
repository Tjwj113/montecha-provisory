from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

from dados_planilha import PLANILHA, dados_catalogo, tabelas


def main():
    if PLANILHA.exists():
        raise SystemExit(f"A planilha já existe: {PLANILHA}. Nenhum dado foi sobrescrito.")

    wb = Workbook()
    instrucoes = wb.active
    instrucoes.title = "Como preencher"
    instrucoes.append(["Fichas de produtos Montechã"])
    for texto in [
        "Copie os dados do rótulo aprovado de cada produto.",
        "Preencha apenas as células em amarelo claro.",
        "Deixe em branco o que não souber.",
        'Escreva "Não se aplica" quando for o caso (peça de peso variável pode não ter EAN fixo).',
        "Não altere as colunas cinza, os nomes das abas ou os cabeçalhos.",
        "Na aba Nutricional, preencha os valores de 100 g, porção e %VD conforme o rótulo.",
        "Deixe o %VD de açúcares totais em branco.",
    ]:
        instrucoes.append([texto])
    instrucoes.column_dimensions["A"].width = 105
    instrucoes.freeze_panes = "A2"
    for linha in instrucoes:
        celula = linha[0]
        celula.alignment = Alignment(vertical="center", wrap_text=True)
        instrucoes.row_dimensions[celula.row].height = 28
    instrucoes["A1"].fill = PatternFill("solid", fgColor="6B263B")
    instrucoes["A1"].font = Font(color="FFFFFF", bold=True, size=15)

    for nome, (cabecalho, linhas) in tabelas(dados_catalogo()).items():
        aba = wb.create_sheet(nome)
        aba.append(cabecalho)
        fixas = len(linhas[0])
        for linha in linhas:
            aba.append([*linha, *([None] * (len(cabecalho) - fixas))])
        aba.freeze_panes = "A2"
        aba.auto_filter.ref = aba.dimensions
        for celula in aba[1]:
            celula.fill = PatternFill("solid", fgColor="6B263B")
            celula.font = Font(color="FFFFFF", bold=True)
            celula.alignment = Alignment(wrap_text=True, vertical="center")
        aba.row_dimensions[1].height = 32
        for linha in aba.iter_rows(min_row=2):
            for celula in linha:
                fixa = celula.column <= fixas
                celula.fill = PatternFill("solid", fgColor="E7E7E7" if fixa else "FFF2CC")
                celula.alignment = Alignment(wrap_text=True, vertical="center")
                if nome == "Ficha técnica" and celula.column in (4, 5, 6):
                    celula.number_format = "@"
            aba.row_dimensions[linha[0].row].height = 32
        for i, titulo in enumerate(cabecalho, 1):
            largura = 40 if i <= 2 else max(18, len(titulo) + 4)
            if titulo == "Nutriente":
                largura = 28
            aba.column_dimensions[get_column_letter(i)].width = largura
    with PLANILHA.open("xb") as arquivo:
        wb.save(arquivo)
    print(f"Planilha criada: {PLANILHA}")


if __name__ == "__main__":
    main()
