import importlib.util
import json
import os
import tempfile
import unittest
from unittest.mock import patch
from pathlib import Path

root = Path(__file__).resolve().parents[1] / "skills/job-mail-batch"
spec = importlib.util.spec_from_file_location("job_mail", root / "scripts/mail.py")
mail = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mail)


class JobMail(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.path = self.folder / "batch.json"
        self.pdf = self.folder / "resume.pdf"
        self.pdf.write_bytes(b"%PDF-1.4\n%%EOF")
        self.cfg = json.loads((root / "example.json").read_text(encoding="utf-8-sig"))
        job = self.cfg["jobs"][0]
        job.update(verified=True, to="jobs@company.invalid", evidence="简历投递 jobs@company.invalid")
        self.cfg["jobs"].append(job.copy())
        self.path.write_text(json.dumps(self.cfg), encoding="utf8")

    def test_parse(self):
        self.assertEqual(mail.extract("招聘 HR＠example.org，hr [at] example (dot) org"), ["hr@example.org"])

    def test_dedup_and_attachment(self):
        q, _, _ = mail.plan(self.path)
        self.assertEqual(len(q), 1)
        self.assertEqual(next(q[0][1].iter_attachments()).get_payload(decode=True), self.pdf.read_bytes())
        (self.folder / "exclude.txt").write_text(q[0][2]["to"])
        self.assertFalse(mail.plan(self.path)[0])

    def test_unverified(self):
        self.path.write_bytes((root / "example.json").read_bytes())
        self.assertFalse(mail.plan(self.path)[0])

    def test_change(self):
        token = mail.plan(self.path)[2]
        mail.prepare(self.path)
        self.pdf.write_bytes(b"%PDF-1.5")
        with self.assertRaises(ValueError):
            mail.deliver(self.path, token)

    @patch.dict(os.environ, SMTP_HOST="example.invalid", SMTP_USER="applicant@example.org", SMTP_PASSWORD="mock")
    @patch.object(mail.smtplib, "SMTP")
    def test_delivery(self, smtp):
        client = smtp.return_value.__enter__.return_value
        client.send_message.return_value = {}
        q, _, token = mail.plan(self.path)
        mail.prepare(self.path)
        mail.deliver(self.path, token)
        client.send_message.assert_called_once()
        self.assertTrue(q[0][0].read_text().startswith("accepted"))
        self.assertFalse(mail.plan(self.path)[0])

    @patch.dict(os.environ, SMTP_HOST="example.invalid", SMTP_USER="applicant@example.org", SMTP_PASSWORD="mock")
    @patch.object(mail.smtplib, "SMTP")
    def test_pending(self, smtp):
        smtp.return_value.__enter__.return_value.send_message.side_effect = TimeoutError
        q, _, token = mail.plan(self.path)
        mail.prepare(self.path)
        with self.assertRaises(TimeoutError):
            mail.deliver(self.path, token)
        self.assertTrue(q[0][0].read_text().startswith("pending"))
        self.assertFalse(mail.plan(self.path)[0])


if __name__ == "__main__":
    unittest.main()
