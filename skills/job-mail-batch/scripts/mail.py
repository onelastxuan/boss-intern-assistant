"""Job mail batch. No network activity except explicit send."""
import argparse
import getpass
import hashlib
import json
import os
import re
import smtplib
import ssl
import time
import unicodedata
from email.message import EmailMessage
from email.policy import SMTP
from pathlib import Path

ADDRESS = re.compile(r"[\w.+-]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}", re.ASCII | re.I)


def extract(text):
    text = unicodedata.normalize("NFKC", text)
    text = re.sub(r"[ \t]*(?:@|\[at\]|\(at\)|【at】)[ \t]*", "@", text, flags=re.I)
    text = re.sub(r"[ \t]*(?:\[dot\]|\(dot\)|【dot】)[ \t]*", ".", text, flags=re.I)
    return list(dict.fromkeys(m.lower() for m in ADDRESS.findall(text)))


def require(ok, why):
    if not ok:
        raise ValueError(why)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def plan(path):
    folder = path.parent
    cfg = json.loads(path.read_text(encoding="utf-8-sig"))
    sender = cfg["from"].strip().lower()
    require(ADDRESS.fullmatch(sender), "Invalid sender")
    deny = folder / "exclude.txt"
    known = set(extract(deny.read_text(encoding="utf-8-sig"))) if deny.exists() else set()
    queue, skipped = [], []
    for i, job in enumerate(cfg["jobs"], 1):
        address = job["to"].strip().lower()
        record = folder / ".job-mail-history" / digest(address.encode())
        if not ADDRESS.fullmatch(address) or job.get("verified") is not True or address not in extract(job.get("evidence", "")):
            skipped.append([i, "unverified"])
            continue
        if address in known or record.exists():
            skipped.append([i, "duplicate, excluded or pending"])
            continue
        require(all(isinstance(job.get(k), str) and job[k].strip() for k in
                    ("company", "role", "source", "subject", "body", "pdf")), f"Incomplete row {i}")
        pdf = (folder / job["pdf"]).resolve()
        require(pdf.suffix.lower() == ".pdf" and 0 < pdf.stat().st_size <= 10_000_000, f"Check PDF {i}")
        data = pdf.read_bytes()
        require(data.startswith(b"%PDF-"), f"Invalid PDF {i}")
        msg = EmailMessage(policy=SMTP)
        msg["From"], msg["To"], msg["Subject"] = sender, address, job["subject"]
        msg.set_content(job["body"])
        msg.add_attachment(data, maintype="application", subtype="pdf", filename=pdf.name)
        known.add(address)
        queue.append((record, msg, {**job, "to": address, "sha256": digest(data)}))
    preview = {"from": sender, "jobs": [x[2] for x in queue], "skipped": skipped}
    token = digest(json.dumps(preview, sort_keys=True).encode())
    return queue, preview, token


def prepare(path):
    queue, preview, token = plan(path)
    out = path.parent / ("drafts-" + token[:12])
    out.mkdir(exist_ok=True)
    for index, (_, msg, _) in enumerate(queue, 1):
        (out / f"{index:03}.eml").write_bytes(msg.as_bytes())
    (out / "preview.json").write_text(json.dumps(preview, ensure_ascii=False, indent=2), encoding="utf8")
    print(json.dumps(dict(folder=str(out), count=len(queue), skipped=preview["skipped"], token=token)))


def deliver(path, approval):
    queue, preview, token = plan(path)
    require(queue and approval == token, "Empty or changed batch. Run prepare and review again.")
    require((path.parent / ("drafts-" + token[:12]) / "preview.json").is_file(), "Prepare first")
    host, user = os.environ["SMTP_HOST"], os.environ["SMTP_USER"]
    require(user.lower() == preview["from"], "Sender must match SMTP_USER")
    for _, _, row in queue:
        require(row["to"].split("@")[1] not in {"example.com", "example.org", "example.net"}, "Example recipient")
    password = os.environ.get("SMTP_PASSWORD") or getpass.getpass("SMTP password: ")
    with smtplib.SMTP(host, 587, timeout=30) as client:
        client.starttls(context=ssl.create_default_context())
        client.login(user, password)
        for record, msg, row in queue:
            record.parent.mkdir(exist_ok=True)
            with record.open("x", encoding="utf8") as f:
                f.write("pending " + token)
            refused = client.send_message(msg, from_addr=preview["from"], to_addrs=[row["to"]])
            require(not refused, "SMTP rejected recipient")
            record.write_text("accepted " + token, encoding="utf8")
            print("SMTP accepted", row["to"], flush=True)
            if record != queue[-1][0]:
                time.sleep(2)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["extract", "prepare", "send"])
    parser.add_argument("input", type=Path)
    parser.add_argument("token", nargs="?")
    args = parser.parse_args()
    if args.action == "extract":
        print(json.dumps(extract(args.input.read_text(encoding="utf-8-sig"))))
    elif args.action == "prepare":
        prepare(args.input)
    else:
        deliver(args.input, args.token)
