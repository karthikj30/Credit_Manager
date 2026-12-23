"""Writes the three demo reports in src/demo. The person, lenders and numbers are all made up.

The first follows the field names and layout CIBIL has published in its sample reports. The second uses
label-and-value columns with a year grid, as Experian's Indian reports do. The third is the CIBIL one a month later, with two of the
mistakes corrected. Run: python3 scripts/make_demo_reports.py
"""
from pathlib import Path
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen.canvas import Canvas

OUT = Path(__file__).parent.parent / "src" / "demo"
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
NOTE = "DEMO FILE. Made-up person, lenders and numbers. Written for the CreditManager app, not issued by any credit bureau."


def back(year, month, n):
    """n months ending at year-month, newest first."""
    at = year * 12 + month - 1
    return [((at - i) // 12, (at - i) % 12 + 1) for i in range(n)]


class Page:
    def __init__(self, name, title):
        self.c = Canvas(str(OUT / name), pagesize=A4, invariant=1)
        self.c.setTitle(title)
        self.y = 800

    def text(self, x, s, size=8, bold=False):
        self.c.setFont("Helvetica-Bold" if bold else "Helvetica", size)
        self.c.drawString(x, self.y, s)

    def row(self, *cells, size=8, bold=False, gap=13):
        for x, s in cells:
            self.text(x, s, size, bold)
        self.y -= gap

    def room(self, need):
        if self.y < need:
            self.c.showPage()
            self.y = 800

    def rule(self):
        self.c.setLineWidth(0.4)
        self.c.line(36, self.y + 8, 560, self.y + 8)
        self.y -= 6


def cibil(later=False):
    p = Page("cibil-demo-later.pdf" if later else "cibil-demo.pdf", "Demo credit report, CIBIL layout")
    now, sent, month = ("21-12-2026", "16-12-2026", (2026, 12)) if later else ("20-11-2026", "16-11-2026", (2026, 11))
    p.row((36, NOTE), size=7)
    p.row((36, "CIBIL CONSUMER CREDIT INFORMATION REPORT"), size=13, bold=True, gap=20)
    p.row((36, "CONSUMER: KARTHIK DEMO"), (400, f"DATE: {now}"))
    p.row((36, "MEMBER REFERENCE NUMBER: DEMO"), (400, "CONTROL NUMBER: 004,391,526" if later else "CONTROL NUMBER: 004,217,889"))
    p.row((36, "NAME: KARTHIK DEMO"), (210, "DATE OF BIRTH: 14-08-1986"), gap=20)
    p.row((36, "CIBIL TRANSUNION SCORE"), bold=True, gap=26)
    p.row((36, "674" if later else "642"), size=24, bold=True, gap=20)
    p.row((36, "The score runs from 300 to 900."), gap=22)
    p.row((36, "ACCOUNT(S):"), bold=True)
    acc = [
        dict(l="NILGIRI BANK", n="XXXXXXXX4417", t="CREDIT CARD", o="12-08-2019", lp="02-11-2026", c="", r=sent, a="HIGH CREDIT: 1,04,300", b="86,400", d="0", lim="1,20,000", s="", h=(*month, ["000"] * 24)),
        dict(l="SAHYADRI FINANCE LTD", n="XXXXXXXX9032", t="PERSONAL LOAN", o="14-02-2022", lp="10-03-2025", c="", r="31-10-2026", a="SANCTIONED: 3,00,000", b="18,250", d="18,250", emi="10,150", s="", h=(2026, 10, ["597", "566", "535", "505", "474", "444", "413", "383", "352", "324", "293", "262", "232", "201", "171", "140", "109", "079", "048", "018", "000", "000", "000"])),
        dict(l="KONKAN BANK", n="XXXXXXXX7765", t="CONSUMER LOAN", o="05-06-2023", lp="05-06-2024", c="07-06-2024", r="30-09-2024", a="SANCTIONED: 48,000", b="0", d="0", emi="4,000", s="", h=(2024, 9, ["090", "060", "030"] + ["000"] * 12)),
        dict(l="DECCAN BANK", n="XXXXXXXX2208", t="CREDIT CARD", o="22-03-2021", lp="28-10-2026", c="", r=sent, a="HIGH CREDIT: 38,900", b="31,000", d="0", lim="40,000", s="", h=(*month, ["000"] * 24)),
        dict(l="MALABAR AUTO CREDIT", n="XXXXXXXX5521", t="TWO-WHEELER LOAN", o="09-10-2024", lp="05-11-2026", c="", r=sent, a="SANCTIONED: 95,000", b="42,350", d="0", emi="3,850", s="", h=(*month, ["000"] * 26 if later else ["030"] + ["000"] * 25)),
        dict(l="ARAVALI FINANCE", n="XXXXXXXX1180", t="CONSUMER LOAN", o="18-01-2021", lp="11-08-2023", c="11-08-2023", r="31-08-2023", a="SANCTIONED: 36,000", b="0", d="0", emi="3,300", s="Settled", h=(2023, 8, ["000"] * 24)),
        dict(l="QUICKRUPEE FINANCE", n="XXXXXXXX3306", t="PERSONAL LOAN", o="21-08-2026", lp="", c="", r="31-10-2026", a="SANCTIONED: 15,000", b="17,900", d="17,900", emi="5,400", s="", h=(2026, 10, ["061", "030", "000"])),
    ]
    if later:
        # The lender confirmed the loan was closed, so the false balance and late marks are gone.
        acc[1].update(c="10-03-2025", r="31-03-2025", b="0", d="0", h=(2025, 3, ["000"] * 24))
        acc[6].update(r="30-11-2026", h=(2026, 11, ["091", "061", "030", "000"]))
    for a in acc:
        p.room(190)
        p.rule()
        p.row((36, "ACCOUNT"), (210, "DATES"), (350, "AMOUNTS"), (490, "STATUS"), bold=True)
        p.row((36, f"MEMBER NAME: {a['l']}"), (210, f"OPENED: {a['o']}"), (350, a["a"]), (490, a["s"]))
        p.row((36, f"ACCOUNT NUMBER: {a['n']}"), (210, f"LAST PAYMENT: {a['lp']}"), (350, f"CURRENT BALANCE: {a['b']}"))
        p.row((36, f"TYPE: {a['t']}"), (210, f"CLOSED: {a['c']}"), (350, f"OVERDUE: {a['d']}"))
        extra = f"CREDIT LIMIT: {a['lim']}" if "lim" in a else f"EMI: {a['emi']}"
        p.row((36, "OWNERSHIP: INDIVIDUAL"), (210, f"REPORTED: {a['r']}"), (350, extra))
        p.row((36, "DAYS PAST DUE/ASSET CLASSIFICATION (UP TO 36 MONTHS; LEFT TO RIGHT)"), bold=True)
        year, month, codes = a["h"]
        when = back(year, month, len(codes))
        for i in range(0, len(codes), 18):
            p.row(*[(36 + 29 * k, code) for k, code in enumerate(codes[i:i + 18])], gap=11)
            p.row(*[(36 + 29 * k, f"{m:02d}-{y % 100:02d}") for k, (y, m) in enumerate(when[i:i + 18])], size=7, gap=16)
    p.room(160)
    p.rule()
    p.row((36, "ENQUIRIES:"), bold=True)
    p.row((36, "MEMBER"), (210, "ENQUIRY DATE"), (330, "ENQUIRY PURPOSE"), (460, "ENQUIRY AMOUNT"), bold=True)
    for e in [("QUICKRUPEE FINANCE", "20-08-2026", "PERSONAL LOAN", "15,000"), ("NILGIRI BANK", "11-10-2026", "PERSONAL LOAN", "2,00,000"), ("COROMANDEL BANK", "02-11-2026", "CREDIT CARD", "50,000")]:
        p.row(*zip((36, 210, 330, 460), e))
    p.row((36, "END OF REPORT ON KARTHIK DEMO"))
    p.c.save()


def experian():
    p = Page("experian-demo.pdf", "Demo credit report, Experian layout")
    p.row((36, NOTE), size=7)
    p.row((36, "Experian Credit Information Report"), size=13, bold=True, gap=20)
    p.row((36, "Name"), (150, "Karthik Demo"), (330, "ERN"), (400, "2611180044217"))
    p.row((36, "Report Date"), (150, "18-11-2026"), (330, "Date of Birth"), (400, "14-08-1996"), gap=20)
    p.row((36, "Experian Credit Score"), bold=True, gap=26)
    p.row((36, "671"), size=24, bold=True, gap=20)
    p.row((36, "Credit Account Information Details"), size=10, bold=True)
    acc = [
        dict(l="Nilgiri Bank", n="XXXXXXXX4417", t="Credit Card", o="12-08-2019", lp="02-11-2026", c="-", r="16-11-2026", a="1,04,300", b="86,400", d="0", x=("Credit Limit", "1,20,000"), s="Active", h=(2026, 11, 24, {})),
        dict(l="Sahyadri Finance", n="XXXXXXXX9032", t="Personal Loan", o="14-02-2022", lp="10-03-2025", c="10-03-2025", r="31-03-2025", a="3,00,000", b="0", d="0", x=("EMI", "10,150"), s="Closed", h=(2025, 3, 24, {})),
        dict(l="Konkan Bank", n="XXXXXXXX7765", t="Consumer Loan", o="05-06-2023", lp="05-06-2024", c="07-06-2024", r="30-06-2024", a="48,000", b="0", d="0", x=("EMI", "4,000"), s="Closed", h=(2024, 6, 12, {})),
        dict(l="Deccan Bank", n="XXXXXXXX2208", t="Credit Card", o="22-03-2021", lp="28-10-2026", c="-", r="16-11-2026", a="38,900", b="31,000", d="0", x=("Credit Limit", "75,000"), s="Active", h=(2026, 11, 24, {})),
        dict(l="Malabar Auto Credit", n="XXXXXXXX5521", t="Two-wheeler Loan", o="09-10-2024", lp="05-11-2026", c="-", r="16-11-2026", a="95,000", b="42,350", d="0", x=("EMI", "3,850"), s="Active", h=(2026, 11, 24, {})),
        dict(l="Cauvery Gold Loans", n="XXXXXXXX6640", t="Gold Loan", o="03-05-2024", lp="25-10-2026", c="-", r="31-10-2026", a="60,000", b="12,800", d="0", x=("EMI", "2,250"), s="Active", h=(2026, 10, 24, {})),
    ]
    for a in acc:
        p.room(200)
        p.rule()
        for (k1, v1), (k2, v2) in [(("Lender", a["l"]), ("Date Opened", a["o"])), (("Account Type", a["t"]), ("Date Closed", a["c"])), (("Account Number", a["n"]), ("Last Payment Date", a["lp"])), (("Ownership", "Individual"), ("Date Reported", a["r"])), (("Sanction Amt / Highest Credit", a["a"]), ("Current Balance", a["b"])), (a["x"], ("Amount Overdue", a["d"])), (("Account Status", a["s"]), ("Rate of Interest", "-"))]:
            p.row((36, k1), (170, v1), (330, k2), (440, v2))
        p.row((36, "Payment History (days past due)"), bold=True)
        year, month, n, late = a["h"]
        when = [w for w in back(year, month, n) if w >= (int(a["o"][6:]), int(a["o"][3:5]))]
        p.row((36, "Year"), *[(80 + 36 * i, m) for i, m in enumerate(MONTHS)], size=7, gap=11)
        for y in sorted({w[0] for w in when}, reverse=True):
            p.row((36, str(y)), *[(80 + 36 * i, late.get((y, i + 1), "0")) for i in range(12) if (y, i + 1) in when], gap=11)
        p.y -= 8
    p.room(120)
    p.rule()
    p.row((36, "Credit Enquiries"), size=10, bold=True)
    p.row((36, "Institution Name"), (210, "Date of Request"), (330, "Purpose"), (460, "Amount"), bold=True)
    for e in [("Nilgiri Bank", "11-10-2026", "Personal Loan", "2,00,000"), ("Coromandel Bank", "02-11-2026", "Credit Card", "50,000")]:
        p.row(*zip((36, 210, 330, 460), e))
    p.c.save()


OUT.mkdir(exist_ok=True)
cibil()
cibil(later=True)
experian()
