
from pathlib import Path
import pymupdf


PDF_PATH = Path("tests/data/Plan_Etude_GI_2026.pdf")


def main():
    if not PDF_PATH.exists():
        raise FileNotFoundError(PDF_PATH)

    pdf = pymupdf.open(PDF_PATH)

    try:
        for page_number, page in enumerate(pdf, start=1):
            print("\n" + "=" * 80)
            print(f"PAGE {page_number}")
            print("=" * 80)

            finder = page.find_tables()

            for table_index, table in enumerate(
                finder.tables,
                start=1,
            ):
                print(f"\n--- TABLE {table_index} ---")
                print("Bounding box:", table.bbox)

                extracted_rows = table.extract()

                print("Number of rows:", len(extracted_rows))

                for row_index, row in enumerate(
                    table.rows,
                    start=1,
                ):
                    print(f"\nRow {row_index}")

                    extracted = (
                        extracted_rows[row_index - 1]
                        if row_index - 1 < len(extracted_rows)
                        else []
                    )

                    for col_index, cell_bbox in enumerate(
                        row.cells,
                        start=1,
                    ):
                        value = (
                            extracted[col_index - 1]
                            if col_index - 1 < len(extracted)
                            else None
                        )

                        print(
                            f"  Column {col_index}: "
                            f"value={value!r}, "
                            f"bbox={cell_bbox}"
                        )

    finally:
        pdf.close()


if __name__ == "__main__":
    main()
