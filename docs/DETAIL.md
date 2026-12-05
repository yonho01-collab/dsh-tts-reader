# Read aloud (Seed TTS 3.0)

Ask the agent to read content aloud: paste text into the conversation and say "read this".
The agent calls the `read_aloud` tool, which synthesizes speech with Volcano Engine
Seed TTS 3.0; a play button appears in the tool card.

## Usage

- "Read this aloud: <paste your text>"
- "Use the suspense-narrator voice and read a bit faster"

Markdown is cleaned before synthesis: heading marks, bold, table pipes, images and
URLs are not spoken; code blocks are skipped entirely. Long text is split into
segments and played in order.

## Configuration

A Volcano Engine API Key is required. Keys stay out of configuration files:

1. **Environment variable (recommended)**: run
   `launchctl setenv VOLC_TTS_API_KEY <your key>` and restart DeepSeek Harness.
2. **Credential store**: write the key under the name `VOLC_TTS_API_KEY`.

The model must be Seed TTS 3.0 (endpoint
`/api/v3/text-to-speech/{voice_id}/streaming`); voice IDs end with
`_v3_uranus_bigtts`.

## Known limitations

- The first playback requires one click on the ▶ button in the tool card — browsers
  block audio that starts without a user gesture, and DSH does not yet support
  assistant-side audio output.
- Audio lives in a bounded in-memory cache (40 segments / 30 minutes); expired
  links return 404 — ask the agent to read again.
- Billing counts input text characters; each CJK character counts as 2 billable
  characters. The official docs do not state whether inline tags are billed.

The Chinese detail page (docs/DETAIL.zh.md) carries the fuller copy.
