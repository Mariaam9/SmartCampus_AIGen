
from pathlib import Path
import pymupdf

pdf_path = Path("tests/data/Plan_Etude_GI_2026.pdf")
output_path = Path("tests/data/page9_table.png")

pdf = pymupdf.open(pdf_path)

try:
    page = pdf[8]

    finder = page.find_tables()
    table = finder.tables[0]

    rect = pymupdf.Rect(table.bbox)

    pix = page.get_pixmap(
        matrix=pymupdf.Matrix(2, 2),
        clip=rect,
        alpha=False,
    )

    pix.save(output_path)

    print(f"Saved table image to: {output_path}")

finally:
    pdf.close()
