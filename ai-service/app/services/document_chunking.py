
import re
from typing import Any

from app.config.chunking_config import (
    CHUNK_SIZE,
    CHUNK_OVERLAP,
    TABLE_CHUNK_SIZE,
)


def _clean_text(text: str) -> str:
    """Normalize whitespace while preserving paragraph boundaries."""

    text = text.replace("\x00", " ")
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)

    return text.strip()


def _find_split_position(
    text: str,
    start: int,
    hard_end: int,
    minimum_end: int,
) -> int:
    """Prefer paragraph, sentence and word boundaries."""

    paragraph_position = text.rfind("\n\n", minimum_end, hard_end)

    if paragraph_position > start:
        return paragraph_position

    sentence_positions = [
        text.rfind(marker, minimum_end, hard_end)
        for marker in (". ", "? ", "! ", "。")
    ]

    sentence_position = max(sentence_positions)

    if sentence_position > start:
        return sentence_position + 1

    space_position = text.rfind(" ", minimum_end, hard_end)

    if space_position > start:
        return space_position

    return hard_end


def _split_long_text(
    text: str,
    chunk_size: int,
    overlap: int,
) -> list[str]:
    """Split text into overlapping chunks without cutting normal words."""

    text = _clean_text(text)

    if not text:
        return []

    if len(text) <= chunk_size:
        return [text]

    chunks = []
    start = 0

    while start < len(text):
        hard_end = min(start + chunk_size, len(text))

        if hard_end == len(text):
            piece = text[start:hard_end].strip()

            if piece:
                chunks.append(piece)

            break

        minimum_end = start + int(chunk_size * 0.70)

        end = _find_split_position(
            text,
            start,
            hard_end,
            minimum_end,
        )

        piece = text[start:end].strip()

        if piece:
            chunks.append(piece)

        if end >= len(text):
            break

        next_start = max(start + 1, end - overlap)

        while (
            next_start < end
            and next_start > 0
            and text[next_start].isalnum()
            and text[next_start - 1].isalnum()
        ):
            next_start += 1

        if next_start <= start:
            next_start = end

        start = next_start

    return chunks


def _clean_table_cell(cell: Any) -> str:
    """Convert a table cell to normalized text."""

    if cell is None:
        return ""

    return _clean_text(str(cell)).replace("\n", " ")


def _is_data_row(row: list[str]) -> bool:
    """Detect data rows using the numeric credits column."""

    if len(row) < 2 or not any(row):
        return False

    last_cell = row[-1].strip()

    return bool(
        re.fullmatch(r"\d+(?:[.,]\d+)?", last_cell)
    )


def _normalize_table(
    rows: list[list[Any]],
) -> tuple[list[str], list[list[str]]]:
    """
    Merge multi-row headers and propagate module names
    to subsequent subject rows.
    """

    cleaned_rows = []

    for row in rows:
        if not isinstance(row, (list, tuple)):
            continue

        cleaned_rows.append([
            _clean_table_cell(cell)
            for cell in row
        ])

    cleaned_rows = [
        row for row in cleaned_rows
        if any(row)
    ]

    if not cleaned_rows:
        return [], []

    column_count = max(len(row) for row in cleaned_rows)

    normalized_rows = [
        row + [""] * (column_count - len(row))
        for row in cleaned_rows
    ]

    first_data_index = next(
        (
            index
            for index, row in enumerate(normalized_rows)
            if _is_data_row(row)
        ),
        None,
    )

    if first_data_index is None:
        header_rows = normalized_rows
        data_rows = []
    else:
        header_rows = normalized_rows[:first_data_index]
        data_rows = normalized_rows[first_data_index:]

    headers = []

    for column_index in range(column_count):
        fragments = []

        for row in header_rows:
            value = row[column_index].strip()

            if value and value not in fragments:
                fragments.append(value)

        header = " ".join(fragments).strip()

        if not header:
            header = f"Column {column_index + 1}"

        headers.append(header)

    normalized_data = []
    current_group = ""

    for row in data_rows:
        row = row.copy()

        if row[0]:
            current_group = row[0]
        elif current_group:
            row[0] = current_group

        normalized_data.append(row)

    return headers, normalized_data


def _render_table_rows(
    headers: list[str],
    rows: list[list[str]],
) -> list[str]:
    """Render table rows as labeled key-value pairs."""

    rendered = []

    for row in rows:
        values = []

        for index, value in enumerate(row):
            if not value:
                continue

            header = (
                headers[index]
                if index < len(headers)
                else f"Column {index + 1}"
            )

            values.append(f"{header}: {value}")

        if values:
            rendered.append(" | ".join(values))

    return rendered


def _chunk_table(
    rows: list[list[Any]],
    chunk_size: int,
) -> list[str]:
    """
    Group complete table rows into chunks.

    Every chunk repeats the normalized header.
    A complete row is never split.
    """

    headers, data_rows = _normalize_table(rows)

    if not headers:
        return []

    header_content = "Table columns: " + " | ".join(headers)

    rendered_rows = _render_table_rows(
        headers,
        data_rows,
    )

    if not rendered_rows:
        return [header_content]

    chunks = []
    current_rows = []
    current_length = len(header_content) + 1

    for row in rendered_rows:
        row_length = len(row) + 1

        if current_rows and current_length + row_length > chunk_size:
            chunks.append(
                header_content + "\n" + "\n".join(current_rows)
            )

            current_rows = []
            current_length = len(header_content) + 1

        current_rows.append(row)
        current_length += row_length

    if current_rows:
        chunks.append(
            header_content + "\n" + "\n".join(current_rows)
        )

    # Avoid a final one-row chunk when two rows can fit together.
    if len(chunks) >= 2:
        last_chunk_rows = chunks[-1].splitlines()[1:]
        previous_chunk_rows = chunks[-2].splitlines()[1:]

        if len(last_chunk_rows) == 1 and len(previous_chunk_rows) > 1:
            moved_row = previous_chunk_rows[-1]

            candidate_previous = (
                header_content
                + "\n"
                + "\n".join(previous_chunk_rows[:-1])
            )

            candidate_last = (
                header_content
                + "\n"
                + moved_row
                + "\n"
                + last_chunk_rows[0]
            )

            if len(candidate_last) <= chunk_size:
                chunks[-2] = candidate_previous
                chunks[-1] = candidate_last

    return chunks


def chunk_document(
    extraction_result: dict[str, Any],
    chunk_size: int = CHUNK_SIZE,
    overlap: int = CHUNK_OVERLAP,
    table_chunk_size: int = TABLE_CHUNK_SIZE,
) -> dict[str, Any]:
    """
    Generate text and table chunks from an extraction result.

    Expected input:
        document_id
        version_id
        filename
        sections

    Returns chunks with source metadata.
    """

    if chunk_size <= 0:
        raise ValueError("chunk_size must be greater than zero.")

    if table_chunk_size <= 0:
        raise ValueError("table_chunk_size must be greater than zero.")

    if overlap < 0 or overlap >= chunk_size:
        raise ValueError(
            "overlap must be non-negative and smaller than chunk_size."
        )

    required_fields = (
        "document_id",
        "version_id",
        "filename",
        "sections",
    )

    for field in required_fields:
        if field not in extraction_result:
            raise ValueError(f"Missing extraction field: {field}")

    if extraction_result.get("status") not in ("SUCCESS", "WARNING"):
        raise ValueError(
            "Only successfully extracted documents can be chunked."
        )

    document_id = extraction_result["document_id"]
    version_id = extraction_result["version_id"]
    filename = extraction_result["filename"]
    sections = extraction_result["sections"]

    chunks = []
    chunk_index = 0

    def add_chunk(
        content: str,
        metadata: dict[str, Any],
    ) -> None:
        nonlocal chunk_index

        content = content.strip()

        if not content:
            return

        chunks.append({
            "chunk_index": chunk_index,
            "content": content,
            "metadata": {
                "document_id": document_id,
                "version_id": version_id,
                "filename": filename,
                **metadata,
            },
        })

        chunk_index += 1

    for section_index, section in enumerate(sections):
        section_title = section.get("title") or "Untitled section"

        # ==========================================
        # 1. TEXT CHUNKING
        # ==========================================

        prose = section.get("content") or ""

        table_marker = re.search(
            r"\[Table\s+\d+\]",
            prose,
            flags=re.IGNORECASE,
        )

        if table_marker:
            prose = prose[:table_marker.start()]

        text_chunks = _split_long_text(
            prose,
            chunk_size,
            overlap,
        )

        for part_index, part in enumerate(text_chunks):
            content = f"Section: {section_title}\n\n{part}"

            add_chunk(
                content,
                {
                    "section_title": section_title,
                    "section_index": section_index,
                    "content_type": "text",
                    "part_index": part_index,
                },
            )

        # ==========================================
        # 2. TABLE CHUNKING
        # ==========================================

        tables = section.get("tables") or []

        for table in tables:
            rows = table.get("rows") or []

            if not rows:
                continue

            page = table.get("page")
            table_index = table.get("table_index")

            source = (
                f"Section: {section_title}\n"
                f"Page: {page if page is not None else 'Unknown'}\n"
                f"Table: {table_index if table_index is not None else 'Unknown'}"
            )

            # Reserve space for source metadata and separator.
            source_overhead = len(source) + 2
            available_table_size = table_chunk_size - source_overhead

            if available_table_size <= 0:
                raise ValueError(
                    "TABLE_CHUNK_SIZE is too small for source metadata."
                )

            table_chunks = _chunk_table(
                rows,
                available_table_size,
            )

            for table_part_index, table_content in enumerate(table_chunks):
                content = f"{source}\n\n{table_content}"

                add_chunk(
                    content,
                    {
                        "section_title": section_title,
                        "section_index": section_index,
                        "content_type": "table",
                        "page": page,
                        "table_index": table_index,
                        "table_part_index": table_part_index,
                    },
                )

    return {
        "document_id": document_id,
        "version_id": version_id,
        "filename": filename,
        "total_chunks": len(chunks),
        "chunks": chunks,
    }
