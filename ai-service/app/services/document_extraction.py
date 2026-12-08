
from io import BytesIO
from pathlib import Path
from typing import Any
import re
import zipfile

import pymupdf
from docx import Document as DocxDocument
from docx.table import Table as DocxTable
from docx.text.paragraph import Paragraph
from docx.oxml.table import CT_Tbl
from docx.oxml.text.paragraph import CT_P


def _new_section(title: str = "Content") -> dict[str, Any]:
    return {
        "title": title,
        "content": "",
        "tables": [],
    }


def _append_text(section: dict[str, Any], text: str) -> None:
    text = text.strip()

    if text:
        if section["content"]:
            section["content"] += "\n"

        section["content"] += text


def _normalize_cell(cell: Any) -> str:
    if cell is None:
        return ""

    text = str(cell).replace("\xa0", " ")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\s*\n\s*", " ", text)

    return text.strip()


def _clean_table_rows(rows: list) -> list[list[str]]:
    cleaned_rows = []

    for row in rows:
        cleaned_row = [
            _normalize_cell(cell)
            for cell in row
        ]

        if any(cleaned_row):
            cleaned_rows.append(cleaned_row)

    return cleaned_rows


def _join_pdf_spans(spans: list[dict[str, Any]]) -> str:
    """Reconstruct a visual text line using span coordinates."""

    if not spans:
        return ""

    ordered_spans = sorted(
        spans,
        key=lambda span: span.get("bbox", (0, 0, 0, 0))[0],
    )

    parts = []
    previous_right = None
    previous_size = None

    for span in ordered_spans:
        text = span.get("text", "")

        if not text:
            continue

        bbox = span.get("bbox", (0, 0, 0, 0))
        left = bbox[0]
        right = bbox[2]
        size = span.get("size", 10)

        if previous_right is not None:
            gap = left - previous_right

            reference_size = max(
                previous_size or size,
                size,
                1,
            )

            if gap > reference_size * 0.18:
                if parts and not parts[-1].endswith(" "):
                    parts.append(" ")

        parts.append(text)

        previous_right = right
        previous_size = size

    return re.sub(r"[ \t]+", " ", "".join(parts)).strip()


def _extract_pdf_cell_text(page, cell_bbox) -> str:
    """
    Extract a PDF table cell from its character-level data.

    Unlike table.extract(), rawdict preserves the spaces present
    in the PDF text layer.
    """

    if cell_bbox is None:
        return ""

    rect = pymupdf.Rect(cell_bbox)
    raw = page.get_text("rawdict", clip=rect)

    extracted_lines = []

    for block in raw.get("blocks", []):
        if block.get("type") != 0:
            continue

        for line in block.get("lines", []):
            characters = []

            for span in line.get("spans", []):
                characters.extend(span.get("chars", []))

            characters.sort(
                key=lambda character: character["bbox"][0]
            )

            line_text = "".join(
                character["c"]
                for character in characters
            )

            if line_text.strip():
                extracted_lines.append(line_text)

    return _normalize_cell("\n".join(extracted_lines))


def _overlaps_table(
    line_bbox: tuple,
    table_bbox: tuple,
) -> bool:
    """Check whether a text line substantially overlaps a table."""

    lx0, ly0, lx1, ly1 = line_bbox
    tx0, ty0, tx1, ty1 = table_bbox

    intersection_width = max(
        0,
        min(lx1, tx1) - max(lx0, tx0),
    )

    intersection_height = max(
        0,
        min(ly1, ty1) - max(ly0, ty0),
    )

    intersection_area = (
        intersection_width * intersection_height
    )

    line_area = max(
        1,
        (lx1 - lx0) * (ly1 - ly0),
    )

    return intersection_area / line_area >= 0.5


def _extract_pdf(content: bytes) -> dict[str, Any]:
    sections = []
    warnings = []
    page_details = []

    pdf = pymupdf.open(
        stream=content,
        filetype="pdf",
    )

    try:
        if pdf.is_encrypted:
            raise ValueError(
                "The PDF is encrypted or password-protected."
            )

        current_section = _new_section()
        total_characters = 0
        pages_without_text = []

        for page_number, page in enumerate(pdf, start=1):
            page_text_parts = []
            page_tables = []
            table_bboxes = []

            # 1. Detect tables before extracting normal text.
            try:
                table_finder = page.find_tables()

                for table_index, table in enumerate(
                    table_finder.tables,
                    start=1,
                ):
                    # Keep table.extract() as a fallback in case
                    # a cell has no usable character-level content.
                    fallback_rows = table.extract() or []

                    raw_rows = []

                    for row_index, row in enumerate(table.rows):
                        row_values = []

                        fallback_row = (
                            fallback_rows[row_index]
                            if row_index < len(fallback_rows)
                            else []
                        )

                        for column_index, cell_bbox in enumerate(
                            row.cells
                        ):
                            cell_text = _extract_pdf_cell_text(
                                page,
                                cell_bbox,
                            )

                            if (
                                not cell_text
                                and column_index < len(fallback_row)
                            ):
                                cell_text = _normalize_cell(
                                    fallback_row[column_index]
                                )

                            row_values.append(cell_text)

                        raw_rows.append(row_values)

                    rows = _clean_table_rows(raw_rows)

                    if not rows:
                        continue

                    table_data = {
                        "page": page_number,
                        "table_index": table_index,
                        "rows": rows,
                    }

                    page_tables.append(table_data)

                    # Keep the bounding box of the same table
                    # whose extracted rows were accepted.
                    table_bboxes.append(tuple(table.bbox))

            except Exception as exc:
                warnings.append(
                    f"Table extraction failed on page "
                    f"{page_number}: {exc}"
                )

            # 2. Extract normal text, excluding table regions.
            blocks = page.get_text("dict")["blocks"]

            text_blocks = [
                block
                for block in blocks
                if block.get("type") == 0
            ]

            for block in text_blocks:
                for line in block.get("lines", []):
                    spans = line.get("spans", [])

                    line_text = _join_pdf_spans(spans)

                    if not line_text:
                        continue

                    line_bbox = tuple(
                        line.get("bbox", (0, 0, 0, 0))
                    )

                    if any(
                        _overlaps_table(line_bbox, table_bbox)
                        for table_bbox in table_bboxes
                    ):
                        continue

                    # Ignore standalone page numbers.
                    if line_text.isdigit() and len(line_text) <= 4:
                        continue

                    # Heading detection.
                    max_size = max(
                        (
                            span.get("size", 0)
                            for span in spans
                        ),
                        default=0,
                    )

                    is_bold = any(
                        "bold" in span.get("font", "").lower()
                        for span in spans
                    )

                    if (
                        len(line_text) < 150
                        and max_size >= 14
                        and (is_bold or max_size >= 17)
                    ):
                        if (
                            current_section["content"].strip()
                            or current_section["tables"]
                        ):
                            sections.append(current_section)

                        current_section = _new_section(line_text)
                        continue

                    _append_text(current_section, line_text)
                    page_text_parts.append(line_text)

            # 3. Attach structured tables to the current section.
            current_section["tables"].extend(page_tables)

            page_text = "\n".join(page_text_parts)
            page_characters = len(page_text)

            page_table_characters = sum(
                len(cell)
                for table in page_tables
                for row in table["rows"]
                for cell in row
            )

            total_page_characters = (
                page_characters + page_table_characters
            )

            total_characters += total_page_characters

            page_details.append({
                "page": page_number,
                "characters": total_page_characters,
                "tables_count": len(page_tables),
            })

            if total_page_characters < 20:
                pages_without_text.append(page_number)

        # 4. Save the final section.
        if (
            current_section["content"].strip()
            or current_section["tables"]
        ):
            sections.append(current_section)

        if not total_characters:
            raise ValueError(
                "No extractable text found. "
                "The PDF may be scanned."
            )

        if pages_without_text:
            warnings.append(
                "Some pages contain little or no extractable text. "
                f"Pages: {pages_without_text}. OCR may be required."
            )

        if not any(
            section["tables"]
            for section in sections
        ):
            warnings.append(
                "No tables were detected. If the document contains "
                "tables, manual inspection may be required."
            )

        return {
            "file_type": "PDF",
            "pages_count": len(page_details),
            "sections": sections,
            "page_details": page_details,
            "extracted_characters": total_characters,
            "warnings": warnings,
        }

    finally:
        pdf.close()


def _iter_docx_blocks(document):
    """Iterate over DOCX paragraphs and tables in original order."""

    body = document.element.body

    for child in body.iterchildren():
        if isinstance(child, CT_P):
            yield Paragraph(child, document)

        elif isinstance(child, CT_Tbl):
            yield DocxTable(child, document)


def _extract_docx(content: bytes) -> dict[str, Any]:
    document = DocxDocument(BytesIO(content))

    sections = []
    current_section = _new_section()
    warnings = []

    table_index = 0

    for block in _iter_docx_blocks(document):

        if isinstance(block, Paragraph):
            text = block.text.strip()

            if not text:
                continue

            style_name = (
                block.style.name
                if block.style
                else ""
            )

            if style_name.startswith("Heading"):
                if (
                    current_section["content"].strip()
                    or current_section["tables"]
                ):
                    sections.append(current_section)

                current_section = _new_section(text)

            else:
                _append_text(current_section, text)

        elif isinstance(block, DocxTable):
            table_index += 1

            rows = _clean_table_rows([
                [
                    cell.text
                    for cell in row.cells
                ]
                for row in block.rows
            ])

            if not rows:
                continue

            current_section["tables"].append({
                "table_index": table_index,
                "rows": rows,
            })

    if (
        current_section["content"].strip()
        or current_section["tables"]
    ):
        sections.append(current_section)

    if not sections:
        raise ValueError(
            "No extractable text found in the DOCX file."
        )

    total_characters = sum(
        len(section["content"])
        + sum(
            len(cell)
            for table in section["tables"]
            for row in table["rows"]
            for cell in row
        )
        for section in sections
    )

    return {
        "file_type": "DOCX",
        "pages_count": None,
        "sections": sections,
        "page_details": [],
        "extracted_characters": total_characters,
        "warnings": warnings,
    }


def _extract_text_file(
    content: bytes,
    extension: str,
) -> dict[str, Any]:
    """Extract UTF-8 TXT or Markdown content while preserving text."""

    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise ValueError(
            "The text file must use UTF-8 encoding."
        ) from exc

    # Normalize line endings without removing paragraph structure.
    text = text.replace("\r\n", "\n").replace("\r", "\n")

    if not text.strip():
        raise ValueError("No extractable text found in the file.")

    sections = []

    if extension == ".md":
        current_section = _new_section()
        heading_pattern = re.compile(
            r"^#{1,6}[ \t]+(.+?)\s*#*\s*$"
        )

        for line in text.split("\n"):
            match = heading_pattern.match(line.strip())

            if match:
                if (
                    current_section["content"].strip()
                    or current_section["tables"]
                ):
                    sections.append(current_section)

                current_section = _new_section(
                    match.group(1).strip()
                )

                # Keep the original Markdown heading in indexed content.
                _append_text(current_section, line)

            else:
                _append_text(current_section, line)

        if (
            current_section["content"].strip()
            or current_section["tables"]
        ):
            sections.append(current_section)

    else:
        section = _new_section()
        section["content"] = text.strip()
        sections.append(section)

    total_characters = sum(
        len(section["content"])
        for section in sections
    )

    if total_characters == 0:
        raise ValueError("No extractable text found in the file.")

    return {
        "file_type": "TXT" if extension == ".txt" else "MD",
        "pages_count": None,
        "sections": sections,
        "page_details": [],
        "extracted_characters": total_characters,
        "warnings": [],
    }


def extract_document(
    content: bytes,
    filename: str,
    document_id: int,
    version_id: int,
) -> dict[str, Any]:

    extension = Path(filename).suffix.lower()

    if not content:
        raise ValueError("The uploaded file is empty.")

    if extension == ".pdf":

        if not content.startswith(b"%PDF"):
            raise ValueError(
                "The file does not have a valid PDF signature."
            )

        result = _extract_pdf(content)

    elif extension == ".docx":

        if not zipfile.is_zipfile(BytesIO(content)):
            raise ValueError(
                "The DOCX file is not a valid ZIP document."
            )

        result = _extract_docx(content)

    elif extension in (".txt", ".md"):
        result = _extract_text_file(content, extension)

    else:
        raise ValueError(
            "Unsupported format. Only PDF, DOCX, TXT and MD are accepted."
        )

    return {
        "document_id": document_id,
        "version_id": version_id,
        "filename": filename,
        "status": (
            "WARNING"
            if result["warnings"]
            else "SUCCESS"
        ),
        **result,
    }


def _extract_pdf_cell_text(page, cell_bbox) -> str:
    """
    Reconstruct PDF table-cell text using character-level coordinates.

    Preserves explicit spaces and infers missing spaces from horizontal
    gaps between characters.
    """

    if cell_bbox is None:
        return ""

    rect = pymupdf.Rect(cell_bbox)
    raw = page.get_text("rawdict", clip=rect)

    extracted_lines = []

    for block in raw.get("blocks", []):
        if block.get("type") != 0:
            continue

        for line in block.get("lines", []):
            characters = []

            for span in line.get("spans", []):
                font_size = span.get("size", 10)

                for character in span.get("chars", []):
                    characters.append({
                        "text": character.get("c", ""),
                        "bbox": character.get("bbox"),
                        "font_size": font_size,
                    })

            # Reconstruct the line from left to right.
            characters.sort(
                key=lambda character: character["bbox"][0]
                if character["bbox"]
                else 0
            )

            parts = []
            previous_right = None
            previous_font_size = 10

            for character in characters:
                char_text = character["text"]
                bbox = character["bbox"]

                if not char_text or not bbox:
                    continue

                left = bbox[0]
                right = bbox[2]
                font_size = character["font_size"] or 10

                # Preserve explicit whitespace from the PDF.
                if char_text.isspace():
                    if parts and not parts[-1].endswith(" "):
                        parts.append(" ")

                    previous_right = right
                    previous_font_size = font_size
                    continue

                if previous_right is not None:
                    gap = left - previous_right

                    reference_size = max(
                        font_size,
                        previous_font_size,
                        1,
                    )

                    # Infer a word boundary from the horizontal gap.
                    gap_threshold = max(
                        0.8,
                        reference_size * 0.20,
                    )

                    if (
                        gap > gap_threshold
                        and parts
                        and not parts[-1].endswith(" ")
                    ):
                        parts.append(" ")

                parts.append(char_text)

                previous_right = right
                previous_font_size = font_size

            line_text = "".join(parts).strip()

            if line_text:
                extracted_lines.append(line_text)

    return _normalize_cell("\n".join(extracted_lines))
