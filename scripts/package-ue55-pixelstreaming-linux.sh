#!/usr/bin/env bash
set -euo pipefail
UPROJECT="${1:-$(pwd)/TokyoEmpireOfSakura.uproject}"
ENGINE_ROOT="${UE_ROOT:-/opt/UnrealEngine}"
OUTPUT_DIR="${2:-$(pwd)/Build/Linux}"
PIXEL_STREAMING_URL="${PIXEL_STREAMING_URL:-ws://127.0.0.1:8888}"
if [[ ! -f "$UPROJECT" ]]; then echo "Missing .uproject: $UPROJECT" >&2; exit 2; fi
PROJECT_DIR="$(cd "$(dirname "$UPROJECT")" && pwd)"
if [[ ! -d "$PROJECT_DIR/Content" ]]; then echo "Content directory missing. Add actual game maps/assets before packaging." >&2; exit 3; fi
UAT="$ENGINE_ROOT/Engine/Build/BatchFiles/RunUAT.sh"
if [[ ! -x "$UAT" ]]; then echo "Unreal Engine 5.5 RunUAT not found: $UAT" >&2; exit 4; fi
mkdir -p "$OUTPUT_DIR"
"$UAT" BuildCookRun -project="$UPROJECT" -noP4 -platform=Linux -clientconfig=Shipping -build -cook -stage -pak -archive -archivedirectory="$OUTPUT_DIR"
cat > "$OUTPUT_DIR/Start-PixelStreaming.sh" <<EOF
#!/usr/bin/env bash
set -euo pipefail
APP="$(find "$OUTPUT_DIR" -type f -executable -name 'TokyoEmpireOfSakura' -o -name 'TokyoEmpireOfSakura.sh' | head -n1)"
if [[ -z "$APP" ]]; then echo "Game executable not found" >&2; exit 5; fi
exec "$APP" -PixelStreamingURL="$PIXEL_STREAMING_URL" -RenderOffScreen
EOF
chmod +x "$OUTPUT_DIR/Start-PixelStreaming.sh"
echo "Linux package created at $OUTPUT_DIR"
