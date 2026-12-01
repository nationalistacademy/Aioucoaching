# AIOU Coaching — Gemini CLI Multi-Agent Toolkit

Five beginner-friendly agents use Google's official `gemini-api` command-line tool. Python only starts the CLI with `subprocess`; **there is no direct Gemini API call or Python GenAI SDK in this folder**.

## Agents and outputs

| Command | Agent | Output |
|---|---|---|
| `notes 8601 "Topic"` | Notes Agent | `/notes/<subject>-<topic>.md` |
| `mcq 8602 "Chapter 1"` | MCQ Agent | `/mcqs/<subject>-<chapter>.json` and `.md` |
| `check ./assignment.pdf` | Assignment Checker | `/ai-agents/output/assignments/*-feedback.md` |
| `whatsapp "Today's topic"` | WhatsApp Content Agent | `/ai-agents/output/whatsapp/*.md` |
| `admission TRACKING "BS English"` | Admission Helper | `/ai-agents/output/admission/*.md` |

Generated material is a draft/learning aid. Verify academic content against current official course material. Assignment feedback is not official marking or a plagiarism verdict. Admission emails are drafts and are never sent automatically.

## 1. Install official Google Gemini API CLI

The official project is [google-gemini/gemini-api-cli](https://github.com/google-gemini/gemini-api-cli). This repository integrates the official executable as a dependency rather than copying/forking Google's source code.

**Windows PowerShell (official installer):**
```powershell
iwr -useb https://raw.githubusercontent.com/google-gemini/gemini-api-cli/main/scripts/install.ps1 | iex
```

**macOS / Linux (official installer):**
```bash
curl -fsSL https://raw.githubusercontent.com/google-gemini/gemini-api-cli/main/scripts/install.sh | bash
```

Close and reopen the terminal, then verify:
```bash
gemini-api --help
gemini-api version
```

## 2. Configure the free-tier API key

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Copy `.env.example` to a repository-root file named `.env`.
3. Put your key after `GEMINI_API_KEY=`. Never commit `.env`.

Example `.env`:
```dotenv
GEMINI_API_KEY=your_real_key_here
```

The official CLI also supports secure local configuration:
```bash
gemini-api configure --api-key "YOUR_GEMINI_API_KEY"
gemini-api whoami
```
Prefer the ignored `.env` file for this project; avoid pasting real keys into shell history. The environment variable takes precedence over the CLI's stored credential, so check `gemini-api whoami` if you have multiple keys configured.

## 3. Python setup

Python 3.10+ is required. No third-party Python packages are required.

From the repository root:
```bash
python --version
python ai-agents/main.py --help
```
On some Windows installations, use `py` instead of `python`.

## 4. Run the five agents

Run commands from the repository root.

**Notes**
```bash
python ai-agents/main.py notes 8601 "Introduction to Communication"
``

**MCQs — creates both JSON and Markdown**
```bash
python ai-agents/main.py mcq 8602 "Chapter 1: Foundations"
``

**Assignment PDF review** — asks permission before sending the PDF to Google:
```bash
python ai-agents/main.py check ./assignment.pdf
``
After reading the privacy notice, enter `y` only if you have permission and have removed unnecessary personal information. Or explicitly confirm in a controlled script with:
```bash
python ai-agents/main.py check ./assignment.pdf --consent-to-google-upload --rubric "20 marks: content 10, structure 5, references 5"
``

**WhatsApp daily pack**
```bash
python ai-agents/main.py whatsapp "English Grammar: Tenses"
``

**Admission email draft**
```bash
python ai-agents/main.py admission AIOU-123456 "BS English"
``

## 5. Model policy

Only these two model IDs are accepted by the program:
- `gemini-3.8-flash` — default for notes, MCQs and PDF feedback.
- `gemini-3.5-flash-lite` — default for high-volume WhatsApp packs and admission drafts.

Select either with `--model gemini-3.8-flash` or `--model gemini-3.5-flash-lite`. The code rejects other model names, including paid models. Actual free quota, regional availability and rate limits are controlled by Google and can change; the repository cannot guarantee unlimited free usage.

## Privacy, safety and academic integrity

- The assignment PDF is transmitted to Google's Gemini service for analysis only after user consent. Redact CNIC, phone, home address, student IDs and unrelated personal data first.
- Never put a real key in Git, source code, screenshots or issue comments. Root `.env` is ignored by Git.
- Assignment checking gives provisional learning feedback, not official AIOU marks and not a definitive plagiarism/AI detector.
- Do not use the tool to produce work to submit as if it were the student's own. Students remain responsible for authorship, citations and final submissions.
- The admission helper drafts a message; it does not access AIOU records and does not send email.
- No student PDF, prompt response or generated content is uploaded to this Git repository automatically.

## Troubleshooting

- `gemini-api not found`: install the official CLI and reopen the terminal.
- `GEMINI_API_KEY not found`: ensure the repository-root `.env` exists and has a non-empty key.
- `model not found / quota`: check `gemini-api models list` and Google AI Studio quota/region access. Do not replace the model with a paid model.
- MCQ JSON validation error: rerun the command; the agent only writes files when exactly 50 structurally valid questions are returned.

## Files

- `main.py`: command router/orchestrator.
- `agents.py`: five agent workflows and file outputs.
- `common.py`: safe environment loading and CLI subprocess wrapper.
- `prompts/`: editable prompts for all five agents.
- `output/`: generated feedback/drafts (not committed).
