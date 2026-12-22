![Gnani AI × Pi AI Coding Harness](assets/banner.png)

# Pi Gnani AI

Use [Gnani Evon v3.5](https://docs.gnani.ai/api/LLM/overview) in [Pi Coding Agent](https://pi.dev) to work on code, transcribe recordings with Prisma, and generate speech with Timbre. This community extension uses one Gnani API key for all three services.

## Install

Use Node.js 22.19 or later and Pi 1.10.0 or later. To try the current source from a local checkout, run these commands in the repository.

```sh
npm ci
pi -e .
```

After the npm release, install the extension with `pi install npm:pi-gnani-ai`. Restart Pi to load it.

## Sign in and choose a model

1. Create an API key in the [Gnani dashboard](https://app.gnani.ai/voice).
2. Run `/login gnani` in Pi and enter your key. Alternatively, set `GNANI_API_KEY` in your shell before starting Pi. A saved key takes precedence.
3. Run `/model` and choose `gnani/evon-v3.5`. Ask Pi to read a file or explain a test failure.

With the extension installed, you can also select the model from the terminal.

```sh
pi --list-models gnani
pi --model gnani/evon-v3.5 --thinking off "Read README.md and summarize the setup steps."
```

Evon streams text and can call Pi tools. The provider uses a 64K context window and a 16K output limit. [Thinking](https://docs.gnani.ai/api/LLM/thinking) shares that output limit with the answer. Use `/thinking` to turn it off or select a budget.

| Pi level | Maximum thinking tokens |
| --- | ---: |
| `off` | 0 |
| `minimal` | 1,024 |
| `low` | 2,048 |
| `medium` | 8,192 |
| `high` | 12,288 |

## Transcribe a recording

Place a short recording in Pi’s working directory and ask Pi to use the tool.

> Use gnani_transcribe on meeting.wav and tell me when the meeting starts.

[Prisma](https://docs.gnani.ai/api/STT/speech-to-text) accepts WAV, MP3, OGG, FLAC, AAC and M4A clips up to 30 seconds. The extension limits uploads to 25 MiB.

- `prisma-v3.0` detects the language by default. You can specify up to four language hints such as `hi-IN,en-IN`.
- `prisma-v2.5` uses one language and defaults to `en-IN`.
- Both support `verbatim` and `transcribe` output. Version 3.0 also supports `codemix` and `transliterate`.

## Generate speech

> Use gnani_speak to say “The meeting is on Friday” and save it as reminder.wav. Transcribe reminder.wav to check the date.

[Timbre](https://docs.gnani.ai/api/TTS/tts-inference) accepts up to 2,048 characters. The tool writes a new 24 kHz WAV or MP3 file in the working directory. Choose an existing folder and a new file name.

- `timbre-v3.0` uses Shivani by default.
- `timbre-v2.5` uses Kaveri by default.
- Pick a [voice for your model](https://docs.gnani.ai/api/TTS/available-voices) and a language such as `hi-IN`, or leave language detection on `auto`.

## Data sent to Gnani

Evon receives the conversation, tool definitions and tool results, including any file content Pi reads. The speech tools send the selected audio or text to `api.vachana.ai` and return the transcript or output path to the active model. Only use recordings and files you can share with these services.

## Development

```sh
npm ci
npm run check
node scripts/compatibility.mjs
npm run test:live
```

`npm run check` runs type checks, offline tests and the build. The live suite requires `GNANI_API_KEY` and uses API quota. It tests Evon streaming and tool calls in a temporary Pi profile, then checks both speech model versions by transcribing synthesized audio. Publishing from this directory runs both suites.

## License

[MIT](LICENSE)
