from io import BytesIO
from datetime import date
from fpdf import FPDF

from services.asset_service import get_asset_detail
from services.portfolio_service import analyze_portfolio


class ReportPDF(FPDF):
    def header(self):
        self.set_font("Helvetica", "B", 16)
        self.cell(0, 10, "AI Portfolio Analyzer", align="C", new_x="LMARGIN", new_y="NEXT")
        self.ln(4)

    def footer(self):
        self.set_y(-15)
        self.set_font("Helvetica", "I", 8)
        self.cell(0, 10, f"Pagina {self.page_no()}/{{nb}}", align="C")

    def section_title(self, title: str):
        self.set_font("Helvetica", "B", 12)
        self.set_fill_color(230, 230, 240)
        self.cell(0, 8, title, new_x="LMARGIN", new_y="NEXT", fill=True)
        self.ln(2)

    def metric_row(self, label: str, value: str):
        self.set_font("Helvetica", "", 10)
        self.cell(80, 7, label)
        self.set_font("Helvetica", "B", 10)
        self.cell(0, 7, value, new_x="LMARGIN", new_y="NEXT")

    def table_header(self, cols: list[str]):
        self.set_font("Helvetica", "B", 9)
        self.set_fill_color(200, 200, 215)
        for col in cols:
            self.cell(40, 7, col, border=1, fill=True)
        self.ln()

    def table_row(self, cells: list[str]):
        self.set_font("Helvetica", "", 9)
        for cell in cells:
            self.cell(40, 6, cell, border=1)
        self.ln()


async def generate_portfolio_report(holdings: list[dict]) -> BytesIO:
    result = await analyze_portfolio(holdings)

    pdf = ReportPDF()
    pdf.alias_nb_pages()
    pdf.add_page()

    pdf.set_font("Helvetica", "", 10)
    pdf.cell(0, 6, f"Fecha: {date.today().isoformat()}", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(4)

    pdf.section_title("Metricas de cartera")

    def _fmt(v, pct=False):
        if v is None:
            return "N/A"
        return f"{v:.2%}" if pct else f"{v:.2f}"

    pdf.metric_row("Sharpe Ratio", _fmt(result.sharpe_ratio))
    pdf.metric_row("Volatilidad anual", _fmt(result.annualized_volatility, pct=True))
    pdf.metric_row("Max. Drawdown", _fmt(result.max_drawdown, pct=True))
    pdf.metric_row("Retorno total", _fmt(result.total_return, pct=True))
    pdf.metric_row("Retorno anualizado", _fmt(result.annualized_return, pct=True))
    pdf.metric_row("Top holding", f"{result.top_holding_pct:.1f}%" if result.top_holding_pct else "N/A")
    pdf.metric_row("Top 3", f"{result.top3_pct:.1f}%" if result.top3_pct else "N/A")
    pdf.metric_row("HHI", _fmt(result.hhi))
    pdf.ln(4)

    pdf.section_title("Holdings")
    pdf.table_header(["Ticker", "Nombre", "Peso", "Riesgo", "Retorno"])
    for h in result.holdings:
        risk = f"{h.contribution_risk:.2%}" if h.contribution_risk else "N/A"
        ret = f"{h.contribution_return:.2%}" if h.contribution_return else "N/A"
        pdf.table_row([h.ticker, h.name[:18], f"{h.weight:.1%}", risk, ret])

    buf = BytesIO()
    pdf.output(buf)
    buf.seek(0)
    return buf


async def generate_asset_report(ticker: str) -> BytesIO:
    detail = await get_asset_detail(ticker)
    detail_text = f"Activo no encontrado: {ticker}"

    pdf = ReportPDF()
    pdf.alias_nb_pages()
    pdf.add_page()

    pdf.set_font("Helvetica", "", 10)
    pdf.cell(0, 6, f"Fecha: {date.today().isoformat()}", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(4)

    if detail is None:
        pdf.set_font("Helvetica", "B", 12)
        pdf.cell(0, 10, detail_text, new_x="LMARGIN", new_y="NEXT")
    else:
        pdf.set_font("Helvetica", "B", 14)
        pdf.cell(0, 8, f"{detail.ticker} - {detail.name}", new_x="LMARGIN", new_y="NEXT")
        pdf.ln(2)

        pdf.section_title("Informacion general")
        pdf.metric_row("Tipo", detail.type or "N/A")
        pdf.metric_row("Sector", detail.sector or "N/A")
        pdf.metric_row("Industria", detail.industry or "N/A")
        pdf.metric_row("Moneda", detail.currency or "N/A")
        pdf.ln(2)

        pdf.section_title("Metricas financieras")
        price = f"${detail.price:.2f}" if detail.price is not None else "N/A"
        change = f"{detail.change_pct:+.2%}" if detail.change_pct is not None else "N/A"
        mcap = f"${detail.market_cap:,.0f}" if detail.market_cap else "N/A"
        pe = f"{detail.pe_ratio:.2f}" if detail.pe_ratio else "N/A"
        vol = f"{detail.volume:,.0f}" if detail.volume else "N/A"
        w52 = f"${detail.week_52_low:.2f} - ${detail.week_52_high:.2f}" if detail.week_52_low and detail.week_52_high else "N/A"

        pdf.metric_row("Precio actual", price)
        pdf.metric_row("Variacion", change)
        pdf.metric_row("Market Cap", mcap)
        pdf.metric_row("P/E Ratio", pe)
        pdf.metric_row("Volumen", vol)
        pdf.metric_row("Rango 52 sem.", w52)

    buf = BytesIO()
    pdf.output(buf)
    buf.seek(0)
    return buf
