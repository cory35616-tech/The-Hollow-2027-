# UE 5.5 cloud packaging and Pixel Streaming

## Current repository audit
The checked-in Unreal project descriptor targets UE 5.5, but the repository is a source scaffold: its Content directory / production maps, materials, meshes, animation assets, audio, and packaged Windows build are not present in the inspected tree. Therefore a real game package cannot be produced from this repository snapshot yet. The script below checks prerequisites and stops rather than claiming success.

## Pixel Streaming 2
Epic documents Pixel Streaming 2 from UE 5.5 onward. Enable the **Pixel Streaming 2** plugin in the UE 5.5 Editor (or add the plugin entry after confirming the installed engine distribution includes it), restart the editor, then package a Windows 64-bit build. The Pixel Streaming infrastructure must use the matching UE5.5 branch. The packaged application launches with `-PixelStreamingURL=ws://127.0.0.1:8888 -RenderOffScreen`; replace the signalling URL with the private address of the deployed Pixel Streaming signalling service. See https://dev.epicgames.com/documentation/en-us/unreal-engine/getting-started-with-pixel-streaming-in-unreal-engine and https://dev.epicgames.com/documentation/unreal-engine/pixel-streaming-2-overview-in-unreal-engine?lang=en-US.

## Build on a Windows machine with UE 5.5 installed
Run PowerShell from repository root:
```powershell
.\scripts\Package-UE55-PixelStreaming.ps1 -UProject "$PWD\TokyoEmpireOfSakura.uproject" -EngineRoot "C:\Program Files\Epic Games\UE_5.5" -OutputDir "$PWD\Build\Windows"
```
The script validates Content and engine build tools, invokes RunUAT BuildCookRun, and writes a launch helper. It does not install Unreal Engine or create missing art assets.

## GPU provider / Railway boundary
**Selected GPU-host candidate: RunPod Pods.** RunPod offers dedicated GPU Pods with custom container images and exposed HTTP/TCP ports. A RunPod Pod can host the packaged Linux Unreal game plus the matching UE5.5 Pixel Streaming infrastructure; the exposed player/signalling page can then be returned by the session allocator. See https://docs.runpod.io/pods/overview and https://docs.runpod.io/runpodctl/reference/runpodctl-remove-pods for Pod configuration and exposed-port URL conventions. The RunPod API key must be stored in the provider-side allocator, never in browser code or GitHub.

Railway hosts the launcher and session broker only. It is not a GPU rendering host. The repository currently contains no RunPod API key, RunPod template ID, custom GPU container image, or deployed allocator, so RunPod has been selected as the integration target but is **not provisioned or connected yet**. Creating Pods incurs usage charges; do not create one until the account, GPU type, region, image and spending limit are approved. The launcher expects these Railway variables on service `sakura-universal-launcher`:
- `STREAM_PROVIDER` (for example `aws-ec2-pixel-streaming`)
- `STREAM_SESSION_API_URL` (your authenticated session broker / allocator endpoint)
- `STREAM_SESSION_API_TOKEN` (secret; set in Railway dashboard, never commit)
- `PIXEL_STREAMING_PLAYER_URL` (HTTPS URL for the official UE5.5 Pixel Streaming player or your authenticated player page)

The provider endpoint receives `{game,engine,quality,controller,client}` and returns `{sessionId,playerUrl,expiresAt}`. It must allocate a GPU VM, start the packaged UE app and UE5.5 Pixel Streaming infrastructure, then return the player URL. Configure TLS, authentication, session expiry, cleanup, STUN/TURN and firewall rules. Never expose the session token to the browser.

For full high-end graphics on Chromebooks, use a dedicated GPU host with supported hardware video encoding. Pixel Streaming uses WebRTC and its official player supports keyboard, mouse, touch and gamepad input. Performance/resolution depend on the GPU host, encoder, network and browser. 4K streaming requires a capable GPU/encoder, bandwidth and low-latency networking; do not assume it from a GPU model name alone.

## Xbox controller test plan
1. Connect an Xbox controller by USB or Bluetooth.
2. Open /play and click Connect to Game.
3. Check that the browser reports a connected gamepad in the diagnostics.
4. Click/focus the Pixel Streaming player, then test left/right sticks, A/B, bumpers and triggers in the Unreal project.
5. Verify the UE project maps gamepad input (Enhanced Input mapping contexts / gamepad actions).
The browser diagnostic confirms only browser detection. A complete end-to-end test requires a live GPU session and a physical controller; neither can be truthfully marked passed until those are available.

## Session API
`POST /api/stream/session` asks the configured broker for a new session. If provider variables are absent it returns HTTP 503 with `CLOUD_STREAM_NOT_CONFIGURED`. The PLAY flow opens `/play` and requests a session. Provider-specific termination is not implemented until a termination endpoint contract is supplied.
