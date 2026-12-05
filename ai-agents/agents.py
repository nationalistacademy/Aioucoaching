"""Five AIOU Coaching agents. Every model call uses the official Gemini CLI."""
from __future__ import annotations

import json
import re
from datetime import datetime
from pathlib import Path
from typing import Any

from common import ROOT, call_gemini, load_prompt, safe_filename

NOTES_DIR = ROOT / "notes"
MCQ_DIR = ROOT / "mcqs"
OUTPUT_DIR = ROOT / "ai-agents" / "output"


def _date_stamp() -> str:
    return datetime.now().strftime("%Y%m%d-%H%M")


def _ask(prompt_name: str, values: dict[str, str], model: str) -> str:
    template = load_prompt(prompt_name)
    for key, value in values.items():
        template = template.replace("{{" + key + "}}", value)
    return call_gemini(template, model=model, system=(
        "You are an educational support assistant for AIOU Coaching in Pakistan. "
        "Be accurate, transparent, beginner-friendly and bilingual Urdu + English where requested. "
        "Never invent official AIOU policies, citations, textbook page numbers or admission status. "
        "Clearly label uncertainty and AI-generated learning material."
    ))


def run_notes_agent(subject_code: str, topic: str, model: str, output: str | None = None) -> Path:
    """Create easy bilingual notes as a Markdown file."""
    result = _ask("notes.md", {"SUBJECT_CODE": subject_code, "TOPIC": topic}, model)
    path = Path(output).expanduser() if output else NOTES_DIR / f"{safe_filename(subject_code)}-{safe_filename(topic)}.md"
    if not path.is_absolute():
        path = ROOT / path
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        f"<!-- AI-generated study aid. Verify against current AIOU course materials. -->\n"
        f"# {subject_code} — {topic}\n\n{result.strip()}\n",
        encoding="utf-8",
    )
    return path


def _extract_json(text: str) -> Any:
    """Extract JSON object from plain text or a fenced code block."""
    cleaned = re.sub(r"^\s*\x60{3}(?:json)?\s*|\s*\x60{3}\s*$", "", text.strip(), flags=re.I)
    start, end = cleaned.find("{"), cleaned.rfind("}")
    if start < 0 or end <= start:
        raise ValueError("Gemini response did not contain a JSON object. Try again or inspect the CLI output.")
    return json.loads(cleaned[start:end + 1])


def _mcq_markdown(data: dict[str, Any], subject_code: str, chapter: str) -> str:
    lines = [f"# {subject_code} — {chapter}: Practice MCQs", "",
             "> AI-generated practice set. Verify answers against your official course material.", ""]
    for index, item in enumerate(data["questions"], start=1):
        lines.extend([f"## Q{index}. {item['question']}", ""])
        for key in ("A", "B", "C", "D"):
            lines.append(f"- **{key}.** {item['options'][key]}")
        lines.extend(["", f"**Correct answer:** {item['answer']}",
                      f"**Explanation:** {item['explanation']}", ""])
    return "\n".join(lines)


def run_mcq_agent(subject_code: str, chapter: str, model: str, out_dir: str | None = None) -> Path:
    raw = _ask("mcq.md", {"SUBJECT_CODE": subject_code, "CHAPTER": chapter}, model)
    data = _extract_json(raw)
    questions = data.get("questions") if isinstance(data, dict) else None
    if not isinstance(questions, list) or len(questions) != 50:
        raise ValueError("MCQ output must contain exactly 50 questions. No files were saved; please retry.")
    for i, item in enumerate(questions, 1):
        if not isinstance(item, dict) or not all(k in item for k in ("question", "options", "answer", "explanation")):
            raise ValueError(f"MCQ #{i} is missing a required field.")
        if set(item["options"]) != {"A", "B", "C", "D"} or item["answer"] not in {"A", "B", "C", "D"}:
            raise ValueError(f"MCQ #{i} must have options A-D and one correct answer.")
    data["subject_code"] = subject_code
    data["chapter"] = chapter
    data["generated_at"] = datetime.now().astimezone().isoformat()
    folder = Path(out_dir).expanduser() if out_dir else MCQ_DIR
    if not folder.is_absolute():
        folder = ROOT / folder
    folder.mkdir(parents=True, exist_ok=True)
    stem = f"{safe_filename(subject_code)}-{safe_filename(chapter)}"
    json_path = folder / f"{stem}.json"
    md_path = folder / f"{stem}.md"
    json_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    md_path.write_text(_mcq_markdown(data, subject_code, chapter), encoding="utf-8")
    return md_path


def run_assignment_checker(pdf: str, model: str, rubric: str | None, consent: bool) -> Path:
    """Review a student-authored PDF; this is feedback, not official grading."""
    pdf_path = Path(pdf).expanduser().resolve()
    if not pdf_path.is_file() or pdf_path.suffix.lower() != ".pdf":
        raise FileNotFoundError(f"PDF not found or not a PDF file: {pdf_path}")
    if not consent:
        print("Privacy notice: this PDF will be sent to Google's Gemini API for analysis.")
        print("Remove CNIC, phone numbers, addresses and other private details before continuing.")
        answer = input("Do you have permission to send this PDF to Google for AI feedback? [y/N]: ").strip().lower()
        if answer not in {"y", "yes"}:
            raise ValueError("Cancelled. PDF was not sent.")
    template = load_prompt("assignment-checker.md").replace("{{RUBRIC}}", rubric or "No rubric supplied. Give criterion-based feedback and a clearly labelled provisional score out of 100.")
    result = call_gemini(template, model=model, input_file=pdf_path, timeout=600)
    folder = OUTPUT_DIR / "assignments"
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / f"{safe_filename(pdf_path.stem)}-feedback-{_date_stamp()}.md"
    path.write_text(
        f"# Assignment feedback: {pdf_path.name}\n\n"
        "> AI-generated formative feedback only. This is not an official AIOU mark, plagiarism verdict, or academic decision.\n\n"
        f"{result.strip()}\n",
        encoding="utf-8",
    )
    return path


def run_whatsapp_agent(topic: str, model: str, out_dir: str | None = None) -> Path:
    result = _ask("whatsapp.md", {"TOPIC": topic}, model)
    folder = Path(out_dir).expanduser() if out_dir else OUTPUT_DIR / "whatsapp"
    if not folder.is_absolute():
        folder = ROOT / folder
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / f"{safe_filename(topic)}-{_date_stamp()}.md"
    path.write_text(f"# Daily WhatsApp learning pack: {topic}\n\n{result.strip()}\n", encoding="utf-8")
    return path


def run_admission_agent(tracking_number: str, program: str, model: str) -> Path:
    result = _ask("admission.md", {"TRACKING_NUMBER": tracking_number, "PROGRAM": program}, model)
    folder = OUTPUT_DIR / "admission"
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / f"admission-enquiry-{safe_filename(tracking_number)}-{_date_stamp()}.md"
    path.write_text(
        "# Admission enquiry email draft\n\n"
        "**To:** adms@aiou.edu.pk\n"
        "**Subject:** Request for Admission Status — " + tracking_number + "\n\n"
        "> Draft only. Verify the tracking number and recipient before sending. This tool does not send email.\n\n"
        + result.strip() + "\n",
        encoding="utf-8",
    )
    return path
