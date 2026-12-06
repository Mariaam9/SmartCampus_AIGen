
import json
from pathlib import Path

from app.services.document_extraction import extract_document


def main():
    pdf_path = Path("tests/data/Plan_Etude_GI_2026.pdf")
    output_path = Path("tests/data/extraction_result.json")

    if not pdf_path.exists():
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    print("Extracting PDF...")

    result = extract_document(
        content=pdf_path.read_bytes(),
        filename=pdf_path.name,
        document_id=40,
        version_id=1,
    )

    print(f"Status: {result['status']}")
    print(f"Sections: {len(result.get('sections', []))}")

    # Save extraction result as UTF-8 JSON
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(result, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"Saved to: {output_path}")
    print(f"File size: {output_path.stat().st_size} bytes")

    # Inspect extracted sections and tables
    for section in result.get("sections", []):
        print("\n" + "=" * 70)
        print("SECTION:", section.get("title", "Untitled"))
        print("=" * 70)

        for table in section.get("tables", []):
            print(
                f"\nTABLE: {table.get('table_index')} "
                f"| PAGE: {table.get('page', 'N/A')}"
            )

            for index, row in enumerate(table.get("rows", [])[:6]):
                print(f"Row {index + 1}: {row}")


if __name__ == "__main__":
    main()
