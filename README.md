![Gnani AI × Pi AI Coding Harness](assets/banner.png)

# Pi Gnani AI

Community-maintained Gnani AI provider for Pi Coding Agent.

## Features

- Gnani Evon v3.5
- Prisma v2.5 and v3.0 speech transcription
- API key authentication
- Streaming responses
- Tool calling
- Thinking mode
- TypeScript support

## Installation

```bash
pi install npm:pi-gnani-ai
```

## Authentication

Run `/login gnani` inside Pi.

Alternatively, configure `GNANI_API_KEY`.

## Speech to text

Ask Pi to `Transcribe meeting.wav with gnani_transcribe and tell me the meeting date.`
The tool uploads the selected audio to Gnani and returns the transcript to Pi. Use a file in the working directory, up to 30 seconds and 25 MiB. WAV, MP3, OGG, FLAC, AAC and M4A are supported.

- `prisma-v3.0` detects the language by default. For hints, specify up to four languages such as `hi-IN,en-IN`.
- `prisma-v2.5` uses one language and defaults to `en-IN`.
- Both support `verbatim` and `transcribe` formats. Only v3.0 supports `codemix` and `transliterate`.

## Model

`gnani/evon-v3.5`

## License

MIT