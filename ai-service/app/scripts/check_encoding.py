
import json
from pathlib import Path

FILE = Path("tests/data/chunking_result.json")

MOJIBAKE_MARKERS = [
    "Ã",
    "Â",
    "â€™",
    "â€œ",
    "â€",
    "\ufffd",
]

def main():
    if not FILE.exists():
        print(f"ERROR: File not found: {FILE}")
        return

    with FILE.open("r", encoding="utf-8") as f:
        data = json.load(f)

    chunks = data.get("chunks", [])
    corrupted = []

    for chunk in chunks:
        content = chunk.get("content", "")

        for marker in MOJIBAKE_MARKERS:
            if marker in content:
                corrupted.append({
                    "chunk_index": chunk.get("chunk_index"),
                    "marker": marker,
                    "content": content[:200],
                })
                break

    print("\n========== ENCODING REPORT ==========")
    print(f"Total chunks: {len(chunks)}")
    print(f"Potentially corrupted chunks: {len(corrupted)}")

    if corrupted:
        print("\nPOTENTIAL ENCODING ISSUES:")
        for item in corrupted:
            print(f"\nChunk {item['chunk_index']}")
            print(f"Marker: {item['marker']}")
            print(item["content"])
    else:
        print("\nSUCCESS: No common mojibake markers detected.")

    print("\n========== UTF-8 CHECK ==========")

    for word in ["1ère année", "Mathématiques", "Systèmes"]:
        found = any(word in c.get("content", "") for c in chunks)
        print(f"{word}: {'FOUND' if found else 'NOT FOUND'}")


if __name__ == "__main__":
    main()
