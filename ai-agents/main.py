#!/usr/bin/env python3
"""AIOU Coaching multi-agent CLI — Google Gemini API CLI wrapper.

Urdu: Ye orchestrator user ki command ke mutabiq relevant agent chalata hai.
English: All model requests go through the official gemini-api executable.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).resolve().parent))

from agents import (  # noqa: E402
    run_admission_agent,
    run_assignment_checker,
    run_mcq_agent,
    run_notes_agent,
    run_whatsapp_agent,
)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="AIOU Coaching AI Agents — notes, MCQs, assignment feedback, WhatsApp and admissions."
    )
    sub = parser.add_subparsers(dest="agent", required=True)

    notes = sub.add_parser("notes", help="Generate bilingual Urdu + English study notes.")
    notes.add_argument("subject_code", help="AIOU course/subject code, e.g. 8601")
    notes.add_argument("topic", nargs="*", help="Topic title; if omitted, it will be asked interactively.")
    notes.add_argument("--model", choices=["gemini-3.8-flash", "gemini-3.5-flash-lite"], default="gemini-3.8-flash")
    notes.add_argument("--out", help="Optional output Markdown file.")

    mcq = sub.add_parser("mcq", help="Generate 50 practice MCQs with explanations.")
    mcq.add_argument("subject_code", help="AIOU course/subject code, e.g. 8602")
    mcq.add_argument("chapter", nargs="*", help="Chapter name/number.")
    mcq.add_argument("--model", choices=["gemini-3.8-flash", "gemini-3.5-flash-lite"], default="gemini-3.8-flash")
    mcq.add_argument("--out-dir", help="Optional output directory.")

    check = sub.add_parser("check", help="Review a student-written assignment PDF.")
    check.add_argument("pdf", help="Path to the PDF file.")
    check.add_argument("--rubric", help="Optional marking rubric or total marks, e.g. '20 marks'.")
    check.add_argument("--model", choices=["gemini-3.8-flash", "gemini-3.5-flash-lite"], default="gemini-3.8-flash")
    check.add_argument("--consent-to-google-upload", action="store_true",
                       help="Confirm that you have permission to send this PDF to Google's Gemini API.")

    wa = sub.add_parser("whatsapp", help="Create a daily WhatsApp learning pack.")
    wa.add_argument("topic", nargs="+", help="Today's course/topic.")
    wa.add_argument("--model", choices=["gemini-3.8-flash", "gemini-3.5-flash-lite"], default="gemini-3.5-flash-lite")
    wa.add_argument("--out-dir", help="Optional output directory.")

    admission = sub.add_parser("admission", help="Draft a formal admission-status email; does not send it.")
    admission.add_argument("tracking_number", help="AIOU tracking/reference number.")
    admission.add_argument("program", help="Program name, e.g. BS English or B.Ed.")
    admission.add_argument("--model", choices=["gemini-3.8-flash", "gemini-3.5-flash-lite"], default="gemini-3.5-flash-lite")

    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()
    try:
        if args.agent == "notes":
            topic = " ".join(args.topic).strip() or input("Topic name: ").strip()
            if not topic:
                parser.error("A topic name is required.")
            path = run_notes_agent(args.subject_code, topic, args.model, args.out)
        elif args.agent == "mcq":
            chapter = " ".join(args.chapter).strip() or input("Chapter name/number: ").strip()
            if not chapter:
                parser.error("A chapter is required.")
            path = run_mcq_agent(args.subject_code, chapter, args.model, args.out_dir)
        elif args.agent == "check":
            path = run_assignment_checker(args.pdf, args.model, args.rubric, args.consent_to_google_upload)
        elif args.agent == "whatsapp":
            path = run_whatsapp_agent(" ".join(args.topic), args.model, args.out_dir)
        else:
            path = run_admission_agent(args.tracking_number, args.program, args.model)
        print(f"\nDone. Output saved to: {path}")
        return 0
    except (ValueError, RuntimeError, FileNotFoundError, TimeoutError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
