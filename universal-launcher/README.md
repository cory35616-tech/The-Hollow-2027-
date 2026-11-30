# Sakura Universal Launcher
Railway-hosted web launcher/PWA and Chrome extension for Tokyo: Empire of Sakura.

## Railway
Set service root directory to `/universal-launcher`, builder RAILPACK, start command `npm start`, health check `/health`. The app listens on `0.0.0.0:$PORT`.

## ChromeOS
Open the deployed HTTPS URL in Chrome and choose Install page as app. Connect an Xbox controller by Bluetooth or USB; the browser Gamepad API reports standard controller input.

## Chrome extension
Load the `extension` directory as an unpacked extension at chrome://extensions. Update the `base` URL in popup.js after the Railway domain is generated.

## Universal graphics
This project implements a compatibility/profile layer and launcher metadata, not a universal GPU driver. It preserves shared content/art direction while adjusting render settings by capability. Exact frame rate/fidelity cannot be identical across hardware. Full Unreal Engine visuals on low-power devices require a real GPU streaming provider, packaged Unreal build, signaling and streaming endpoint. Those are explicitly NOT CONFIGURED here.

## Runtime status
The Railway service serves the launcher and APIs. It does not render Unreal Engine workloads. The browser game/runtime and cloud GPU stream must be connected separately before the PLAY action can launch the full production game.