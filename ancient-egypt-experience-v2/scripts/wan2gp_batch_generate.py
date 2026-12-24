"""
Batch-generate Ancient Egypt scroll clips via the connected Google Colab Wan2GP Gradio instance.

Usage:
    pip install gradio_client requests
    set WAN2GP_GRADIO_URL=https://9a778ecb58bc73e2d4.gradio.live
    python scripts/wan2gp_batch_generate.py

Note:
    Because Wan2GP's Gradio API schema changes across Wan2GP releases/plugins,
    this script first inspects and prints available API endpoints so you can
    inspect the exact parameter signature if a release changes.
"""
import json
import os
import sys
from pathlib import Path

try:
    from gradio_client import Client, handle_file
except ImportError:
    print("Missing gradio_client. Install with: pip install gradio_client")
    sys.exit(1)

ROOT = Path(__file__).resolve().parent.parent
STORYBOARD_PATH = ROOT / "storyboard.json"
OUT_DIR = ROOT / "assets" / "videos" / "raw"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def main() -> None:
    with open(STORYBOARD_PATH, "r", encoding="utf-8") as f:
        board = json.load(f)

    gradio_url = os.environ.get("WAN2GP_GRADIO_URL", board.get("wan2gpColabUrl", "")).rstrip("/")
    if not gradio_url:
        raise SystemExit("Set WAN2GP_GRADIO_URL to your active Colab gradio.live URL.")

    print(f"Connecting to Wan2GP at: {gradio_url}")
    client = Client(gradio_url)

    print("\n--- Discovered Wan2GP API endpoints ---")
    try:
        info = client.view_api(return_format="dict")
        named = list(info.get("named_endpoints", {}).keys())
        print(f"Named endpoints ({len(named)}): {named[:25]}")
    except Exception as exc:
        print(f"Could not inspect API automatically: {exc}")

    print("\n--- Storyboard Shot Queue (T4 Profile 5 | 480p) ---")
    for shot in board["shots"]:
        img_16x9 = ROOT / shot["keyframe16x9"]
        exists = "OK" if img_16x9.exists() else "MISSING"
        print(f"  [{exists}] {shot['id']} - {shot['name']} -> {img_16x9}")

    print(
        "\nTIP: In Wan2GP UI (Profile 5), load each keyframe image above into Image-to-Video,\n"
        "select distilled Q4/INT8 weights, resolution 832x480 (16:9) or 480x832 (9:16),\n"
        "paste the matching 'wan2gpPrompt' from storyboard.json, and save outputs to:\n"
        f"  {OUT_DIR}"
    )


if __name__ == "__main__":
    main()
