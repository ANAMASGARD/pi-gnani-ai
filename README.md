![Gnani AI × Pi AI Coding Harness](assets/banner.png)

# Pi Gnani AI

## Install in Pi

Exit Pi if it’s running. Run this command in your **terminal** with [Pi Coding Agent](https://pi.dev) 1.10.0 or later and Node.js 22.19 or later.

```sh
pi install npm:pi-gnani-ai
```

**Already ran `npm i pi-gnani-ai`?** The command in npm’s Install box adds a Node.js dependency. Pi needs the command above to register the extension. You can run it right away.

## Sign in and start chatting

1. Create an API key in the [Gnani dashboard](https://app.gnani.ai/voice). One key works for Evon, Prisma and Timbre.
2. In your terminal, run `pi` from the folder where you want to work.
3. Inside Pi, type `/login gnani` and press Enter. If the provider picker opens, select **Gnani AI** and press Enter.
4. Paste your key into the **Enter Gnani API key** prompt and press Enter. Keep the key out of chat.
5. Run `/model gnani/evon-v3.5` to select [Evon v3.5](https://docs.gnani.ai/api/LLM/overview).
6. Try asking Pi to write a JavaScript function that reverses a string and show an example.

**Gnani missing from the provider list?** Exit Pi and run `pi list` in your terminal. Look for `npm:pi-gnani-ai`. If it’s missing, run the install command above. Start a new Pi session with `pi` and try `/login gnani` again.

## Use Evon from the terminal

You can also set `GNANI_API_KEY` in your shell before starting Pi to skip the login prompt. A saved key takes precedence. Once authenticated, check that Pi lists `evon-v3.5` and send a prompt.

```sh
pi --list-models gnani
pi --model gnani/evon-v3.5 --thinking off "Write a JavaScript function that reverses a string."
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

To try this community extension from a source checkout, run `npm ci` and then `pi -e .` in the repository. To run the checks, use the following commands.

```sh
npm ci
npm run check
node scripts/compatibility.mjs
npm run test:live
```

`npm run check` runs type checks, offline tests and the build. The live suite requires `GNANI_API_KEY` and uses API quota. It tests Evon streaming and tool calls in a temporary Pi profile, then checks both speech model versions by transcribing synthesized audio. Publishing from this directory runs both suites.

## License

[MIT](LICENSE)
