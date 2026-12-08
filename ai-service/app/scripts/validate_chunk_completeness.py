
import json
import sys
from collections import Counter
from pathlib import Path
from typing import Any

from app.services.document_chunking import (
    _normalize_table,
    _render_table_rows,
)


EXTRACTION_PATH = Path("tests/data/extraction_result.json")
CHUNKING_PATH = Path("tests/data/chunking_result.json")


def load_json(path: Path) -> dict[str, Any]:
    if not path.exists():
        raise FileNotFoundError(f"File not found: {path}")

    with path.open("r", encoding="utf-8") as file:
        return json.load(file)


def table_key(
    section_index: int,
    table: dict[str, Any],
) -> tuple:
    return (
        section_index,
        table.get("page"),
        table.get("table_index"),
    )


def get_expected_rows(
    extraction_result: dict[str, Any],
) -> dict[tuple, Counter]:
    """Build the expected rendered rows from extracted tables."""

    expected = {}

    for section_index, section in enumerate(
        extraction_result.get("sections", [])
    ):
        for table in section.get("tables", []):
            rows = table.get("rows") or []

            if not rows:
                continue

            headers, data_rows = _normalize_table(rows)

            rendered_rows = _render_table_rows(
                headers,
                data_rows,
            )

            key = table_key(section_index, table)

            expected.setdefault(key, Counter())
            expected[key].update(rendered_rows)

    return expected


def get_actual_rows(
    chunking_result: dict[str, Any],
) -> tuple[dict[tuple, Counter], list[str]]:
    """Read the table rows actually stored in generated chunks."""

    actual = {}
    errors = []

    for chunk in chunking_result.get("chunks", []):
        metadata = chunk.get("metadata", {})

        if metadata.get("content_type") != "table":
            continue

        key = (
            metadata.get("section_index"),
            metadata.get("page"),
            metadata.get("table_index"),
        )

        actual.setdefault(key, Counter())

        lines = chunk.get("content", "").splitlines()

        header_index = next(
            (
                index
                for index, line in enumerate(lines)
                if line.startswith("Table columns: ")
            ),
            None,
        )

        if header_index is None:
            errors.append(
                f"Missing table header in chunk "
                f"{chunk.get('chunk_index')}"
            )
            continue

        row_lines = [
            line.strip()
            for line in lines[header_index + 1:]
            if line.strip()
        ]

        actual[key].update(row_lines)

    return actual, errors


def main() -> None:
    print("Loading extraction and chunking results...")

    extraction_result = load_json(EXTRACTION_PATH)
    chunking_result = load_json(CHUNKING_PATH)

    expected = get_expected_rows(extraction_result)
    actual, format_errors = get_actual_rows(chunking_result)

    expected_total = sum(
        sum(counter.values())
        for counter in expected.values()
    )

    actual_total = sum(
        sum(counter.values())
        for counter in actual.values()
    )

    missing_rows = []
    duplicated_or_unexpected_rows = []

    for key, expected_counter in expected.items():
        actual_counter = actual.get(key, Counter())

        missing = expected_counter - actual_counter
        extra = actual_counter - expected_counter

        for row, count in missing.items():
            missing_rows.append((key, row, count))

        for row, count in extra.items():
            duplicated_or_unexpected_rows.append(
                (key, row, count)
            )

    unexpected_tables = set(actual) - set(expected)

    print("\n========== COMPLETENESS REPORT ==========")
    print(f"Expected tables: {len(expected)}")
    print(f"Generated table groups: {len(actual)}")
    print(f"Expected table rows: {expected_total}")
    print(f"Generated table rows: {actual_total}")
    print(f"Missing rows: {sum(x[2] for x in missing_rows)}")
    print(
        "Duplicated/unexpected rows: "
        f"{sum(x[2] for x in duplicated_or_unexpected_rows)}"
    )
    print(f"Unexpected table groups: {len(unexpected_tables)}")
    print(f"Malformed chunks: {len(format_errors)}")

    if missing_rows:
        print("\n========== MISSING ROWS ==========")

        for key, row, count in missing_rows[:10]:
            print(f"Table {key} | Missing {count} time(s): {row}")

    if duplicated_or_unexpected_rows:
        print("\n========== DUPLICATED / UNEXPECTED ROWS ==========")

        for key, row, count in duplicated_or_unexpected_rows[:10]:
            print(f"Table {key} | Extra {count} time(s): {row}")

    if unexpected_tables:
        print("\n========== UNEXPECTED TABLE GROUPS ==========")

        for key in sorted(unexpected_tables, key=str):
            print(key)

    if format_errors:
        print("\n========== FORMAT ERRORS ==========")

        for error in format_errors:
            print(error)

    success = (
        not missing_rows
        and not duplicated_or_unexpected_rows
        and not unexpected_tables
        and not format_errors
        and expected_total == actual_total
    )

    print("\n========== FINAL RESULT ==========")

    if success:
        print("PASS: All extracted table rows appear exactly once.")
    else:
        print("FAIL: Table completeness validation found problems.")
        sys.exit(1)


if __name__ == "__main__":
    main()
